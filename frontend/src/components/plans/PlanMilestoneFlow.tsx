import { Ionicons } from '@expo/vector-icons';
import {
  ActivityIndicator,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { useLanguageId } from '../../hooks/useLiveCopy';
import {
  formatPlansTemplate,
  getPlansCopy,
  type PlansCopy,
} from '../../i18n/plans';
import { goToKnowledgeDetail } from '../../navigation';
import type { ThemeColors } from '../../theme/colors';
import { useColors, useThemedStyles } from '../../theme/ThemeProvider';
import { fonts } from '../../theme/typography';
import type { PlanMilestone, PlanMilestoneStatus } from '../../types';

const ICONS: Record<string, keyof typeof Ionicons.glyphMap> = {
  crop: 'leaf-outline',
  'land-preparation': 'trail-sign-outline',
  seed: 'flower-outline',
  'seed-treatment': 'flask-outline',
  sowing: 'enter-outline',
  fertilizer: 'beaker-outline',
  irrigation: 'water-outline',
  weeding: 'cut-outline',
  pesticides: 'bug-outline',
  harvesting: 'basket-outline',
  transport: 'car-outline',
  'total-cost': 'calculator-outline',
  'expected-yield': 'stats-chart-outline',
  'expected-revenue': 'cash-outline',
  profit: 'trending-up-outline',
};

/** Stages that support field photo upload. */
export const PLAN_PHOTO_STAGES = new Set([
  'sowing',
  'fertilizer',
  'irrigation',
  'weeding',
  'pesticides',
]);

type PlanMilestoneFlowProps = {
  milestones: PlanMilestone[];
  /** Local preview URIs keyed by milestone id. */
  photoUris?: Record<string, string>;
  /** Stages that already have a server photo (no local uri). */
  uploadedStages?: Set<string> | Record<string, string>;
  uploadingStageId?: string | null;
  onUploadPhoto?: (milestoneId: string) => void;
  /** Allow mark-as-done on work steps (not summary cards). */
  canMarkDone?: boolean;
  togglingStageId?: string | null;
  onToggleDone?: (milestoneId: string, done: boolean) => void;
};

function hasUploaded(
  milestoneId: string,
  uploadedStages?: Set<string> | Record<string, string>,
): boolean {
  if (!uploadedStages) {
    return false;
  }
  if (uploadedStages instanceof Set) {
    return uploadedStages.has(milestoneId);
  }
  return Boolean(uploadedStages[milestoneId]);
}

function openStepKnowledge(item: PlanMilestone, copy: PlansCopy) {
  if (item.summary) {
    goToKnowledgeDetail({
      topic: item.title,
      title: item.title,
      summary: [item.detail, item.value].filter(Boolean).join('\n'),
      classification: copy.planSummaryClass,
    });
    return;
  }
  const statsLine = (item.numericalStats || [])
    .slice(0, 6)
    .map((s) => `${s.label}: ${s.value}${s.unit ? ` ${s.unit}` : ''}`)
    .join('; ');
  const summary = [
    item.paragraph,
    item.basis,
    item.stats,
    statsLine ? `${copy.numbersPrefix} ${statsLine}` : '',
    item.budgetEstimate ? `${copy.estimatedBudgetPrefix} ${item.budgetEstimate}` : '',
  ]
    .filter(Boolean)
    .join('\n\n');
  goToKnowledgeDetail({
    topic: `${item.title} ${item.classification || ''} farm practice`.trim(),
    title: item.title,
    summary: summary || item.detail,
    classification: item.classification,
  });
}

export function PlanMilestoneFlow({
  milestones,
  photoUris,
  uploadedStages,
  uploadingStageId,
  onUploadPhoto,
  canMarkDone,
  togglingStageId,
  onToggleDone,
}: PlanMilestoneFlowProps) {
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);
  const languageId = useLanguageId() ?? 'en';
  const copy = getPlansCopy(languageId);

  return (
    <View style={styles.list}>
      {milestones.map((item, index) => {
        const last = index === milestones.length - 1;
        const next = milestones[index + 1];
        const lineColor = connectorColor(item.status, next?.status, colors);
        const isDone = item.status === 'done';
        const showPhoto =
          PLAN_PHOTO_STAGES.has(item.id) &&
          (item.status === 'done' || item.status === 'current') &&
          Boolean(onUploadPhoto);
        const previewUri = photoUris?.[item.id];
        const uploaded = hasUploaded(item.id, uploadedStages);
        const uploading = uploadingStageId === item.id;
        const showDoneToggle = Boolean(canMarkDone && onToggleDone && !item.summary);
        const toggling = togglingStageId === item.id;
        const preview =
          item.classification ||
          item.budgetEstimate ||
          item.basis ||
          item.detail ||
          item.stats ||
          (item.summary ? item.value : undefined);

        return (
          <View key={item.id} style={styles.row}>
            <View style={styles.rail}>
              <View
                style={[
                  styles.node,
                  item.status === 'done' && styles.nodeDone,
                  item.status === 'current' && styles.nodeCurrent,
                  item.status === 'upcoming' && styles.nodeUpcoming,
                  item.summary && styles.nodeSummary,
                ]}
              >
                {item.status === 'done' ? (
                  <Ionicons name="checkmark" size={12} color={colors.onPrimary} />
                ) : (
                  <Ionicons
                    name={ICONS[item.id] ?? 'ellipse-outline'}
                    size={12}
                    color={item.status === 'current' ? colors.primary : colors.textMuted}
                  />
                )}
              </View>
              {last ? null : <View style={[styles.connector, { backgroundColor: lineColor }]} />}
            </View>
            <View style={[styles.card, item.summary && styles.summaryCard, last && styles.lastCard]}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={formatPlansTemplate(copy.openKnowledgeA11y, {
                  title: item.title,
                })}
                onPress={() => openStepKnowledge(item, copy)}
                style={({ pressed }) => [pressed && styles.cardPressed]}
              >
                <View style={styles.cardHead}>
                  <Text
                    style={[styles.title, item.summary && styles.summaryTitle]}
                    numberOfLines={1}
                  >
                    {item.title}
                  </Text>
                  {item.status === 'current' ? (
                    <Text style={styles.nowPill}>{copy.now}</Text>
                  ) : isDone && !item.summary ? (
                    <Text style={styles.donePill}>{copy.done}</Text>
                  ) : null}
                  <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
                </View>
                {item.classification && !item.summary ? (
                  <Text style={styles.classLine} numberOfLines={1}>
                    {item.classification}
                  </Text>
                ) : null}
                {item.numericalStats && item.numericalStats.length > 0 && !item.summary ? (
                  <Text style={styles.previewLine} numberOfLines={1}>
                    {item.numericalStats
                      .slice(0, 3)
                      .map((s) => `${s.label} ${s.value}${s.unit ? ` ${s.unit}` : ''}`)
                      .join(' · ')}
                  </Text>
                ) : preview ? (
                  <Text style={styles.previewLine} numberOfLines={2}>
                    {preview}
                  </Text>
                ) : null}
                <Text style={styles.tapHint}>{copy.tapKnowledgeGuide}</Text>
              </Pressable>

              {showDoneToggle ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={
                    isDone
                      ? `${copy.markNotDone}: ${item.title}`
                      : `${copy.markDone}: ${item.title}`
                  }
                  disabled={toggling}
                  onPress={() => onToggleDone?.(item.id, !isDone)}
                  style={({ pressed }) => [
                    styles.doneBtn,
                    isDone && styles.doneBtnActive,
                    pressed && styles.doneBtnPressed,
                    toggling && styles.uploadBtnDisabled,
                  ]}
                >
                  {toggling ? (
                    <ActivityIndicator size="small" color={colors.primary} />
                  ) : (
                    <Ionicons
                      name={isDone ? 'checkmark-circle' : 'ellipse-outline'}
                      size={18}
                      color={isDone ? colors.primary : colors.textMuted}
                    />
                  )}
                  <Text style={[styles.doneBtnText, isDone && styles.doneBtnTextActive]}>
                    {toggling ? copy.saving : isDone ? copy.markedDone : copy.markDone}
                  </Text>
                </Pressable>
              ) : null}

              {showPhoto ? (
                <View style={styles.photoBlock}>
                  {previewUri ? (
                    <Image source={{ uri: previewUri }} style={styles.preview} resizeMode="cover" />
                  ) : uploaded ? (
                    <View style={styles.uploadedBadge}>
                      <Ionicons name="image-outline" size={16} color={colors.primary} />
                      <Text style={styles.uploadedText}>{copy.photoSaved}</Text>
                    </View>
                  ) : null}
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`${copy.uploadPhoto}: ${item.title}`}
                    disabled={uploading || !onUploadPhoto}
                    onPress={() => onUploadPhoto?.(item.id)}
                    style={({ pressed }) => [
                      styles.uploadBtn,
                      pressed && styles.uploadBtnPressed,
                      uploading && styles.uploadBtnDisabled,
                    ]}
                  >
                    {uploading ? (
                      <ActivityIndicator size="small" color={colors.primary} />
                    ) : (
                      <Ionicons name="camera-outline" size={18} color={colors.primary} />
                    )}
                    <Text style={styles.uploadText}>
                      {uploading
                        ? copy.uploading
                        : previewUri || uploaded
                          ? copy.replacePhoto
                          : copy.uploadPhoto}
                    </Text>
                  </Pressable>
                </View>
              ) : null}
            </View>
          </View>
        );
      })}
    </View>
  );
}

function connectorColor(
  current: PlanMilestoneStatus,
  next: PlanMilestoneStatus | undefined,
  colors: ThemeColors,
): string {
  if (current === 'done' && (next === 'done' || next === 'current')) {
    return colors.primary;
  }
  return colors.border;
}

const makeStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    list: {
      paddingTop: 4,
    },
    row: {
      flexDirection: 'row',
      minHeight: 72,
    },
    rail: {
      width: 28,
      alignItems: 'center',
    },
    node: {
      width: 22,
      height: 22,
      borderRadius: 11,
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1,
    },
    nodeDone: {
      backgroundColor: colors.primary,
    },
    nodeCurrent: {
      backgroundColor: colors.paleSage,
      borderWidth: 2,
      borderColor: colors.primary,
    },
    nodeUpcoming: {
      backgroundColor: colors.surface,
      borderWidth: 1.5,
      borderColor: colors.border,
    },
    nodeSummary: {
      width: 24,
      height: 24,
      borderRadius: 12,
    },
    connector: {
      width: 2,
      flex: 1,
      minHeight: 18,
      marginVertical: 2,
      borderRadius: 999,
    },
    card: {
      flex: 1,
      minWidth: 0,
      marginLeft: 12,
      marginBottom: 12,
      backgroundColor: colors.elevatedSurface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 14,
      paddingHorizontal: 14,
      paddingVertical: 12,
    },
    cardPressed: {
      opacity: 0.92,
    },
    lastCard: {
      marginBottom: 8,
    },
    summaryCard: {
      backgroundColor: colors.paleSage,
      borderColor: colors.border,
    },
    cardHead: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 8,
    },
    title: {
      flex: 1,
      minWidth: 0,
      fontFamily: fonts.semibold,
      fontSize: 15,
      lineHeight: 20,
      color: colors.text,
    },
    summaryTitle: {
      fontSize: 14,
      letterSpacing: 0.3,
      color: colors.primary,
    },
    nowPill: {
      fontFamily: fonts.semibold,
      fontSize: 11,
      color: colors.primary,
      backgroundColor: colors.lightGreen,
      overflow: 'hidden',
      borderRadius: 999,
      paddingHorizontal: 8,
      paddingVertical: 3,
    },
    donePill: {
      fontFamily: fonts.semibold,
      fontSize: 11,
      color: colors.onPrimary,
      backgroundColor: colors.primary,
      overflow: 'hidden',
      borderRadius: 999,
      paddingHorizontal: 8,
      paddingVertical: 3,
    },
    classLine: {
      marginTop: 4,
      fontFamily: fonts.semibold,
      fontSize: 12,
      color: colors.primary,
    },
    previewLine: {
      marginTop: 6,
      fontFamily: fonts.body,
      fontSize: 13,
      lineHeight: 18,
      color: colors.textMuted,
    },
    tapHint: {
      marginTop: 6,
      fontFamily: fonts.semibold,
      fontSize: 11,
      color: colors.primary,
    },
    doneBtn: {
      marginTop: 10,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      minHeight: 40,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
      paddingHorizontal: 12,
    },
    doneBtnActive: {
      borderColor: colors.primary,
      backgroundColor: colors.paleSage,
    },
    doneBtnPressed: {
      backgroundColor: colors.paleSage,
    },
    doneBtnText: {
      fontFamily: fonts.semibold,
      fontSize: 14,
      color: colors.textMuted,
    },
    doneBtnTextActive: {
      color: colors.primary,
    },
    photoBlock: {
      marginTop: 12,
      gap: 8,
    },
    preview: {
      width: '100%',
      height: 140,
      borderRadius: 12,
      backgroundColor: colors.chipBg,
    },
    uploadedBadge: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      alignSelf: 'flex-start',
      backgroundColor: colors.paleSage,
      borderRadius: 999,
      paddingHorizontal: 10,
      paddingVertical: 6,
    },
    uploadedText: {
      fontFamily: fonts.semibold,
      fontSize: 12,
      color: colors.primary,
    },
    uploadBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      minHeight: 44,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
      paddingHorizontal: 12,
    },
    uploadBtnPressed: {
      backgroundColor: colors.paleSage,
    },
    uploadBtnDisabled: {
      opacity: 0.7,
    },
    uploadText: {
      fontFamily: fonts.semibold,
      fontSize: 14,
      color: colors.primary,
    },
  });
