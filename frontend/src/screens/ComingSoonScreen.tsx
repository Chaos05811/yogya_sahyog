import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';

import { QuickHelpPageHeader } from '../components/quick-help/QuickHelpPageHeader';
import { AskAIFab } from '../components/AskAIFab';
import { getHomeCopy, type HomeCopy } from '../i18n/home';
import { getLanguageId } from '../services/userStore';
import type { ThemeColors } from '../theme/colors';
import { useColors, useThemedStyles } from '../theme/ThemeProvider';
import { fonts } from '../theme/typography';
import { spacing } from '../theme/spacing';
import type { HomeStackParamList } from '../types';

type ScreenName = 'FinancialAdvisory' | 'HealthCheckup';
type Props<Name extends ScreenName> = NativeStackScreenProps<HomeStackParamList, Name>;

function ComingSoonBody({
  navigation,
  kind,
  icon,
  pageHeader,
}: {
  navigation: Props<ScreenName>['navigation'];
  kind: 'money' | 'cropHealth' | 'fertilizer' | 'pest';
  icon: keyof typeof Ionicons.glyphMap;
  pageHeader?: {
    title: string;
    subtitle: string;
    icon: keyof typeof Ionicons.glyphMap;
  };
}) {
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);
  const [copy, setCopy] = useState<HomeCopy>(getHomeCopy('en'));

  useFocusEffect(
    useCallback(() => {
      let active = true;
      getLanguageId().then((id) => {
        if (active) {
          setCopy(getHomeCopy(id));
        }
      });
      return () => {
        active = false;
      };
    }, []),
  );

  const title =
    kind === 'money'
      ? copy.money
      : kind === 'cropHealth'
        ? copy.cropHealth
        : kind === 'fertilizer'
          ? copy.fertilizer
          : copy.pest;
  const subtitle =
    kind === 'money'
      ? copy.moneySoon
      : kind === 'cropHealth'
        ? copy.cropHealthSoon
        : kind === 'fertilizer'
          ? copy.fertilizerSoon
          : copy.pestSoon;

  return (
    <View style={styles.screen}>
      <View pointerEvents="none" style={styles.blobOne} />
      <View pointerEvents="none" style={styles.blobTwo} />
      <SafeAreaView style={styles.safe} edges={['top']}>
        {pageHeader ? (
          <QuickHelpPageHeader
            title={pageHeader.title}
            subtitle={pageHeader.subtitle}
            icon={<Ionicons name={pageHeader.icon} size={22} color={colors.primary} />}
            onBack={() => navigation.goBack()}
          />
        ) : (
          <View style={styles.topBar}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Back"
              onPress={() => navigation.goBack()}
              style={styles.backBtn}
            >
              <Ionicons name="chevron-back" size={22} color={colors.primary} />
            </Pressable>
            <Text style={styles.topTitle}>{title}</Text>
          </View>
        )}

        <View style={[styles.body, pageHeader ? styles.bodyAfterHeader : null]}>
          <View style={styles.iconWrap}>
            <Ionicons name={icon} size={32} color={colors.primary} />
          </View>
          <Text style={styles.heading}>{title}</Text>
          <Text style={styles.copy}>{subtitle}</Text>
          <View style={styles.noteCard}>
            <Text style={styles.noteTitle}>Coming next</Text>
            <Text style={styles.noteBody}>This screen is ready to plug in. The layout and theme stay as you see here.</Text>
          </View>
        </View>
      </SafeAreaView>
      <AskAIFab />
    </View>
  );
}

export function FinancialAdvisoryScreen({ navigation }: Props<'FinancialAdvisory'>) {
  return <ComingSoonBody navigation={navigation} kind="money" icon="cash-outline" />;
}

export function HealthCheckupScreen({ navigation }: Props<'HealthCheckup'>) {
  return <ComingSoonBody navigation={navigation} kind="cropHealth" icon="medkit-outline" />;
}

const makeStyles = (colors: ThemeColors) =>
  StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  blobOne: {
    position: 'absolute',
    top: -40,
    right: -50,
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: colors.lightGreen,
    opacity: 0.5,
  },
  blobTwo: {
    position: 'absolute',
    bottom: 80,
    left: -60,
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: colors.paleSage,
    opacity: 0.8,
  },
  safe: {
    flex: 1,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.screen,
    paddingVertical: spacing.sm,
  },
  backBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topTitle: {
    flex: 1,
    color: colors.primary,
    fontFamily: fonts.semibold,
    fontSize: 16,
  },
  body: {
    paddingHorizontal: spacing.screen,
    paddingTop: spacing.lg,
  },
  bodyAfterHeader: {
    paddingTop: 0,
  },
  iconWrap: {
    width: 64,
    height: 64,
    borderRadius: 20,
    backgroundColor: colors.paleSage,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
  },
  heading: {
    color: colors.text,
    fontFamily: fonts.serif,
    fontSize: 30,
    marginBottom: spacing.sm,
  },
  copy: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 16,
    lineHeight: 24,
    marginBottom: spacing.lg,
  },
  noteCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 18,
    padding: spacing.card,
  },
  noteTitle: {
    color: colors.text,
    fontFamily: fonts.semibold,
    fontSize: 16,
    marginBottom: spacing.sm,
  },
  noteBody: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 15,
    lineHeight: 22,
  },
});
