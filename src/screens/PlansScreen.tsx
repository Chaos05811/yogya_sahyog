import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';

import { getAllPlans } from '../services/plan';
import type { ThemeColors } from '../theme/colors';
import { useColors, useThemedStyles } from '../theme/ThemeProvider';
import { fonts } from '../theme/typography';
import { spacing } from '../theme/spacing';
import type { FarmPlan, RootStackParamList } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'Plans'>;

function PlanRow({
  plan,
  onPress,
}: {
  plan: FarmPlan;
  onPress: () => void;
}) {
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);
  const ongoing = plan.status === 'ongoing';

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.card, ongoing && styles.cardLive, pressed && styles.cardPressed]}
    >
      <View style={styles.cardTop}>
        <View style={[styles.pill, ongoing ? styles.pillLive : styles.pillPast]}>
          <Text style={[styles.pillText, ongoing ? styles.pillLiveText : styles.pillPastText]}>
            {ongoing ? 'Ongoing now' : 'Earlier'}
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={colors.mutedSage} />
      </View>
      <Text style={styles.cardTitle}>{plan.title}</Text>
      <Text style={styles.cardBody} numberOfLines={3}>
        {plan.description}
      </Text>
    </Pressable>
  );
}

export function PlansScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);
  const [plans, setPlans] = useState<FarmPlan[]>([]);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      getAllPlans().then((next) => {
        if (active) {
          setPlans(next);
        }
      });
      return () => {
        active = false;
      };
    }, []),
  );

  const current = plans.find((plan) => plan.status === 'ongoing') ?? null;
  const others = plans.filter((plan) => plan.id !== current?.id);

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
          <Text style={styles.topTitle}>All plans</Text>
          <View style={styles.backBtn} />
        </View>

        <ScrollView
          contentContainerStyle={[styles.content, { paddingBottom: Math.max(insets.bottom, 16) + 108 }]}
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.heading}>Your crop plans</Text>
          <Text style={styles.lede}>
            The plan you are following now sits on top. Tap any plan for more detail.
          </Text>

          {current ? (
            <>
              <Text style={styles.section}>Current</Text>
              <PlanRow
                plan={current}
                onPress={() => navigation.navigate('PlanDetail', { planId: current.id })}
              />
            </>
          ) : (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyTitle}>No plan yet</Text>
              <Text style={styles.cardBody}>Use the plus button to create a plan with Ask AI.</Text>
            </View>
          )}

          {others.length > 0 ? (
            <>
              <Text style={styles.section}>Other plans</Text>
              {others.map((plan) => (
                <PlanRow
                  key={plan.id}
                  plan={plan}
                  onPress={() => navigation.navigate('PlanDetail', { planId: plan.id })}
                />
              ))}
            </>
          ) : null}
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
    top: -40,
    left: -50,
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: colors.paleSage,
    opacity: 0.8,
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
  },
  heading: {
    color: colors.text,
    fontFamily: fonts.serif,
    fontSize: 30,
    marginBottom: spacing.sm,
  },
  lede: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 15,
    lineHeight: 22,
    marginBottom: spacing.lg,
  },
  section: {
    color: colors.secondary,
    fontFamily: fonts.semibold,
    fontSize: 13,
    marginBottom: spacing.sm,
    marginTop: spacing.sm,
  },
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 18,
    padding: spacing.card,
    marginBottom: spacing.md,
  },
  cardLive: {
    borderColor: colors.primary,
    backgroundColor: colors.selectedCard,
  },
  cardPressed: {
    opacity: 0.88,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  pill: {
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  pillLive: {
    backgroundColor: colors.paleSage,
  },
  pillPast: {
    backgroundColor: colors.lightGreen,
  },
  pillText: {
    fontFamily: fonts.semibold,
    fontSize: 12,
  },
  pillLiveText: {
    color: colors.primary,
  },
  pillPastText: {
    color: colors.secondary,
  },
  cardTitle: {
    color: colors.text,
    fontFamily: fonts.bold,
    fontSize: 18,
    marginBottom: spacing.xs,
  },
  cardBody: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 14,
    lineHeight: 21,
  },
  emptyCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 18,
    padding: spacing.card,
  },
  emptyTitle: {
    color: colors.text,
    fontFamily: fonts.semibold,
    fontSize: 16,
    marginBottom: spacing.xs,
  },
});
