import { Ionicons } from '@expo/vector-icons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { HorizontalNutrientJourney } from '../components/fertilizer/HorizontalNutrientJourney';
import { ApplicationTimeline } from '../components/fertilizer/ApplicationTimeline';
import { OrganicOptionsSheet } from '../components/fertilizer/OrganicOptionsSheet';
import { AskAIFab } from '../components/AskAIFab';
import { QuickHelpPageHeader } from '../components/quick-help/QuickHelpPageHeader';
import { TAB_BAR_CONTENT_HEIGHT } from '../constants/tabs';
import { liveTranslateList, useLanguageId } from '../hooks/useLiveCopy';
import { getQuickHelpCopy } from '../i18n/quickHelp';
import { goToAskAI } from '../navigation';
import { addPlan, getCurrentPlan, saveCurrentPlan } from '../services/plan';
import type { ThemeColors } from '../theme/colors';
import { useColors, useThemedStyles } from '../theme/ThemeProvider';
import { fonts } from '../theme/typography';
import type { HomeStackParamList } from '../types';
import { formatPlantCount, nutrientLevelLabel } from '../utils/fertilizerRecommendation';

type Props = NativeStackScreenProps<HomeStackParamList, 'FertilizerRecommendation'>;

function formatKgHa(value: number | null | undefined): string | null {
  if (value == null || !Number.isFinite(Number(value))) {
    return null;
  }
  const n = Number(value);
  return Number.isInteger(n) ? String(n) : n.toFixed(1);
}

export function FertilizerRecommendationScreen({ navigation, route }: Props) {
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);
  const languageId = useLanguageId() ?? 'en';
  const ui = getQuickHelpCopy(languageId).fertilizerResult;
  const { width } = useWindowDimensions();
  const padH = width < 360 ? 16 : 20;
  const { draft, recommendation, plantCount } = route.params;
  const [saved, setSaved] = useState(false);
  const [whyOpen, setWhyOpen] = useState(false);
  const [organicOpen, setOrganicOpen] = useState(false);
  const fertilizer = recommendation.fertilizer;
  const nutrientColors = {
    N: colors.primary,
    P: colors.saffron,
    K: '#3D7A6A',
  } as const;

  const [fertilizerDose, setFertilizerDose] = useState(fertilizer.dose);
  const [fertilizerNote, setFertilizerNote] = useState(fertilizer.note);
  const [precautions, setPrecautions] = useState(recommendation.precautions);

  useEffect(() => {
    let alive = true;
    const englishDose = fertilizer.dose;
    const englishNote = fertilizer.note;
    const englishPrecautions = recommendation.precautions;
    setFertilizerDose(englishDose);
    setFertilizerNote(englishNote);
    setPrecautions(englishPrecautions);

    const texts = [englishDose, englishNote, ...englishPrecautions];
    void liveTranslateList(texts).then((translated) => {
      if (!alive || translated.length < 2) {
        return;
      }
      setFertilizerDose(translated[0] || englishDose);
      setFertilizerNote(translated[1] || englishNote);
      setPrecautions(
        translated
          .slice(2)
          .map((item, index) => item || englishPrecautions[index] || ''),
      );
    });

    return () => {
      alive = false;
    };
  }, [languageId, fertilizer.dose, fertilizer.note, recommendation.precautions.join('\0')]);

  function levelDisplay(level: (typeof recommendation.nutrients)[number]['level']): string {
    const english = nutrientLevelLabel(level).replace(' need', '');
    if (english === 'High') {
      return ui.levelHigh;
    }
    if (english === 'Moderate') {
      return ui.levelModerate;
    }
    return ui.levelLow;
  }

  async function addToPlan() {
    const note = `Preliminary nutrient plan for ${recommendation.cropName} (${formatPlantCount(plantCount)}): ${fertilizer.name} (${fertilizer.grade}). ${recommendation.summary}`;
    const current = await getCurrentPlan();
    if (current) {
      await saveCurrentPlan({
        ...current,
        description: `${current.description}\n\n${note}`,
      });
    } else {
      await addPlan({
        id: `nutrient-${Date.now()}`,
        title: `Nutrient plan — ${recommendation.cropName}`,
        description: note,
        status: 'ongoing',
        createdAt: new Date().toISOString(),
      });
    }
    setSaved(true);
    Alert.alert(ui.savedAlertTitle, ui.savedNote);
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <QuickHelpPageHeader
          title={ui.title}
          subtitle={`${recommendation.cropName} • ${formatPlantCount(plantCount)}`}
          icon={<Ionicons name="flask-outline" size={22} color={colors.primary} />}
          onBack={() => navigation.goBack()}
        />

        <View style={[styles.body, { paddingHorizontal: padH }]}>
          <View style={styles.statusPill}>
            <Text style={styles.statusText}>{ui.statusPill}</Text>
          </View>

          {draft.areaLabel ? (
            <Text style={styles.areaHint}>
              {draft.areaSource === 'map'
                ? `${ui.areaMap} ${draft.areaLabel}`
                : `${ui.areaSaved} ${draft.areaLabel}`}
            </Text>
          ) : null}

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>{ui.nutrientsTitle}</Text>
            <Text style={styles.sectionSupport}>{ui.nutrientsSupport}</Text>
            <View style={styles.nutrientList}>
              {recommendation.nutrients.map((nutrient) => {
                const available = formatKgHa(nutrient.availableKgHa);
                const required = formatKgHa(nutrient.requiredKgHa);
                const recommended = formatKgHa(nutrient.recommendedKgHa);
                const gapValue =
                  nutrient.gapKgHa != null && Number.isFinite(Number(nutrient.gapKgHa))
                    ? Number(nutrient.gapKgHa)
                    : null;
                const gapAbs = gapValue != null ? formatKgHa(Math.abs(gapValue)) : null;
                const gapTone =
                  gapValue == null
                    ? ui.balanced
                    : gapValue > 0.5
                      ? ui.shortfall
                      : gapValue < -0.5
                        ? ui.surplus
                        : ui.balanced;
                const hasSoilStats = Boolean(available || required || recommended || gapAbs);

                return (
                  <View key={nutrient.code} style={styles.nutrientCard}>
                    <View style={styles.nutrientHead}>
                      <View
                        style={[
                          styles.npkBadge,
                          { backgroundColor: nutrientColors[nutrient.code] },
                        ]}
                      >
                        <Text style={styles.npkCode}>{nutrient.code}</Text>
                      </View>
                      <View style={styles.nutrientHeadCopy}>
                        <Text style={styles.npkName}>{nutrient.name}</Text>
                        <Text style={styles.npkLevel}>
                          {ui.needLabel}: {levelDisplay(nutrient.level)}
                        </Text>
                      </View>
                    </View>

                    {hasSoilStats ? (
                      <View style={styles.statBlock}>
                        {available ? (
                          <View style={styles.statRow}>
                            <Text style={styles.statLabel}>{ui.soilAvailable}</Text>
                            <Text style={styles.statValue}>
                              {available} {ui.unitKgHa}
                            </Text>
                          </View>
                        ) : null}
                        {required ? (
                          <View style={styles.statRow}>
                            <Text style={styles.statLabel}>{ui.cropNeed}</Text>
                            <Text style={styles.statValue}>
                              {required} {ui.unitKgHa}
                            </Text>
                          </View>
                        ) : null}
                        {gapAbs ? (
                          <View style={styles.statRow}>
                            <Text style={styles.statLabel}>{ui.difference}</Text>
                            <Text
                              style={[
                                styles.statValue,
                                gapTone === ui.shortfall && styles.statShortfall,
                                gapTone === ui.surplus && styles.statSurplus,
                              ]}
                            >
                              {gapAbs} {ui.unitKgHa} ({gapTone})
                            </Text>
                          </View>
                        ) : null}
                        {recommended ? (
                          <View style={styles.statRow}>
                            <Text style={styles.statLabel}>{ui.modelDose}</Text>
                            <Text style={styles.statValueStrong}>
                              {recommended} {ui.unitKgHa}
                            </Text>
                          </View>
                        ) : null}
                      </View>
                    ) : (
                      <Text style={styles.npkLevel}>{levelDisplay(nutrient.level)}</Text>
                    )}
                  </View>
                );
              })}
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ expanded: whyOpen }}
              onPress={() => setWhyOpen((open) => !open)}
              style={styles.whyRow}
            >
              <Text style={styles.whyText}>{ui.whyNutrients}</Text>
              <Ionicons
                name={whyOpen ? 'chevron-up' : 'chevron-down'}
                size={14}
                color={colors.primary}
              />
            </Pressable>
            {whyOpen ? (
              <View style={styles.whyBody}>
                {recommendation.nutrients.map((nutrient) => (
                  <Text key={`why-${nutrient.code}`} style={styles.whyLine}>
                    {nutrient.explanation ||
                      (nutrient.code === 'N'
                        ? ui.whyN
                        : nutrient.code === 'P'
                          ? ui.whyP
                          : ui.whyK)}
                  </Text>
                ))}
              </View>
            ) : null}
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>{ui.fertilizerTitle}</Text>
            <View style={styles.fertilizerCard}>
              <View style={styles.fertilizerIcon}>
                <Ionicons name="beaker-outline" size={22} color={colors.primary} />
              </View>
              <View style={styles.fertilizerCopy}>
                <Text style={styles.fertilizerName}>{fertilizer.name}</Text>
                <Text style={styles.fertilizerGrade}>
                  {ui.grade} {fertilizer.grade}
                </Text>
                <Text style={styles.fertilizerDose}>{fertilizerDose}</Text>
                <Text style={styles.fertilizerNote}>{fertilizerNote}</Text>
              </View>
            </View>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>{ui.whenTitle}</Text>
            {recommendation.timeline?.length ? (
              <ApplicationTimeline steps={recommendation.timeline} />
            ) : (
              <HorizontalNutrientJourney growthStage={recommendation.growthStage} />
            )}
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>{ui.whatNowTitle}</Text>
            <Text style={styles.sectionSupport}>{ui.whatNowSupport}</Text>
            <View style={styles.precautionList}>
              {precautions.map((item, index) => (
                <View key={`${index}-${item.slice(0, 24)}`} style={styles.precautionRow}>
                  <View style={styles.precautionBullet}>
                    <Text style={styles.precautionIndex}>{index + 1}</Text>
                  </View>
                  <Text style={styles.precautionText}>{item}</Text>
                </View>
              ))}
            </View>
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={ui.organicA11y}
            onPress={() => setOrganicOpen(true)}
            style={styles.organicRow}
          >
            <View style={styles.organicIcon}>
              <Ionicons name="leaf-outline" size={20} color={colors.primary} />
            </View>
            <View style={styles.organicCopy}>
              <Text style={styles.organicTitle} numberOfLines={1}>
                {ui.organicTitle}
              </Text>
              <Text style={styles.organicSub} numberOfLines={2}>
                {ui.organicSub}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={colors.primary} style={styles.organicChevron} />
          </Pressable>

          <View style={styles.safetyNotice}>
            <Ionicons name="information-circle-outline" size={18} color="#6B5420" />
            <Text style={styles.safetyText}>{ui.safety}</Text>
          </View>

          <View style={styles.actions}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={ui.addToPlanA11y}
              disabled={saved}
              onPress={() => {
                void addToPlan();
              }}
              style={[styles.primaryBtn, saved && styles.primaryDisabled]}
            >
              <Text style={[styles.primaryLabel, saved && styles.primaryDisabledLabel]}>
                {ui.addToPlan}
              </Text>
            </Pressable>
            {saved ? <Text style={styles.savedNote}>{ui.savedNote}</Text> : null}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={ui.adjustA11y}
              onPress={() => navigation.navigate('FertilizerAdvice', { draft })}
              style={styles.outlined}
            >
              <Text style={styles.outlinedText}>{ui.adjust}</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={ui.askAiA11y}
              onPress={() =>
                goToAskAI({
                  intent: 'chat',
                  prompt: `Please explain the fertilizer advice for my ${recommendation.cropName} crop with ${formatPlantCount(plantCount)}.`,
                })
              }
              style={styles.textAction}
            >
              <Text style={styles.textActionLabel}>{ui.askAi}</Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>

      <OrganicOptionsSheet visible={organicOpen} onClose={() => setOrganicOpen(false)} />
      <AskAIFab />
    </SafeAreaView>
  );
}

const makeStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    safeArea: {
      flex: 1,
      backgroundColor: colors.ivory,
    },
    scrollContent: {
      paddingTop: 12,
      paddingBottom: TAB_BAR_CONTENT_HEIGHT + 28,
    },
    body: {
      paddingHorizontal: 20,
    },
    statusPill: {
      alignSelf: 'center',
      backgroundColor: colors.paleSage,
      borderRadius: 999,
      paddingHorizontal: 12,
      minHeight: 28,
      justifyContent: 'center',
      marginBottom: 16,
    },
    statusText: {
      fontFamily: fonts.semibold,
      fontSize: 12,
      color: colors.primary,
    },
    areaHint: {
      marginBottom: 4,
      fontFamily: fonts.body,
      fontSize: 13,
      lineHeight: 18,
      color: colors.textMuted,
      textAlign: 'center',
    },
    section: {
      marginTop: 28,
    },
    sectionTitle: {
      fontFamily: fonts.semibold,
      fontSize: 20,
      lineHeight: 26,
      color: colors.primary,
      marginBottom: 18,
    },
    sectionSupport: {
      marginTop: -10,
      marginBottom: 14,
      fontFamily: fonts.body,
      fontSize: 14,
      lineHeight: 20,
      color: colors.textMuted,
    },
    nutrientList: {
      gap: 12,
    },
    nutrientCard: {
      backgroundColor: colors.paleSage,
      borderRadius: 16,
      padding: 14,
    },
    nutrientHead: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
    },
    nutrientHeadCopy: {
      flex: 1,
      minWidth: 0,
    },
    npkBadge: {
      width: 44,
      height: 44,
      borderRadius: 12,
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: 0,
    },
    npkCode: {
      fontFamily: fonts.bold,
      fontSize: 18,
      color: colors.onPrimary,
    },
    npkName: {
      fontFamily: fonts.semibold,
      fontSize: 16,
      lineHeight: 22,
      color: colors.text,
    },
    npkLevel: {
      marginTop: 2,
      fontFamily: fonts.medium,
      fontSize: 13,
      lineHeight: 18,
      color: colors.textMuted,
    },
    statBlock: {
      marginTop: 12,
      gap: 6,
    },
    statRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'flex-start',
      gap: 12,
    },
    statLabel: {
      flexShrink: 0,
      fontFamily: fonts.body,
      fontSize: 13,
      lineHeight: 18,
      color: colors.textMuted,
    },
    statValue: {
      flex: 1,
      textAlign: 'right',
      fontFamily: fonts.medium,
      fontSize: 13,
      lineHeight: 18,
      color: colors.text,
    },
    statValueStrong: {
      flex: 1,
      textAlign: 'right',
      fontFamily: fonts.semibold,
      fontSize: 13,
      lineHeight: 18,
      color: colors.primary,
    },
    statShortfall: {
      color: colors.saffron,
    },
    statSurplus: {
      color: '#3D7A6A',
    },
    whyRow: {
      marginTop: 18,
      minHeight: 44,
      flexDirection: 'row',
      alignItems: 'center',
      alignSelf: 'flex-start',
      gap: 8,
    },
    whyText: {
      fontFamily: fonts.semibold,
      fontSize: 15,
      color: colors.primary,
    },
    whyBody: {
      marginTop: 8,
    },
    whyLine: {
      fontFamily: fonts.body,
      fontSize: 14,
      lineHeight: 20,
      color: colors.text,
      marginBottom: 8,
    },
    fertilizerCard: {
      flexDirection: 'row',
      gap: 12,
      backgroundColor: colors.paleSage,
      borderRadius: 16,
      padding: 14,
    },
    fertilizerIcon: {
      width: 44,
      height: 44,
      borderRadius: 12,
      backgroundColor: colors.lightGreen,
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: 0,
    },
    fertilizerCopy: {
      flex: 1,
      minWidth: 0,
    },
    fertilizerName: {
      fontFamily: fonts.bold,
      fontSize: 17,
      lineHeight: 23,
      color: colors.primary,
    },
    fertilizerGrade: {
      marginTop: 4,
      fontFamily: fonts.semibold,
      fontSize: 14,
      lineHeight: 20,
      color: colors.text,
    },
    fertilizerDose: {
      marginTop: 8,
      fontFamily: fonts.body,
      fontSize: 14,
      lineHeight: 20,
      color: colors.text,
    },
    fertilizerNote: {
      marginTop: 6,
      fontFamily: fonts.body,
      fontSize: 13,
      lineHeight: 18,
      color: colors.textMuted,
    },
    precautionList: {
      gap: 12,
    },
    precautionRow: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: 10,
    },
    precautionBullet: {
      width: 26,
      height: 26,
      borderRadius: 13,
      backgroundColor: colors.paleSage,
      alignItems: 'center',
      justifyContent: 'center',
      marginTop: 1,
      flexShrink: 0,
    },
    precautionIndex: {
      fontFamily: fonts.semibold,
      fontSize: 12,
      color: colors.primary,
    },
    precautionText: {
      flex: 1,
      fontFamily: fonts.body,
      fontSize: 14,
      lineHeight: 20,
      color: colors.text,
    },
    organicRow: {
      marginTop: 28,
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 14,
      paddingVertical: 14,
      borderRadius: 14,
      backgroundColor: colors.paleSage,
    },
    organicIcon: {
      width: 44,
      height: 44,
      borderRadius: 12,
      backgroundColor: colors.lightGreen,
      alignItems: 'center',
      justifyContent: 'center',
      marginRight: 12,
      flexShrink: 0,
    },
    organicCopy: {
      flex: 1,
      minWidth: 0,
    },
    organicTitle: {
      fontFamily: fonts.semibold,
      fontSize: 16,
      color: colors.text,
    },
    organicSub: {
      marginTop: 3,
      fontFamily: fonts.body,
      fontSize: 13,
      lineHeight: 18,
      color: colors.textMuted,
    },
    organicChevron: {
      marginLeft: 10,
      flexShrink: 0,
    },
    safetyNotice: {
      marginTop: 20,
      flexDirection: 'row',
      alignItems: 'flex-start',
      paddingHorizontal: 14,
      paddingVertical: 13,
      borderRadius: 12,
      backgroundColor: '#F7EDD4',
    },
    safetyText: {
      flex: 1,
      marginLeft: 10,
      fontFamily: fonts.body,
      fontSize: 13,
      lineHeight: 19,
      color: '#4A3B18',
    },
    actions: {
      marginTop: 26,
      gap: 12,
    },
    primaryBtn: {
      minHeight: 54,
      borderRadius: 14,
      backgroundColor: colors.primary,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: 18,
    },
    primaryDisabled: {
      backgroundColor: colors.paleSage,
    },
    primaryLabel: {
      fontFamily: fonts.semibold,
      fontSize: 16,
      color: colors.onPrimary,
    },
    primaryDisabledLabel: {
      color: colors.textMuted,
    },
    savedNote: {
      fontFamily: fonts.body,
      fontSize: 13,
      lineHeight: 18,
      color: colors.textMuted,
      textAlign: 'center',
    },
    outlined: {
      minHeight: 54,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: colors.primary,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: 18,
    },
    outlinedText: {
      fontFamily: fonts.semibold,
      fontSize: 16,
      color: colors.primary,
    },
    textAction: {
      minHeight: 48,
      alignItems: 'center',
      justifyContent: 'center',
    },
    textActionLabel: {
      fontFamily: fonts.semibold,
      fontSize: 16,
      color: colors.primary,
      textAlign: 'center',
    },
  });
