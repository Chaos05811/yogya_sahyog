import { Ionicons } from '@expo/vector-icons';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';

import { AskAIFab } from '../components/AskAIFab';
import { KeyboardAvoidScreen } from '../components/KeyboardAvoidScreen';
import { getKnowledgeCopy, type KnowledgeItem } from '../i18n/knowledge';
import { goToKnowledgeDetail } from '../navigation';
import {
  searchKnowledge,
  type KnowledgeSearchHit,
} from '../services/knowledge';
import { getLanguageId } from '../services/userStore';
import type { ThemeColors } from '../theme/colors';
import { useColors, useThemedStyles } from '../theme/ThemeProvider';
import { fonts } from '../theme/typography';
import { spacing } from '../theme/spacing';
import {
  friendlyKnowledgeTitle,
  stripMarkdownMarkers,
  sanitizeKnowledgeText,
} from '../utils/knowledgeDisplay';

function matchesQuery(item: KnowledgeItem, query: string): boolean {
  const needle = query.trim().toLowerCase();
  if (!needle) {
    return true;
  }
  const hay = `${item.title} ${item.body}`.toLowerCase();
  return needle.split(/\s+/).every((part) => part && hay.includes(part));
}

export function KnowledgeScreen() {
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);
  const [languageId, setLanguageId] = useState('en');
  const copy = getKnowledgeCopy(languageId);

  const [query, setQuery] = useState('');
  const [ragHits, setRagHits] = useState<KnowledgeSearchHit[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState('');
  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const searchSeq = useRef(0);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      getLanguageId().then((id) => {
        if (active) {
          setLanguageId(id);
        }
      });
      return () => {
        active = false;
      };
    }, []),
  );

  useEffect(() => {
    return () => {
      if (searchTimer.current) {
        clearTimeout(searchTimer.current);
      }
    };
  }, []);

  const localMatches = useMemo(
    () => copy.items.filter((item) => matchesQuery(item, query)),
    [copy.items, query],
  );

  const trimmed = query.trim();
  const isSearching = trimmed.length > 0;

  function onChangeQuery(value: string) {
    setQuery(value);
    if (searchTimer.current) {
      clearTimeout(searchTimer.current);
    }
    const next = value.trim();
    if (!next) {
      searchSeq.current += 1;
      setRagHits([]);
      setSearching(false);
      setSearchError('');
      return;
    }
    setSearching(true);
    setSearchError('');
    const seq = ++searchSeq.current;
    searchTimer.current = setTimeout(() => {
      void (async () => {
        try {
          const result = await searchKnowledge(next);
          if (seq !== searchSeq.current) {
            return;
          }
          setRagHits(result.results);
          setSearchError('');
        } catch (error) {
          if (seq !== searchSeq.current) {
            return;
          }
          setRagHits([]);
          setSearchError(error instanceof Error ? error.message : copy.searchFailed);
        } finally {
          if (seq === searchSeq.current) {
            setSearching(false);
          }
        }
      })();
    }, 420);
  }

  function clearSearch() {
    if (searchTimer.current) {
      clearTimeout(searchTimer.current);
    }
    searchSeq.current += 1;
    setQuery('');
    setRagHits([]);
    setSearching(false);
    setSearchError('');
  }

  function openTopic(input: {
    topic: string;
    title: string;
    summary?: string;
    classification?: string;
  }) {
    goToKnowledgeDetail(input);
  }

  return (
    <View style={styles.screen}>
      <View pointerEvents="none" style={styles.blob} />
      <SafeAreaView style={styles.safe} edges={['top']}>
        <KeyboardAvoidScreen style={styles.flex}>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
            contentContainerStyle={styles.content}
            showsVerticalScrollIndicator={false}
          >
            <Text style={styles.title}>{copy.title}</Text>
            <Text style={styles.lede}>{copy.lede}</Text>

            <View style={styles.searchRow}>
              <Ionicons name="search-outline" size={18} color={colors.textMuted} />
              <TextInput
                accessibilityLabel={copy.searchA11y}
                value={query}
                onChangeText={onChangeQuery}
                placeholder={copy.searchPlaceholder}
                placeholderTextColor={colors.textMuted}
                style={styles.searchInput}
                returnKeyType="search"
                autoCorrect={false}
                autoCapitalize="none"
                clearButtonMode="never"
              />
              {trimmed ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={copy.clearSearch}
                  onPress={clearSearch}
                  hitSlop={8}
                  style={styles.clearBtn}
                >
                  <Ionicons name="close-circle" size={20} color={colors.textMuted} />
                </Pressable>
              ) : null}
            </View>

            {isSearching ? (
              <>
                <Text style={styles.section}>{copy.localSection}</Text>
                {localMatches.length === 0 ? (
                  <Text style={styles.empty}>{copy.noLocal}</Text>
                ) : (
                  localMatches.map((item, index) => (
                    <Pressable
                      key={item.id}
                      accessibilityRole="button"
                      accessibilityLabel={`${copy.openDetail}: ${item.title}`}
                      onPress={() =>
                        openTopic({
                          topic: item.title,
                          title: item.title,
                          summary: item.body,
                          classification: copy.tipLabel,
                        })
                      }
                      style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
                    >
                      <Text style={styles.badge}>{copy.tipLabel}</Text>
                      <Text style={styles.index}>{String(index + 1).padStart(2, '0')}</Text>
                      <Text style={styles.cardTitle}>{item.title}</Text>
                      <Text style={styles.body} numberOfLines={4}>
                        {item.body}
                      </Text>
                      <Text style={styles.openHint}>{copy.openDetail}</Text>
                    </Pressable>
                  ))
                )}

                <Text style={styles.section}>{copy.resultsSection}</Text>
                {searching ? (
                  <View style={styles.loadingRow}>
                    <ActivityIndicator size="small" color={colors.primary} />
                    <Text style={styles.loadingText}>{copy.searching}</Text>
                  </View>
                ) : null}
                {searchError ? <Text style={styles.warn}>{searchError}</Text> : null}
                {!searching && !searchError && ragHits.length === 0 ? (
                  <Text style={styles.empty}>{copy.noResults}</Text>
                ) : null}
                {ragHits.map((hit, index) => {
                  const tipTitle = friendlyKnowledgeTitle(hit, index);
                  const tipBody = sanitizeKnowledgeText(hit.body);
                  if (!tipBody) {
                    return null;
                  }
                  return (
                    <Pressable
                      key={hit.id}
                      accessibilityRole="button"
                      accessibilityLabel={`${copy.openDetail}: ${tipTitle}`}
                      onPress={() =>
                        openTopic({
                          topic: tipTitle,
                          title: tipTitle,
                          summary: tipBody,
                          classification:
                            hit.type === 'scheme'
                              ? 'Scheme'
                              : hit.type === 'crop_profile'
                                ? 'Crop'
                                : copy.tipLabel,
                        })
                      }
                      style={({ pressed }) => [
                        styles.card,
                        styles.ragCard,
                        pressed && styles.cardPressed,
                      ]}
                    >
                      <Text style={styles.badge}>
                        {hit.type === 'scheme'
                          ? 'Scheme'
                          : hit.type === 'crop_profile'
                            ? 'Crop'
                            : copy.tipLabel}
                      </Text>
                      <Text style={styles.index}>{String(index + 1).padStart(2, '0')}</Text>
                      <Text style={styles.cardTitle}>{tipTitle}</Text>
                      <Text style={styles.body} numberOfLines={4}>
                        {stripMarkdownMarkers(tipBody)}
                      </Text>
                      <Text style={styles.openHint}>{copy.openDetail}</Text>
                    </Pressable>
                  );
                })}
              </>
            ) : (
              <>
                <Text style={styles.section}>{copy.librarySection}</Text>
                {copy.items.map((item, index) => (
                  <Pressable
                    key={item.id}
                    accessibilityRole="button"
                    accessibilityLabel={`${copy.openDetail}: ${item.title}`}
                    onPress={() =>
                      openTopic({
                        topic: item.title,
                        title: item.title,
                        summary: item.body,
                        classification: copy.tipLabel,
                      })
                    }
                    style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
                  >
                    <Text style={styles.index}>{String(index + 1).padStart(2, '0')}</Text>
                    <Text style={styles.cardTitle}>{item.title}</Text>
                    <Text style={styles.body} numberOfLines={4}>
                      {item.body}
                    </Text>
                    <Text style={styles.openHint}>{copy.openDetail}</Text>
                  </Pressable>
                ))}
              </>
            )}
          </ScrollView>
        </KeyboardAvoidScreen>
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
    flex: {
      flex: 1,
    },
    blob: {
      position: 'absolute',
      bottom: 80,
      left: -60,
      width: 160,
      height: 160,
      borderRadius: 80,
      backgroundColor: colors.lightGreen,
      opacity: 0.55,
    },
    safe: {
      flex: 1,
    },
    content: {
      paddingHorizontal: spacing.screen,
      paddingTop: spacing.sm,
      paddingBottom: spacing.xl,
      gap: spacing.md,
    },
    title: {
      color: colors.text,
      fontFamily: fonts.serif,
      fontSize: 32,
    },
    lede: {
      color: colors.textMuted,
      fontFamily: fonts.body,
      fontSize: 15,
      lineHeight: 22,
      marginTop: -8,
    },
    searchRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      minHeight: 48,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
      paddingHorizontal: 12,
    },
    searchInput: {
      flex: 1,
      minWidth: 0,
      fontFamily: fonts.body,
      fontSize: 15,
      color: colors.text,
      paddingVertical: Platform.OS === 'ios' ? 10 : 8,
    },
    clearBtn: {
      padding: 2,
    },
    section: {
      marginTop: 4,
      fontFamily: fonts.semibold,
      fontSize: 14,
      color: colors.primary,
    },
    card: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 18,
      padding: spacing.card,
    },
    cardPressed: {
      backgroundColor: colors.paleSage,
    },
    ragCard: {
      backgroundColor: colors.elevatedSurface,
    },
    openHint: {
      marginTop: 10,
      fontFamily: fonts.semibold,
      fontSize: 12,
      color: colors.primary,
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
      marginBottom: spacing.xs,
    },
    cardTitle: {
      color: colors.text,
      fontFamily: fonts.semibold,
      fontSize: 17,
      lineHeight: 24,
      marginBottom: spacing.sm,
    },
    body: {
      color: colors.textMuted,
      fontFamily: fonts.body,
      fontSize: 15,
      lineHeight: 22,
    },
    empty: {
      color: colors.textMuted,
      fontFamily: fonts.body,
      fontSize: 14,
      lineHeight: 20,
    },
    warn: {
      color: colors.textMuted,
      fontFamily: fonts.body,
      fontSize: 13,
      lineHeight: 18,
    },
    loadingRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      paddingVertical: 4,
    },
    loadingText: {
      color: colors.textMuted,
      fontFamily: fonts.body,
      fontSize: 14,
    },
  });
