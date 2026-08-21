import { Ionicons } from '@expo/vector-icons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { QuickHelpPageHeader } from '../components/quick-help/QuickHelpPageHeader';
import { AskAIFab } from '../components/AskAIFab';
import { SchemeDetailModal } from '../components/schemes/SchemeDetailModal';
import { TAB_BAR_CONTENT_HEIGHT } from '../constants/tabs';
import { useLanguageId } from '../hooks/useLiveCopy';
import { useProgressiveSchemeTranslate } from '../hooks/useProgressiveSchemeTranslate';
import { getQuickHelpCopy } from '../i18n/quickHelp';
import type { SchemeRecord } from '../services/schemes';
import type { ThemeColors } from '../theme/colors';
import { spacing } from '../theme/spacing';
import { useColors, useThemedStyles } from '../theme/ThemeProvider';
import { fonts } from '../theme/typography';
import type { HomeStackParamList } from '../types';
import { formatIndianCurrency } from '../utils/financialEstimate';

type Props = NativeStackScreenProps<HomeStackParamList, 'GovernmentSchemes'>;

export function GovernmentSchemesScreen({ navigation, route }: Props) {
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);
  const params = route.params;
  const languageId = useLanguageId() ?? 'en';
  const ui = getQuickHelpCopy(languageId).schemes;
  const {
    stateName,
    casteName,
    national,
    stateSchemes,
    status,
    errorMessage,
    translateProgress,
    mergeTranslatedScheme,
    isNational,
  } = useProgressiveSchemeTranslate();
  const [selected, setSelected] = useState<SchemeRecord | null>(null);

  const statusText =
    status === 'loading'
      ? ui.loading
      : status === 'empty'
        ? ui.empty
        : status === 'error'
          ? errorMessage || ui.loadFailed
          : '';

  const progressNote = translateProgress
    ? translateProgress.done === 0
      ? ui.translating
      : `${ui.translatedProgress} ${translateProgress.done} ${ui.of} ${translateProgress.total} ${ui.schemesWord}`
    : '';

  const renderCard = (item: SchemeRecord) => (
    <Pressable
      key={item.id}
      accessibilityRole="button"
      accessibilityLabel={`Open details for ${item.name}`}
      onPress={() => setSelected(item)}
      style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
    >
      <Text style={styles.tag}>{isNational(item) ? ui.allIndia : item.state || ui.stateTag}</Text>
      <Text style={styles.cardTitle}>{item.name}</Text>
      {item.fullName && item.fullName !== item.name ? (
        <Text style={styles.fullName} numberOfLines={2}>
          {item.fullName}
        </Text>
      ) : null}
      <Text style={styles.benefit} numberOfLines={2}>
        {ui.support}: {item.benefit || ui.supportFallback}
      </Text>
      <Text style={styles.cardBody} numberOfLines={3}>
        {item.summary || item.text || ui.bodyFallback}
      </Text>
      <Text style={styles.who} numberOfLines={2}>
        {ui.who}: {item.eligibility || ui.whoFallback}
      </Text>
      <Text style={styles.tapHint}>{ui.tapHint}</Text>
    </Pressable>
  );

  return (
    <View style={styles.screen}>
      <SafeAreaView style={styles.safe} edges={['top']}>
        <QuickHelpPageHeader
          title={ui.title}
          subtitle={ui.subtitle}
          icon={<Ionicons name="ribbon-outline" size={22} color={colors.primary} />}
          onBack={() => navigation.goBack()}
        />
        <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
          <Text style={styles.lede}>
            {ui.lede}
            {casteName ? ` (${casteName.toUpperCase()})` : ''}
          </Text>
          {params?.source === 'financial-support' ? (
            <Text style={styles.context}>
              {ui.fromEstimate}
              {params.cropName ? `: ${params.cropName}` : ''}
              {params.estimatedCost != null
                ? ` • ${formatIndianCurrency(params.estimatedCost)}`
                : ''}
              {params.budget != null ? ` • ${formatIndianCurrency(params.budget)}` : ''}
              {params.placeName ? ` • ${params.placeName}` : ''}.
            </Text>
          ) : null}
          {stateName ? (
            <Text style={styles.context}>
              {ui.stateLabel}: {stateName}
              {casteName
                ? ` • ${ui.casteLabel}: ${casteName.toUpperCase()}`
                : ` • ${ui.casteMissing}`}
            </Text>
          ) : null}
          {statusText ? <Text style={styles.context}>{statusText}</Text> : null}
          {progressNote ? <Text style={styles.translateNote}>{progressNote}</Text> : null}

          {national.length ? (
            <>
              <Text style={styles.section}>{ui.nationalSection}</Text>
              {national.map(renderCard)}
            </>
          ) : null}

          {stateSchemes.length ? (
            <>
              <Text style={styles.section}>
                {stateName || ui.stateTag} {ui.stateSection}
              </Text>
              {stateSchemes.map(renderCard)}
            </>
          ) : null}
        </ScrollView>
      </SafeAreaView>

      <SchemeDetailModal
        visible={Boolean(selected)}
        scheme={selected}
        onClose={() => setSelected(null)}
        onSchemeTranslated={(next) => {
          setSelected(next);
          mergeTranslatedScheme(next);
        }}
      />
      <AskAIFab />
    </View>
  );
}

const makeStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: colors.ivory,
    },
    safe: {
      flex: 1,
    },
    body: {
      paddingHorizontal: spacing.screen,
      paddingBottom: TAB_BAR_CONTENT_HEIGHT + spacing.lg,
    },
    lede: {
      fontFamily: fonts.body,
      fontSize: 16,
      lineHeight: 24,
      color: colors.text,
    },
    context: {
      marginTop: spacing.md,
      fontFamily: fonts.body,
      fontSize: 14,
      lineHeight: 21,
      color: colors.textMuted,
    },
    translateNote: {
      marginTop: spacing.sm,
      fontFamily: fonts.medium,
      fontSize: 13,
      lineHeight: 18,
      color: colors.primary,
    },
    section: {
      marginTop: spacing.lg,
      marginBottom: spacing.xs,
      color: colors.primary,
      fontFamily: fonts.semibold,
      fontSize: 15,
      lineHeight: 20,
    },
    card: {
      marginTop: spacing.md,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 18,
      padding: spacing.card,
    },
    cardPressed: {
      backgroundColor: colors.selectedCard,
    },
    tag: {
      color: colors.primary,
      fontFamily: fonts.semibold,
      fontSize: 12,
      marginBottom: spacing.xs,
    },
    cardTitle: {
      color: colors.text,
      fontFamily: fonts.semibold,
      fontSize: 17,
      lineHeight: 24,
      marginBottom: 4,
    },
    fullName: {
      color: colors.textMuted,
      fontFamily: fonts.body,
      fontSize: 13,
      lineHeight: 18,
      marginBottom: 6,
    },
    benefit: {
      color: colors.secondary,
      fontFamily: fonts.semibold,
      fontSize: 14,
      lineHeight: 20,
      marginBottom: 6,
    },
    cardBody: {
      color: colors.textMuted,
      fontFamily: fonts.body,
      fontSize: 15,
      lineHeight: 22,
    },
    who: {
      marginTop: 8,
      color: colors.text,
      fontFamily: fonts.medium,
      fontSize: 13,
      lineHeight: 19,
    },
    tapHint: {
      marginTop: 10,
      color: colors.primary,
      fontFamily: fonts.semibold,
      fontSize: 13,
    },
  });
