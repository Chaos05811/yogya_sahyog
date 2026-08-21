import { Ionicons } from '@expo/vector-icons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useEffect, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { DiagnosisResultSummary } from '../components/pest/DiagnosisResultSummary';
import { AskAIFab } from '../components/AskAIFab';
import { PrimaryButton } from '../components/PrimaryButton';
import { QuickHelpPageHeader } from '../components/quick-help/QuickHelpPageHeader';
import { TAB_BAR_CONTENT_HEIGHT } from '../constants/tabs';
import { liveTranslateList, useLanguageId } from '../hooks/useLiveCopy';
import { getQuickHelpCopy } from '../i18n/quickHelp';
import { goToAskAI } from '../navigation';
import type { ThemeColors } from '../theme/colors';
import { useColors, useThemedStyles } from '../theme/ThemeProvider';
import { fonts } from '../theme/typography';
import type { HomeStackParamList } from '../types';
import { formatObservationDate, formatObservationTime } from '../utils/pestDiagnosis';

type Props = NativeStackScreenProps<HomeStackParamList, 'PestDiagnosisResult'>;

function stripMd(text: string): string {
  return String(text || '')
    .replace(/\*\*/g, '')
    .trim();
}

export function PestDiagnosisResultScreen({ navigation, route }: Props) {
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);
  const languageId = useLanguageId() ?? 'en';
  const ui = getQuickHelpCopy(languageId).pestResult;
  const { draft, assessment, source } = route.params;
  const live =
    source === 'cnn' || !('cropId' in assessment && (assessment as { cropId?: string }).cropId);

  const rawDisease = assessment.possibleCategory;
  const rawExplanation = stripMd(assessment.explanation || '');
  const rawActions = (assessment.actions || []).map(stripMd);
  const rawPrevention = (assessment.prevention || []).map(stripMd);

  const [disease, setDisease] = useState(rawDisease);
  const [explanation, setExplanation] = useState(rawExplanation);
  const [actions, setActions] = useState(rawActions);
  const [prevention, setPrevention] = useState(rawPrevention);

  const confidenceScore =
    'confidenceScore' in assessment && typeof assessment.confidenceScore === 'number'
      ? assessment.confidenceScore
      : undefined;

  useEffect(() => {
    let alive = true;
    setDisease(rawDisease);
    setExplanation(rawExplanation);
    setActions(rawActions);
    setPrevention(rawPrevention);
    const payload = [rawDisease, rawExplanation, ...rawActions, ...rawPrevention];
    liveTranslateList(payload).then((translated) => {
      if (!alive || translated.length < 2) {
        return;
      }
      setDisease(translated[0] || rawDisease);
      setExplanation(translated[1] || rawExplanation);
      const actionEnd = 2 + rawActions.length;
      setActions(translated.slice(2, actionEnd));
      setPrevention(translated.slice(actionEnd));
    });
    return () => {
      alive = false;
    };
  }, [
    languageId,
    rawDisease,
    rawExplanation,
    rawActions.join('\0'),
    rawPrevention.join('\0'),
  ]);

  const translatedAssessment = {
    ...assessment,
    possibleCategory: disease,
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <QuickHelpPageHeader
          title={ui.title}
          subtitle={live ? ui.subtitleLive : ui.subtitleDemo}
          icon={<Ionicons name="document-text-outline" size={22} color={colors.primary} />}
          onBack={() => navigation.goBack()}
        />

        <View style={styles.body}>
          <View style={styles.strip}>
            <Text style={styles.stripTitle}>{ui.stripTitle}</Text>
            <Text style={styles.stripLine}>
              {ui.probableIssue}: {disease}
            </Text>
            <Text style={styles.stripLine}>
              {ui.date}: {formatObservationDate(draft.capturedAt)}
            </Text>
            {confidenceScore != null ? (
              <Text style={styles.stripLine}>
                {ui.confidence}: {Math.round(confidenceScore * 100)}%
              </Text>
            ) : null}
            <Text style={styles.stripHint}>{ui.stripHint}</Text>
          </View>

          <View style={styles.specimen}>
            <Image source={{ uri: draft.imageUri }} style={styles.photo} resizeMode="cover" />
            <Text style={styles.caption}>{ui.photoCaption}</Text>
            <Text style={styles.captionMuted}>{formatObservationTime(draft.capturedAt)}</Text>
            <View style={styles.divider} />
          </View>

          <DiagnosisResultSummary
            assessment={translatedAssessment}
            live={live}
            labels={{
              leafReport: ui.leafReport,
              demoReport: ui.demoReport,
              probableDisease: ui.probableDisease,
              confidence: ui.confidenceLabel,
              severity: ui.severityLabel,
              basisLive: ui.basisLive,
              basisDemo: ui.basisDemo,
              mediumConfidence: ui.mediumConfidence,
              lowConfidence: ui.lowConfidence,
              high: ui.high,
              moderate: ui.moderate,
              low: ui.low,
            }}
          />

          {explanation ? (
            <>
              <Text style={styles.sectionTitle}>{ui.means}</Text>
              <Text style={styles.explain}>{explanation}</Text>
            </>
          ) : null}

          <Text style={styles.sectionTitle}>{ui.treatment}</Text>
          {actions.length ? (
            actions.map((action, index) => (
              <Text key={`${index}-${action.slice(0, 24)}`} style={styles.actionLine}>
                {index + 1}. {action}
              </Text>
            ))
          ) : (
            <Text style={styles.actionLine}>{ui.treatmentFallback}</Text>
          )}

          {prevention.length ? (
            <>
              <Text style={styles.sectionTitle}>{ui.prevention}</Text>
              {prevention.map((item) => (
                <Text key={item} style={styles.actionLine}>
                  • {item}
                </Text>
              ))}
            </>
          ) : null}

          <View style={styles.safety}>
            <Ionicons name="information-circle-outline" size={18} color="#6B5420" />
            <Text style={styles.safetyText}>{ui.safety}</Text>
          </View>

          <View style={styles.finalActions}>
            <PrimaryButton
              label={ui.askAi}
              accessibilityLabel={ui.askAi}
              onPress={() =>
                goToAskAI({
                  intent: 'chat',
                  prompt: `Please explain more about ${rawDisease} on my crop and how I should treat it.`,
                  imageUri: draft.imageUri,
                })
              }
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={ui.checkAnother}
              onPress={() => navigation.navigate('PestControl', { resetToken: Date.now() })}
              style={styles.outlined}
            >
              <Text style={styles.outlinedText}>{ui.checkAnother}</Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>
      <AskAIFab />
    </SafeAreaView>
  );
}

const makeStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    safe: {
      flex: 1,
      backgroundColor: colors.ivory,
    },
    scroll: {
      paddingBottom: 32 + TAB_BAR_CONTENT_HEIGHT,
    },
    body: {
      paddingHorizontal: 20,
    },
    strip: {
      marginBottom: 20,
      paddingBottom: 12,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: colors.border,
    },
    stripTitle: {
      fontFamily: fonts.semibold,
      fontSize: 13,
      letterSpacing: 0.6,
      color: colors.primary,
      marginBottom: 8,
    },
    stripLine: {
      fontFamily: fonts.body,
      fontSize: 14,
      lineHeight: 20,
      color: colors.text,
    },
    stripHint: {
      marginTop: 6,
      fontFamily: fonts.body,
      fontSize: 12,
      color: colors.textMuted,
    },
    specimen: {
      marginBottom: 20,
    },
    photo: {
      width: '100%',
      aspectRatio: 4 / 3,
      borderRadius: 16,
      backgroundColor: colors.paleSage,
    },
    caption: {
      marginTop: 8,
      fontFamily: fonts.medium,
      fontSize: 13,
      color: colors.text,
    },
    captionMuted: {
      marginTop: 2,
      fontFamily: fonts.body,
      fontSize: 12,
      color: colors.textMuted,
    },
    divider: {
      marginTop: 12,
      height: StyleSheet.hairlineWidth,
      backgroundColor: colors.border,
    },
    sectionTitle: {
      marginTop: 16,
      marginBottom: 10,
      fontFamily: fonts.semibold,
      fontSize: 17,
      color: colors.primary,
    },
    explain: {
      fontFamily: fonts.body,
      fontSize: 15,
      lineHeight: 22,
      color: colors.text,
      marginBottom: 4,
    },
    actionLine: {
      fontFamily: fonts.body,
      fontSize: 15,
      lineHeight: 22,
      color: colors.text,
      marginBottom: 8,
    },
    safety: {
      marginTop: 20,
      flexDirection: 'row',
      gap: 8,
      backgroundColor: '#F7EDD4',
      borderRadius: 14,
      paddingVertical: 10,
      paddingHorizontal: 12,
    },
    safetyText: {
      flex: 1,
      fontFamily: fonts.body,
      fontSize: 13,
      lineHeight: 19,
      color: '#4A3B18',
    },
    finalActions: {
      marginTop: 22,
      gap: 8,
    },
    outlined: {
      minHeight: 52,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: colors.primary,
      alignItems: 'center',
      justifyContent: 'center',
    },
    outlinedText: {
      fontFamily: fonts.semibold,
      fontSize: 16,
      color: colors.primary,
    },
  });
