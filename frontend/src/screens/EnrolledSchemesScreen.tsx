import { Ionicons } from '@expo/vector-icons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';

import { getProfileHubCopy } from '../i18n/profileHub';
import { fetchSchemes, type SchemeRecord } from '../services/schemes';
import { getLanguageId } from '../services/userStore';
import type { ThemeColors } from '../theme/colors';
import { useColors, useThemedStyles } from '../theme/ThemeProvider';
import { fonts } from '../theme/typography';
import { spacing } from '../theme/spacing';
import type { ProfileStackParamList } from '../types';

type Props = NativeStackScreenProps<ProfileStackParamList, 'EnrolledSchemes'>;

function schemeSummary(scheme: SchemeRecord): string {
  return scheme.summary || scheme.text || scheme.fullName || '';
}

export function EnrolledSchemesScreen({ navigation }: Props) {
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);
  const [languageId, setLanguageId] = useState('en');
  const [schemes, setSchemes] = useState<SchemeRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const hub = getProfileHubCopy(languageId);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      (async () => {
        setLoading(true);
        setError(false);
        const lang = await getLanguageId();
        try {
          const result = await fetchSchemes();
          if (active) {
            setLanguageId(lang);
            setSchemes(result.schemes);
            setLoading(false);
          }
        } catch {
          if (active) {
            setLanguageId(lang);
            setSchemes([]);
            setError(true);
            setLoading(false);
          }
        }
      })();
      return () => {
        active = false;
      };
    }, []),
  );

  return (
    <View style={styles.screen}>
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.topBar}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={hub.back}
            onPress={() => navigation.goBack()}
            style={styles.iconBtn}
          >
            <Ionicons name="chevron-back" size={22} color={colors.primary} />
          </Pressable>
          <Text style={styles.topTitle}>{hub.schemesTitle}</Text>
          <View style={styles.sideSpacer} />
        </View>

        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator color={colors.primary} />
          </View>
        ) : (
          <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
            {error ? (
              <Text style={styles.empty}>{hub.schemesLoadFailed}</Text>
            ) : schemes.length === 0 ? (
              <Text style={styles.empty}>{hub.schemesEmpty}</Text>
            ) : (
              schemes.map((scheme) => (
                <Pressable
                  key={scheme.id}
                  onPress={() =>
                    navigation.navigate('EnrolledSchemeDetail', { schemeId: scheme.id })
                  }
                  style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
                >
                  <View style={styles.cardTop}>
                    <Text style={styles.cardTitle}>{scheme.name}</Text>
                    <View style={styles.pill}>
                      <Text style={styles.pillText}>{hub.schemesApplied}</Text>
                    </View>
                  </View>
                  <Text style={styles.cardBody} numberOfLines={3}>
                    {schemeSummary(scheme)}
                  </Text>
                  <Text style={styles.cardLink}>{hub.schemesView}</Text>
                </Pressable>
              ))
            )}
          </ScrollView>
        )}
      </SafeAreaView>
    </View>
  );
}

const makeStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.background },
    safe: { flex: 1 },
    topBar: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: spacing.screen,
      paddingTop: spacing.md,
      paddingBottom: spacing.sm,
    },
    iconBtn: {
      width: 44,
      height: 44,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
      alignItems: 'center',
      justifyContent: 'center',
    },
    sideSpacer: {
      width: 44,
      height: 44,
    },
    topTitle: {
      color: colors.primary,
      fontFamily: fonts.semibold,
      fontSize: 17,
    },
    center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
    content: {
      paddingHorizontal: spacing.screen,
      paddingTop: spacing.md,
      paddingBottom: spacing.xxl,
    },
    empty: {
      color: colors.textMuted,
      fontFamily: fonts.body,
      fontSize: 15,
      lineHeight: 22,
      marginTop: spacing.lg,
    },
    card: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 18,
      padding: spacing.card,
      marginBottom: spacing.md,
    },
    cardPressed: { opacity: 0.9 },
    cardTop: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 8,
      marginBottom: spacing.sm,
    },
    cardTitle: {
      flex: 1,
      color: colors.text,
      fontFamily: fonts.bold,
      fontSize: 17,
    },
    pill: {
      backgroundColor: colors.paleSage,
      borderRadius: 20,
      paddingHorizontal: 10,
      paddingVertical: 4,
    },
    pillText: {
      color: colors.primary,
      fontFamily: fonts.semibold,
      fontSize: 12,
    },
    cardBody: {
      color: colors.textMuted,
      fontFamily: fonts.body,
      fontSize: 14,
      lineHeight: 21,
      marginBottom: spacing.sm,
    },
    cardLink: {
      color: colors.primary,
      fontFamily: fonts.semibold,
      fontSize: 14,
    },
  });
