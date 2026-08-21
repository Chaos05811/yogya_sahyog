import { Ionicons } from '@expo/vector-icons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { DiagnosisResultSummary } from '../components/pest/DiagnosisResultSummary';
import { AskAIFab } from '../components/AskAIFab';
import { PrimaryButton } from '../components/PrimaryButton';
import { QuickHelpPageHeader } from '../components/quick-help/QuickHelpPageHeader';
import { TAB_BAR_CONTENT_HEIGHT } from '../constants/tabs';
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
  const { draft, assessment, source } = route.params;
  const live = source === 'cnn' || !('cropId' in assessment && (assessment as { cropId?: string }).cropId);
  const disease = assessment.possibleCategory;
  const explanation = stripMd(assessment.explanation || '');
  const actions = assessment.actions || [];
  const prevention = assessment.prevention || [];
  const confidenceScore =
    'confidenceScore' in assessment && typeof assessment.confidenceScore === 'number'
      ? assessment.confidenceScore
      : undefined;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <QuickHelpPageHeader
          title="Crop health report"
          subtitle={live ? 'CNN leaf reading with treatment advice' : 'Preliminary assessment'}
          icon={<Ionicons name="document-text-outline" size={22} color={colors.primary} />}
          onBack={() => navigation.goBack()}
        />

        <View style={styles.body}>
          <View style={styles.strip}>
            <Text style={styles.stripTitle}>Scan summary</Text>
            <Text style={styles.stripLine}>Probable issue: {disease}</Text>
            <Text style={styles.stripLine}>Date: {formatObservationDate(draft.capturedAt)}</Text>
            {confidenceScore != null ? (
              <Text style={styles.stripLine}>
                Model confidence: {Math.round(confidenceScore * 100)}%
              </Text>
            ) : null}
            <Text style={styles.stripHint}>
              Confirm with a local agri officer before heavy chemical spray.
            </Text>
          </View>

          <View style={styles.specimen}>
            <Image source={{ uri: draft.imageUri }} style={styles.photo} resizeMode="cover" />
            <Text style={styles.caption}>Photo you scanned</Text>
            <Text style={styles.captionMuted}>{formatObservationTime(draft.capturedAt)}</Text>
            <View style={styles.divider} />
          </View>

          <DiagnosisResultSummary assessment={assessment} live={live} />

          {explanation ? (
            <>
              <Text style={styles.sectionTitle}>What this means</Text>
              <Text style={styles.explain}>{explanation}</Text>
            </>
          ) : null}

          <Text style={styles.sectionTitle}>Treatment</Text>
          {actions.length ? (
            actions.map((action, index) => (
              <Text key={`${index}-${action.slice(0, 24)}`} style={styles.actionLine}>
                {index + 1}. {stripMd(action)}
              </Text>
            ))
          ) : (
            <Text style={styles.actionLine}>Follow local agri advice for this leaf condition.</Text>
          )}

          {prevention.length ? (
            <>
              <Text style={styles.sectionTitle}>Prevention</Text>
              {prevention.map((item) => (
                <Text key={item} style={styles.actionLine}>
                  • {stripMd(item)}
                </Text>
              ))}
            </>
          ) : null}

          <View style={styles.safety}>
            <Ionicons name="information-circle-outline" size={18} color="#6B5420" />
            <Text style={styles.safetyText}>
              This report uses the leaf disease model, then plain-language advice. It is not a lab
              certificate — get a field officer to confirm if the crop is spreading fast.
            </Text>
          </View>

          <View style={styles.finalActions}>
            <PrimaryButton
              label="Ask Yogya Sahyog"
              accessibilityLabel="Ask Yogya Sahyog"
              onPress={() =>
                goToAskAI({
                  intent: 'chat',
                  prompt: `Please explain more about ${disease} on my crop and how I should treat it.`,
                  imageUri: draft.imageUri,
                })
              }
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Check another image"
              onPress={() => navigation.navigate('PestControl', { resetToken: Date.now() })}
              style={styles.outlined}
            >
              <Text style={styles.outlinedText}>Check another image</Text>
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
