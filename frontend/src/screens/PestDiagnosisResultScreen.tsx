import { Ionicons } from '@expo/vector-icons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useState } from 'react';
import { Alert, Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AdaptiveFollowUp } from '../components/pest/AdaptiveFollowUp';
import { DiagnosisResultSummary } from '../components/pest/DiagnosisResultSummary';
import { PrimaryButton } from '../components/PrimaryButton';
import { QuickHelpPageHeader } from '../components/quick-help/QuickHelpPageHeader';
import { TAB_BAR_CONTENT_HEIGHT } from '../constants/tabs';
import { goToAskAI } from '../navigation';
import { addPlan } from '../services/plan';
import type { ThemeColors } from '../theme/colors';
import { useColors, useThemedStyles } from '../theme/ThemeProvider';
import { fonts } from '../theme/typography';
import type { HomeStackParamList } from '../types';
import {
  followUpContextNote,
  formatObservationDate,
  formatObservationTime,
  getCropLabel,
  getDurationLabel,
  getSpreadLabel,
} from '../utils/pestDiagnosis';

type Props = NativeStackScreenProps<HomeStackParamList, 'PestDiagnosisResult'>;

export function PestDiagnosisResultScreen({ navigation, route }: Props) {
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);
  const { draft, assessment } = route.params;
  const [followUpAnswer, setFollowUpAnswer] = useState<string | null>(null);
  const [preventionOpen, setPreventionOpen] = useState(false);
  const [saved, setSaved] = useState(false);
  const cropName = getCropLabel(draft.cropId);
  const spreadLabel = getSpreadLabel(draft.spread);
  const durationLabel = getDurationLabel(draft.duration);
  const widespread = draft.spread === 'most-field';

  async function saveObservation() {
    const extra = followUpAnswer ? `\n${followUpContextNote(followUpAnswer)}` : '';
    await addPlan(
      {
        id: `obs-${assessment.id}`,
        title: `Field observation — ${cropName}`,
        description: `${assessment.possibleCategory}. ${spreadLabel}. Noticed ${durationLabel}. Reference ${assessment.id}.${extra}`,
        status: 'completed',
        createdAt: draft.capturedAt,
      },
      false,
    );
    setSaved(true);
    Alert.alert('Saved', 'Field observation saved locally. The photo was not stored.');
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <QuickHelpPageHeader
          title="Preliminary Assessment"
          subtitle={`${cropName} • ${spreadLabel} • Noticed ${durationLabel}`}
          icon={<Ionicons name="document-text-outline" size={22} color={colors.primary} />}
          onBack={() => navigation.goBack()}
        />

        <View style={styles.body}>
          <View style={styles.strip}>
            <Text style={styles.stripTitle}>Field Observation</Text>
            <Text style={styles.stripLine}>Crop: {cropName}</Text>
            <Text style={styles.stripLine}>Date: {formatObservationDate(draft.capturedAt)}</Text>
            <Text style={styles.stripLine}>Spread: {spreadLabel}</Text>
            <Text style={styles.stripLine}>Assessment reference: {assessment.id}</Text>
            <Text style={styles.stripHint}>Demonstration reference, not an official case number.</Text>
          </View>

          <View style={styles.specimen}>
            <Image source={{ uri: draft.imageUri }} style={styles.photo} resizeMode="cover" />
            <Text style={styles.caption}>Photo provided by farmer</Text>
            <Text style={styles.captionMuted}>{formatObservationTime(draft.capturedAt)}</Text>
            <View style={styles.divider} />
          </View>

          <DiagnosisResultSummary assessment={assessment} />

          {assessment.followUpQuestion ? (
            <>
              <AdaptiveFollowUp
                question={assessment.followUpQuestion}
                selected={followUpAnswer}
                onSelect={setFollowUpAnswer}
              />
              {followUpAnswer ? (
                <Text style={styles.followNote}>{followUpContextNote(followUpAnswer)}</Text>
              ) : null}
            </>
          ) : null}

          <Text style={styles.sectionTitle}>What you can do now</Text>
          {assessment.actions.map((action, index) => (
            <Text key={action} style={styles.actionLine}>
              {index + 1}. {action}
            </Text>
          ))}

          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded: preventionOpen }}
            onPress={() => setPreventionOpen((open) => !open)}
            style={styles.preventBtn}
          >
            <Text style={styles.preventTitle}>Prevent similar problems</Text>
            <Ionicons
              name={preventionOpen ? 'chevron-up' : 'chevron-down'}
              size={16}
              color={colors.primary}
            />
          </Pressable>
          {preventionOpen
            ? assessment.prevention.map((item) => (
                <View key={item} style={styles.preventRow}>
                  <Text style={styles.preventText}>{item}</Text>
                </View>
              ))
            : null}

          <View style={[styles.safety, widespread && styles.safetyWide]}>
            <Ionicons
              name={widespread ? 'warning-outline' : 'information-circle-outline'}
              size={18}
              color="#6B5420"
            />
            <Text style={styles.safetyText}>
              {widespread
                ? 'This issue appears widespread. Contact an agricultural officer or crop specialist promptly.'
                : 'This is a preliminary demonstration assessment. Confirm the problem with a qualified agricultural expert before applying chemical treatment.'}
            </Text>
          </View>

          <View style={styles.finalActions}>
            <PrimaryButton
              label="Ask Yogya Sahyog"
              accessibilityLabel="Ask Yogya Sahyog"
              onPress={() =>
                goToAskAI({
                  intent: 'chat',
                  prompt: `Please explain this preliminary crop assessment for my ${cropName}. The problem affects ${spreadLabel} and was noticed ${durationLabel}.`,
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
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                void saveObservation();
              }}
              disabled={saved}
              style={styles.textAction}
            >
              <Text style={styles.textActionLabel}>
                {saved ? 'Field observation saved' : 'Save field observation'}
              </Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>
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
    followNote: {
      fontFamily: fonts.body,
      fontSize: 13,
      lineHeight: 19,
      color: colors.textMuted,
      marginBottom: 8,
    },
    sectionTitle: {
      marginTop: 16,
      marginBottom: 10,
      fontFamily: fonts.semibold,
      fontSize: 17,
      color: colors.primary,
    },
    actionLine: {
      fontFamily: fonts.body,
      fontSize: 15,
      lineHeight: 22,
      color: colors.text,
      marginBottom: 8,
    },
    preventBtn: {
      marginTop: 16,
      minHeight: 44,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    preventTitle: {
      fontFamily: fonts.semibold,
      fontSize: 16,
      color: colors.primary,
    },
    preventRow: {
      paddingVertical: 10,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: colors.border,
    },
    preventText: {
      fontFamily: fonts.body,
      fontSize: 14,
      lineHeight: 20,
      color: colors.text,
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
    safetyWide: {
      backgroundColor: '#F4E6C8',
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
    textAction: {
      minHeight: 44,
      alignItems: 'center',
      justifyContent: 'center',
    },
    textActionLabel: {
      fontFamily: fonts.semibold,
      fontSize: 15,
      color: colors.primary,
    },
  });
