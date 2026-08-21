import { Ionicons } from '@expo/vector-icons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AskAIFab } from '../components/AskAIFab';
import { QuickHelpPageHeader } from '../components/quick-help/QuickHelpPageHeader';
import { getKnowledgeCopy } from '../i18n/knowledge';
import {
  fetchKnowledgeDetail,
  type KnowledgeDetailResult,
  type KnowledgeSearchHit,
} from '../services/knowledge';
import { getLanguageId } from '../services/userStore';
import type { ThemeColors } from '../theme/colors';
import { useColors, useThemedStyles } from '../theme/ThemeProvider';
import { fonts } from '../theme/typography';
import { spacing } from '../theme/spacing';
import type { RootStackParamList } from '../types';
import {
  friendlyKnowledgeTitle,
  RichKnowledgeText,
  sanitizeKnowledgeText,
} from '../utils/knowledgeDisplay';

type Props = NativeStackScreenProps<RootStackParamList, 'KnowledgeDetail'>;

function typeBadge(type: string | undefined, fallback: string): string {
  const t = String(type || '').toLowerCase();
  if (t === 'scheme') {
    return 'Scheme';
  }
  if (t === 'crop_profile') {
    return 'Crop';
  }
  if (t === 'schema') {
    return 'Reference';
  }
  return fallback;
}

export function KnowledgeDetailScreen({ navigation, route }: Props) {
  const { topic, title, summary, classification } = route.params;
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);
  const [languageId, setLanguageId] = useState('en');
  const copy = getKnowledgeCopy(languageId);
  const heading = sanitizeKnowledgeText(title?.trim() || topic.trim() || copy.detailTitle);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [detail, setDetail] = useState<KnowledgeDetailResult | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await fetchKnowledgeDetail({
        topic: topic || heading,
        title: heading,
        summary: [classification, summary].filter(Boolean).join('\n\n') || undefined,
      });
      setDetail(result);
    } catch (err) {
      setDetail(null);
      setError(err instanceof Error ? err.message : copy.detailFailed);
    } finally {
      setLoading(false);
    }
  }, [topic, heading, classification, summary, copy.detailFailed]);

  useEffect(() => {
    let active = true;
    getLanguageId().then((id) => {
      if (active) {
        setLanguageId(id);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const contextText = sanitizeKnowledgeText(summary || '');

  return (
    <View style={styles.screen}>
      <SafeAreaView style={styles.safe} edges={['top']}>
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <QuickHelpPageHeader
            title={heading}
            subtitle={classification || copy.detailSubtitle}
            onBack={() => navigation.goBack()}
            icon={<Ionicons name="book-outline" size={22} color={colors.primary} />}
          />

          {contextText ? (
            <View style={styles.seedCard}>
              <Text style={styles.sectionLabel}>{copy.contextLabel}</Text>
              <RichKnowledgeText text={contextText} style={styles.seedBody} />
            </View>
          ) : null}

          {loading ? (
            <View style={styles.loadingBox}>
              <ActivityIndicator size="large" color={colors.primary} />
              <Text style={styles.loadingText}>{copy.detailLoading}</Text>
            </View>
          ) : null}

          {error ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{error}</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={copy.retry}
                onPress={() => void load()}
                style={({ pressed }) => [styles.retryBtn, pressed && styles.retryPressed]}
              >
                <Text style={styles.retryText}>{copy.retry}</Text>
              </Pressable>
            </View>
          ) : null}

          {!loading && !error && detail ? (
            <>
              {detail.answer ? (
                <>
                  <Text style={styles.sectionLabel}>{copy.answerLabel}</Text>
                  <View style={styles.answerCard}>
                    <RichKnowledgeText text={detail.answer} style={styles.answerBody} />
                  </View>
                </>
              ) : null}

              <Text
                style={[styles.sectionLabel, detail.answer ? styles.sectionSpacer : undefined]}
              >
                {copy.sourcesLabel}
                {detail.results.length ? ` (${detail.results.length})` : ''}
              </Text>
              {detail.results.length === 0 ? (
                <Text style={styles.empty}>{copy.noSources}</Text>
              ) : (
                detail.results.map((hit: KnowledgeSearchHit, index: number) => {
                  const tipTitle = friendlyKnowledgeTitle(hit, index);
                  const tipBody = sanitizeKnowledgeText(hit.body);
                  if (!tipBody) {
                    return null;
                  }
                  return (
                    <View key={hit.id} style={styles.sourceCard}>
                      <Text style={styles.badge}>{typeBadge(hit.type, copy.tipLabel)}</Text>
                      <Text style={styles.index}>{String(index + 1).padStart(2, '0')}</Text>
                      <Text style={styles.sourceTitle}>{tipTitle}</Text>
                      <RichKnowledgeText text={tipBody} style={styles.sourceBody} />
                    </View>
                  );
                })
              )}
            </>
          ) : null}
        </ScrollView>
      </SafeAreaView>
      <AskAIFab />
    </View>
  );
}

const makeStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: colors.background,
    },
    safe: {
      flex: 1,
    },
    content: {
      paddingBottom: spacing.xl + 48,
    },
    seedCard: {
      marginHorizontal: spacing.screen,
      marginBottom: spacing.md,
      backgroundColor: colors.paleSage,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: colors.border,
      padding: spacing.card,
      gap: 6,
    },
    seedBody: {
      fontFamily: fonts.body,
      fontSize: 14,
      lineHeight: 22,
      color: colors.text,
    },
    loadingBox: {
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: 40,
      gap: 12,
    },
    loadingText: {
      fontFamily: fonts.body,
      fontSize: 14,
      color: colors.textMuted,
    },
    errorBox: {
      marginHorizontal: spacing.screen,
      padding: spacing.card,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
      gap: 12,
    },
    errorText: {
      fontFamily: fonts.body,
      fontSize: 14,
      lineHeight: 20,
      color: colors.textMuted,
    },
    retryBtn: {
      alignSelf: 'flex-start',
      backgroundColor: colors.primary,
      borderRadius: 12,
      paddingHorizontal: 14,
      paddingVertical: 10,
    },
    retryPressed: {
      opacity: 0.9,
    },
    retryText: {
      fontFamily: fonts.semibold,
      fontSize: 14,
      color: colors.onPrimary,
    },
    sectionLabel: {
      marginHorizontal: spacing.screen,
      marginBottom: 8,
      fontFamily: fonts.semibold,
      fontSize: 13,
      letterSpacing: 0.3,
      color: colors.primary,
      textTransform: 'uppercase',
    },
    sectionSpacer: {
      marginTop: spacing.lg,
    },
    answerCard: {
      marginHorizontal: spacing.screen,
      backgroundColor: colors.surface,
      borderRadius: 18,
      borderWidth: 1,
      borderColor: colors.border,
      padding: spacing.card,
    },
    answerBody: {
      fontFamily: fonts.body,
      fontSize: 15,
      lineHeight: 24,
      color: colors.text,
    },
    empty: {
      marginHorizontal: spacing.screen,
      fontFamily: fonts.body,
      fontSize: 14,
      lineHeight: 20,
      color: colors.textMuted,
    },
    sourceCard: {
      marginHorizontal: spacing.screen,
      marginBottom: spacing.md,
      backgroundColor: colors.elevatedSurface,
      borderRadius: 18,
      borderWidth: 1,
      borderColor: colors.border,
      padding: spacing.card,
    },
    badge: {
      alignSelf: 'flex-start',
      fontFamily: fonts.semibold,
      fontSize: 11,
      color: colors.primary,
      backgroundColor: colors.paleSage,
      overflow: 'hidden',
      borderRadius: 999,
      paddingHorizontal: 8,
      paddingVertical: 3,
      marginBottom: 6,
    },
    index: {
      color: colors.mutedSage,
      fontFamily: fonts.bold,
      fontSize: 13,
      marginBottom: 4,
    },
    sourceTitle: {
      fontFamily: fonts.semibold,
      fontSize: 16,
      lineHeight: 22,
      color: colors.text,
      marginBottom: 8,
    },
    sourceBody: {
      fontFamily: fonts.body,
      fontSize: 14,
      lineHeight: 22,
      color: colors.textMuted,
    },
  });
