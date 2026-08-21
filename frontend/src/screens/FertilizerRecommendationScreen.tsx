import { Ionicons } from '@expo/vector-icons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { HorizontalNutrientJourney } from '../components/fertilizer/HorizontalNutrientJourney';
import { ApplicationTimeline } from '../components/fertilizer/ApplicationTimeline';
import { OrganicOptionsSheet } from '../components/fertilizer/OrganicOptionsSheet';
import { AskAIFab } from '../components/AskAIFab';
import { QuickHelpPageHeader } from '../components/quick-help/QuickHelpPageHeader';
import { TAB_BAR_CONTENT_HEIGHT } from '../constants/tabs';
import { goToAskAI } from '../navigation';
import { addPlan, getCurrentPlan, saveCurrentPlan } from '../services/plan';
import type { ThemeColors } from '../theme/colors';
import { useColors, useThemedStyles } from '../theme/ThemeProvider';
import { fonts } from '../theme/typography';
import type { HomeStackParamList } from '../types';
import { formatPlantCount, nutrientLevelLabel } from '../utils/fertilizerRecommendation';

type Props = NativeStackScreenProps<HomeStackParamList, 'FertilizerRecommendation'>;

export function FertilizerRecommendationScreen({ navigation, route }: Props) {
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);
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
    Alert.alert('Saved', 'Nutrient plan saved locally for this demonstration.');
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <QuickHelpPageHeader
          title="Your Nutrient Plan"
          subtitle={`${recommendation.cropName} • ${formatPlantCount(plantCount)}`}
          icon={<Ionicons name="flask-outline" size={22} color={colors.primary} />}
          onBack={() => navigation.goBack()}
        />

        <View style={[styles.body, { paddingHorizontal: padH }]}>
          <View style={styles.statusPill}>
            <Text style={styles.statusText}>Model-based guidance</Text>
          </View>

          {draft.areaLabel ? (
            <Text style={styles.areaHint}>
              {draft.areaSource === 'map'
                ? `Using one-time map location · ${draft.areaLabel}`
                : `Using saved farm · ${draft.areaLabel}`}
            </Text>
          ) : null}

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Crop nutrient needs</Text>
            <View style={styles.npkRow}>
              {recommendation.nutrients.map((nutrient) => (
                <View
                  key={nutrient.code}
                  accessibilityLabel={`${nutrient.name} need: ${nutrientLevelLabel(nutrient.level).replace(' need', '')}`}
                  style={styles.npkItem}
                >
                  <View style={[styles.npkBadge, { backgroundColor: nutrientColors[nutrient.code] }]}>
                    <Text style={styles.npkCode}>{nutrient.code}</Text>
                  </View>
                  <Text style={styles.npkName}>{nutrient.name}</Text>
                  <Text style={styles.npkLevel}>
                    {nutrientLevelLabel(nutrient.level).replace(' need', '')}
                  </Text>
                </View>
              ))}
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ expanded: whyOpen }}
              onPress={() => setWhyOpen((open) => !open)}
              style={styles.whyRow}
            >
              <Text style={styles.whyText}>Why these nutrients?</Text>
              <Ionicons
                name={whyOpen ? 'chevron-up' : 'chevron-down'}
                size={14}
                color={colors.primary}
              />
            </Pressable>
            {whyOpen ? (
              <View style={styles.whyBody}>
                <Text style={styles.whyLine}>Nitrogen supports leaf and stem growth.</Text>
                <Text style={styles.whyLine}>Phosphorus supports roots and flowering.</Text>
                <Text style={styles.whyLine}>Potassium supports crop strength.</Text>
              </View>
            ) : null}
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Recommended fertilizer</Text>
            <View style={styles.fertilizerCard}>
              <View style={styles.fertilizerIcon}>
                <Ionicons name="beaker-outline" size={22} color={colors.primary} />
              </View>
              <View style={styles.fertilizerCopy}>
                <Text style={styles.fertilizerName}>{fertilizer.name}</Text>
                <Text style={styles.fertilizerGrade}>Grade: {fertilizer.grade}</Text>
                <Text style={styles.fertilizerDose}>{fertilizer.dose}</Text>
                <Text style={styles.fertilizerNote}>{fertilizer.note}</Text>
              </View>
            </View>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>When to apply</Text>
            {recommendation.timeline?.length ? (
              <ApplicationTimeline steps={recommendation.timeline} />
            ) : (
              <HorizontalNutrientJourney growthStage={recommendation.growthStage} />
            )}
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>What to do now</Text>
            <Text style={styles.sectionSupport}>Precautionary measures before and after applying fertilizer.</Text>
            <View style={styles.precautionList}>
              {recommendation.precautions.map((item, index) => (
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
            accessibilityLabel="View organic fertilizer options"
            onPress={() => setOrganicOpen(true)}
            style={styles.organicRow}
          >
            <View style={styles.organicIcon}>
              <Ionicons name="leaf-outline" size={20} color={colors.primary} />
            </View>
            <View style={styles.organicCopy}>
              <Text style={styles.organicTitle} numberOfLines={1}>
                Prefer organic options?
              </Text>
              <Text style={styles.organicSub} numberOfLines={2}>
                Manure, compost and biofertilizer
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={colors.primary} style={styles.organicChevron} />
          </Pressable>

          <View style={styles.safetyNotice}>
            <Ionicons name="information-circle-outline" size={18} color="#6B5420" />
            <Text style={styles.safetyText}>
              Confirm the final fertilizer and quantity using a soil test or local agricultural
              guidance.
            </Text>
          </View>

          <View style={styles.actions}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Add nutrient plan to crop plan"
              disabled={saved}
              onPress={() => {
                void addToPlan();
              }}
              style={[styles.primaryBtn, saved && styles.primaryDisabled]}
            >
              <Text style={[styles.primaryLabel, saved && styles.primaryDisabledLabel]}>
                Add to My Crop Plan
              </Text>
            </Pressable>
            {saved ? (
              <Text style={styles.savedNote}>
                Nutrient plan saved locally for this demonstration.
              </Text>
            ) : null}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Adjust crop details"
              onPress={() => navigation.navigate('FertilizerAdvice', { draft })}
              style={styles.outlined}
            >
              <Text style={styles.outlinedText}>Adjust crop details</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Ask Yogya Sahyog about fertilizer advice"
              onPress={() =>
                goToAskAI({
                  intent: 'chat',
                  prompt: `Please explain the fertilizer advice for my ${recommendation.cropName} crop with ${formatPlantCount(plantCount)}.`,
                })
              }
              style={styles.textAction}
            >
              <Text style={styles.textActionLabel}>Ask Yogya Sahyog</Text>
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
    npkRow: {
      flexDirection: 'row',
      gap: 8,
    },
    npkItem: {
      flex: 1,
      minWidth: 0,
      alignItems: 'center',
    },
    npkBadge: {
      width: 50,
      height: 50,
      borderRadius: 13,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 8,
    },
    npkCode: {
      fontFamily: fonts.bold,
      fontSize: 19,
      color: colors.onPrimary,
    },
    npkName: {
      fontFamily: fonts.medium,
      fontSize: 14,
      lineHeight: 18,
      color: colors.text,
      textAlign: 'center',
    },
    npkLevel: {
      marginTop: 3,
      fontFamily: fonts.semibold,
      fontSize: 13,
      lineHeight: 18,
      color: colors.text,
      textAlign: 'center',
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
      marginBottom: 4,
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
