import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';

import { getPlanById } from '../services/plan';
import type { ThemeColors } from '../theme/colors';
import { useColors, useThemedStyles } from '../theme/ThemeProvider';
import { fonts } from '../theme/typography';
import { spacing } from '../theme/spacing';
import type { FarmPlan, RootStackParamList } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'PlanDetail'>;

export function PlanDetailScreen({ navigation, route }: Props) {
  const { planId } = route.params;
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);
  const [plan, setPlan] = useState<FarmPlan | null>(null);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      getPlanById(planId).then((next) => {
        if (active) {
          setPlan(next);
        }
      });
      return () => {
        active = false;
      };
    }, [planId]),
  );

  const ongoing = plan?.status === 'ongoing';

  return (
    <View style={styles.screen}>
      <View pointerEvents="none" style={styles.blob} />
      <SafeAreaView style={styles.safe}>
        <View style={styles.topBar}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Back"
            onPress={() => navigation.goBack()}
            style={styles.backBtn}
          >
            <Ionicons name="chevron-back" size={22} color={colors.primary} />
          </Pressable>
          <Text style={styles.topTitle}>Plan</Text>
          <View style={styles.backBtn} />
        </View>

        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          {plan ? (
            <>
              <View style={[styles.badge, ongoing ? styles.badgeLive : styles.badgePast]}>
                <Text style={[styles.badgeText, ongoing ? styles.badgeLiveText : styles.badgePastText]}>
                  {ongoing ? 'Ongoing now' : 'Completed'}
                </Text>
              </View>
              <Text style={styles.title}>{plan.title}</Text>
              {plan.season ? <Text style={styles.season}>{plan.season}</Text> : null}
              <Text style={styles.body}>{plan.description}</Text>
              <View style={styles.noteCard}>
                <Text style={styles.noteTitle}>Full plan view</Text>
                <Text style={styles.noteBody}>
                  Crop calendar, tasks, and Ask AI details for this plan will open here next.
                </Text>
              </View>
            </>
          ) : (
            <Text style={styles.body}>This plan could not be found.</Text>
          )}
        </ScrollView>
      </SafeAreaView>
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
    top: -50,
    right: -40,
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: colors.lightGreen,
    opacity: 0.5,
  },
  safe: {
    flex: 1,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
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
    color: colors.primary,
    fontFamily: fonts.semibold,
    fontSize: 16,
  },
  content: {
    paddingHorizontal: spacing.screen,
    paddingBottom: spacing.xxl,
  },
  badge: {
    alignSelf: 'flex-start',
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginBottom: spacing.md,
  },
  badgeLive: {
    backgroundColor: colors.paleSage,
  },
  badgePast: {
    backgroundColor: colors.lightGreen,
  },
  badgeText: {
    fontFamily: fonts.semibold,
    fontSize: 12,
  },
  badgeLiveText: {
    color: colors.primary,
  },
  badgePastText: {
    color: colors.secondary,
  },
  title: {
    color: colors.text,
    fontFamily: fonts.serif,
    fontSize: 30,
    marginBottom: spacing.xs,
  },
  season: {
    color: colors.secondary,
    fontFamily: fonts.medium,
    fontSize: 14,
    marginBottom: spacing.md,
  },
  body: {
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
