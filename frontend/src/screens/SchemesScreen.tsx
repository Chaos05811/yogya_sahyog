import { Ionicons } from '@expo/vector-icons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useEffect, useMemo, useRef, useState } from 'react';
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

import { QuickHelpPageHeader } from '../components/quick-help/QuickHelpPageHeader';
import { AskAIFab } from '../components/AskAIFab';
import { KeyboardAvoidScreen } from '../components/KeyboardAvoidScreen';
import { SchemeDetailModal } from '../components/schemes/SchemeDetailModal';
import { useLanguageId } from '../hooks/useLiveCopy';
import { useProgressiveSchemeTranslate } from '../hooks/useProgressiveSchemeTranslate';
import { getQuickHelpCopy } from '../i18n/quickHelp';
import { searchSchemes, type SchemeRecord } from '../services/schemes';
import type { ThemeColors } from '../theme/colors';
import { useColors, useThemedStyles } from '../theme/ThemeProvider';
import { fonts } from '../theme/typography';
import { spacing } from '../theme/spacing';
import type { HomeStackParamList } from '../types';

type Props = NativeStackScreenProps<HomeStackParamList, 'Schemes'>;

const TOP_ELIGIBLE = 5;

export function SchemesScreen({ navigation }: Props) {
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);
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
  const [query, setQuery] = useState('');
  const [searchHits, setSearchHits] = useState<SchemeRecord[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [showAllEligible, setShowAllEligible] = useState(false);
  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const searchSeq = useRef(0);

  const trimmed = query.trim();
  const isSearching = trimmed.length > 0;

  const eligible = useMemo(() => [...national, ...stateSchemes], [national, stateSchemes]);
  const visibleEligible = showAllEligible ? eligible : eligible.slice(0, TOP_ELIGIBLE);
  const hiddenCount = Math.max(0, eligible.length - TOP_ELIGIBLE);

  useEffect(() => {
    return () => {
      if (searchTimer.current) {
        clearTimeout(searchTimer.current);
      }
    };
  }, []);

  function onChangeQuery(value: string) {
    setQuery(value);
    if (searchTimer.current) {
      clearTimeout(searchTimer.current);
    }
    const next = value.trim();
    if (!next) {
      searchSeq.current += 1;
      setSearchHits([]);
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
          const result = await searchSchemes(next);
          if (seq !== searchSeq.current) {
            return;
          }
          setSearchHits(result.schemes);
          setSearchError('');
        } catch (error) {
          if (seq !== searchSeq.current) {
            return;
          }
          setSearchHits([]);
          setSearchError(error instanceof Error ? error.message : ui.searchFailed);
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
    setSearchHits([]);
    setSearching(false);
    setSearchError('');
  }

  const statusText =
    status === 'loading'
      ? ui.loading
      : status === 'empty'
        ? ui.emptySaveLocation
        : status === 'error'
          ? errorMessage || ui.loadFailed
          : ui.readyNote;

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
      <Text style={styles.body} numberOfLines={3}>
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
      <View pointerEvents="none" style={styles.blob} />
      <SafeAreaView style={styles.safe} edges={['top']}>
        <QuickHelpPageHeader
          title={ui.title}
          subtitle={ui.subtitle}
          icon={<Ionicons name="business-outline" size={22} color={colors.primary} />}
          onBack={() => navigation.goBack()}
        />

        <View style={styles.searchWrap}>
          <View style={styles.searchRow}>
            <Ionicons name="search-outline" size={18} color={colors.textMuted} />
            <TextInput
              accessibilityLabel={ui.searchA11y}
              value={query}
              onChangeText={onChangeQuery}
              placeholder={ui.searchPlaceholder}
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
                accessibilityLabel={ui.clearSearch}
                onPress={clearSearch}
                hitSlop={8}
                style={styles.clearBtn}
              >
                <Ionicons name="close-circle" size={20} color={colors.textMuted} />
              </Pressable>
            ) : null}
          </View>
        </View>

        <KeyboardAvoidScreen style={styles.flex}>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
            contentContainerStyle={styles.content}
            showsVerticalScrollIndicator={false}
          >
            {stateName ? (
              <Text style={styles.context}>
                {ui.location}: {stateName}
                {casteName
                  ? ` • ${ui.caste}: ${casteName.toUpperCase()}`
                  : ` • ${ui.casteMissing}`}
              </Text>
            ) : null}
            {progressNote && !isSearching ? (
              <Text style={styles.translateNote}>{progressNote}</Text>
            ) : null}

            {isSearching ? (
              <>
                <Text style={styles.section}>{ui.resultsSection}</Text>
                {searching ? (
                  <View style={styles.loadingRow}>
                    <ActivityIndicator size="small" color={colors.primary} />
                    <Text style={styles.loadingText}>{ui.searching}</Text>
                  </View>
                ) : null}
                {searchError ? <Text style={styles.warn}>{searchError}</Text> : null}
                {!searching && !searchError && searchHits.length === 0 ? (
                  <Text style={styles.empty}>{ui.noResults}</Text>
                ) : null}
                {searchHits.map(renderCard)}
              </>
            ) : (
              <>
                {eligible.length ? (
                  <Text style={styles.section}>{ui.eligibleSection}</Text>
                ) : null}

                {visibleEligible.map(renderCard)}

                {hiddenCount > 0 ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={showAllEligible ? ui.showLess : ui.showAll}
                    onPress={() => setShowAllEligible((current) => !current)}
                    style={({ pressed }) => [styles.showAllBtn, pressed && styles.showAllBtnPressed]}
                  >
                    <Text style={styles.showAllText}>
                      {showAllEligible ? ui.showLess : `${ui.showAll} (+${hiddenCount})`}
                    </Text>
                    <Ionicons
                      name={showAllEligible ? 'chevron-up' : 'chevron-down'}
                      size={16}
                      color={colors.primary}
                    />
                  </Pressable>
                ) : null}

                <Text style={styles.notice}>{statusText}</Text>
              </>
            )}
          </ScrollView>
        </KeyboardAvoidScreen>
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
      backgroundColor: colors.background,
    },
    flex: {
      flex: 1,
    },
    blob: {
      position: 'absolute',
      top: -40,
      right: -50,
      width: 180,
      height: 180,
      borderRadius: 90,
      backgroundColor: colors.paleSage,
      opacity: 0.7,
    },
    safe: {
      flex: 1,
    },
    searchWrap: {
      paddingHorizontal: spacing.screen,
      paddingBottom: spacing.sm,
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
    content: {
      paddingHorizontal: spacing.screen,
      paddingBottom: spacing.xl,
      gap: spacing.md,
    },
    context: {
      color: colors.textMuted,
      fontFamily: fonts.medium,
      fontSize: 13,
      lineHeight: 18,
    },
    translateNote: {
      color: colors.primary,
      fontFamily: fonts.medium,
      fontSize: 13,
      lineHeight: 18,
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
    section: {
      marginTop: spacing.sm,
      color: colors.primary,
      fontFamily: fonts.semibold,
      fontSize: 15,
      lineHeight: 20,
    },
    showAllBtn: {
      alignSelf: 'center',
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      paddingVertical: 8,
      paddingHorizontal: 14,
      borderRadius: 999,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
    },
    showAllBtnPressed: {
      backgroundColor: colors.selectedCard,
    },
    showAllText: {
      color: colors.primary,
      fontFamily: fonts.semibold,
      fontSize: 13,
    },
    card: {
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
    body: {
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
    notice: {
      color: colors.textMuted,
      fontFamily: fonts.body,
      fontSize: 13,
      lineHeight: 19,
      marginTop: spacing.sm,
    },
  });
