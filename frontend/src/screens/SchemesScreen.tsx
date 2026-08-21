import { Ionicons } from '@expo/vector-icons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { QuickHelpPageHeader } from '../components/quick-help/QuickHelpPageHeader';
import { AskAIFab } from '../components/AskAIFab';
import { SchemeDetailModal } from '../components/schemes/SchemeDetailModal';
import { getSchemesCopy } from '../i18n/schemes';
import { fetchSchemes, type SchemeRecord } from '../services/schemes';
import { getLanguageId } from '../services/userStore';
import type { ThemeColors } from '../theme/colors';
import { useColors, useThemedStyles } from '../theme/ThemeProvider';
import { fonts } from '../theme/typography';
import { spacing } from '../theme/spacing';
import type { HomeStackParamList } from '../types';

type Props = NativeStackScreenProps<HomeStackParamList, 'Schemes'>;

function isNational(item: SchemeRecord): boolean {
  if (item.scope === 'national') {
    return true;
  }
  const state = (item.state || '').trim().toLowerCase();
  return !state || state === 'all' || state === 'india' || state === 'national' || state === 'central';
}

export function SchemesScreen({ navigation }: Props) {
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);
  const [languageId, setLanguageId] = useState('en');
  const [schemes, setSchemes] = useState<SchemeRecord[]>([]);
  const [stateName, setStateName] = useState('');
  const [casteName, setCasteName] = useState('');
  const [status, setStatus] = useState('Loading eligible schemes…');
  const [selected, setSelected] = useState<SchemeRecord | null>(null);
  const copy = getSchemesCopy(languageId);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      getLanguageId().then((id) => {
        if (active) {
          setLanguageId(id);
        }
      });
      setSchemes([]);
      setStatus('Loading eligible schemes…');
      fetchSchemes({ refresh: true })
        .then((result) => {
          if (!active) {
            return;
          }
          setStateName(result.state);
          setCasteName(result.caste || '');
          setSchemes(result.schemes);
          setStatus(
            result.schemes.length
              ? ''
              : 'No eligible schemes found for your location. Save your farm location and try again.',
          );
        })
        .catch((error) => {
          if (!active) {
            return;
          }
          setSchemes([]);
          setStatus(error instanceof Error ? error.message : 'Could not load schemes.');
        });
      return () => {
        active = false;
      };
    }, []),
  );

  const national = useMemo(() => schemes.filter(isNational), [schemes]);
  const stateSchemes = useMemo(() => schemes.filter((item) => !isNational(item)), [schemes]);

  const renderCard = (item: SchemeRecord) => (
    <Pressable
      key={item.id}
      accessibilityRole="button"
      accessibilityLabel={`Open details for ${item.name}`}
      onPress={() => setSelected(item)}
      style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
    >
      <Text style={styles.tag}>{isNational(item) ? 'All India' : item.state || 'State'}</Text>
      <Text style={styles.cardTitle}>{item.name}</Text>
      {item.fullName && item.fullName !== item.name ? (
        <Text style={styles.fullName} numberOfLines={2}>
          {item.fullName}
        </Text>
      ) : null}
      <Text style={styles.benefit} numberOfLines={2}>
        Support: {item.benefit || 'See full details for the amount'}
      </Text>
      <Text style={styles.body} numberOfLines={3}>
        {item.summary || item.text || 'Government farm support scheme.'}
      </Text>
      <Text style={styles.who} numberOfLines={2}>
        Who can apply: {item.eligibility || 'Check full details'}
      </Text>
      <Text style={styles.tapHint}>Tap for full details</Text>
    </Pressable>
  );

  return (
    <View style={styles.screen}>
      <View pointerEvents="none" style={styles.blob} />
      <SafeAreaView style={styles.safe} edges={['top']}>
        <QuickHelpPageHeader
          title="Government Schemes"
          subtitle="Top eligible schemes for your farm."
          icon={<Ionicons name="business-outline" size={22} color={colors.primary} />}
          onBack={() => navigation.goBack()}
        />
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          {stateName ? (
            <Text style={styles.context}>
              Location: {stateName}
              {casteName ? ` • Caste: ${casteName.toUpperCase()}` : ' • Caste not specified'}
            </Text>
          ) : null}

          {national.length ? (
            <>
              <Text style={styles.section}>All India schemes</Text>
              {national.map(renderCard)}
            </>
          ) : null}

          {stateSchemes.length ? (
            <>
              <Text style={styles.section}>{stateName || 'State'} schemes</Text>
              {stateSchemes.map(renderCard)}
            </>
          ) : null}

          <Text style={styles.notice}>{status || copy.lede}</Text>
        </ScrollView>
      </SafeAreaView>

      <SchemeDetailModal
        visible={Boolean(selected)}
        scheme={selected}
        onClose={() => setSelected(null)}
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
    section: {
      marginTop: spacing.sm,
      color: colors.primary,
      fontFamily: fonts.semibold,
      fontSize: 15,
      lineHeight: 20,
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
