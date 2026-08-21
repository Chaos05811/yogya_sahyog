import { Ionicons } from '@expo/vector-icons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useCallback, useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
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

type Props = NativeStackScreenProps<ProfileStackParamList, 'EnrolledSchemeDetail'>;

export function EnrolledSchemeDetailScreen({ navigation, route }: Props) {
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);
  const [languageId, setLanguageId] = useState('en');
  const [scheme, setScheme] = useState<SchemeRecord | null>(null);
  const hub = getProfileHubCopy(languageId);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      (async () => {
        try {
          const [lang, result] = await Promise.all([getLanguageId(), fetchSchemes()]);
          if (!active) return;
          setLanguageId(lang);
          setScheme(result.schemes.find((item) => item.id === route.params.schemeId) ?? null);
        } catch {
          if (!active) return;
          setLanguageId(await getLanguageId());
          setScheme(null);
        }
      })();
      return () => {
        active = false;
      };
    }, [route.params.schemeId]),
  );

  const summary = scheme?.summary || scheme?.text || '';
  const benefit = scheme?.benefit || scheme?.benefitsFull;
  const eligibility = scheme?.eligibility || scheme?.eligibilityFull;
  const details = scheme?.details || scheme?.application;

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
          <Text style={styles.topTitle}>{hub.schemeDetail}</Text>
          <View style={styles.sideSpacer} />
        </View>

        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          {scheme ? (
            <>
              <Text style={styles.title}>{scheme.name}</Text>
              <View style={styles.pill}>
                <Text style={styles.pillText}>{hub.schemesApplied}</Text>
              </View>
              {summary ? <Text style={styles.body}>{summary}</Text> : null}
              {benefit ? (
                <View style={styles.block}>
                  <Text style={styles.blockLabel}>Benefit</Text>
                  <Text style={styles.blockValue}>{benefit}</Text>
                </View>
              ) : null}
              {eligibility ? (
                <View style={styles.block}>
                  <Text style={styles.blockLabel}>Eligibility</Text>
                  <Text style={styles.blockValue}>{eligibility}</Text>
                </View>
              ) : null}
              {details ? (
                <View style={styles.block}>
                  <Text style={styles.blockLabel}>Details</Text>
                  <Text style={styles.blockValue}>{details}</Text>
                </View>
              ) : null}
              {scheme.url ? (
                <Pressable
                  onPress={() => {
                    void Linking.openURL(scheme.url);
                  }}
                  style={({ pressed }) => [styles.linkBtn, pressed && styles.linkBtnPressed]}
                >
                  <Text style={styles.linkText}>{hub.schemesView}</Text>
                </Pressable>
              ) : null}
            </>
          ) : (
            <Text style={styles.body}>{hub.schemesLoadFailed}</Text>
          )}
        </ScrollView>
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
    content: {
      paddingHorizontal: spacing.screen,
      paddingTop: spacing.md,
      paddingBottom: spacing.xxl,
    },
    title: {
      color: colors.text,
      fontFamily: fonts.serif,
      fontSize: 28,
      marginBottom: spacing.sm,
    },
    pill: {
      alignSelf: 'flex-start',
      backgroundColor: colors.paleSage,
      borderRadius: 20,
      paddingHorizontal: 10,
      paddingVertical: 4,
      marginBottom: spacing.md,
    },
    pillText: {
      color: colors.primary,
      fontFamily: fonts.semibold,
      fontSize: 12,
    },
    body: {
      color: colors.textMuted,
      fontFamily: fonts.body,
      fontSize: 15,
      lineHeight: 23,
      marginBottom: spacing.lg,
    },
    block: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 16,
      padding: spacing.card,
      marginBottom: spacing.md,
    },
    blockLabel: {
      color: colors.secondary,
      fontFamily: fonts.semibold,
      fontSize: 12,
      marginBottom: 6,
    },
    blockValue: {
      color: colors.text,
      fontFamily: fonts.body,
      fontSize: 15,
      lineHeight: 22,
    },
    linkBtn: {
      marginTop: spacing.sm,
      minHeight: 48,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
      alignItems: 'center',
      justifyContent: 'center',
    },
    linkBtnPressed: { opacity: 0.9 },
    linkText: {
      color: colors.primary,
      fontFamily: fonts.semibold,
      fontSize: 15,
    },
  });
