import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useCallback, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';

import { WeatherCard } from '../components/WeatherCard';
import { PLACEHOLDER_USER_NAME } from '../constants/app';
import { saveCurrentPlan, getCurrentPlan } from '../services/plan';
import { coordFromLandSelection, getSavedLandSelection } from '../services/savedLocation';
import { getCurrentUser } from '../services/userStore';
import { fetchWeather } from '../services/weather';
import { colors } from '../theme/colors';
import { spacing } from '../theme/spacing';
import { fonts } from '../theme/typography';
import type { FarmPlan, RootStackParamList, WeatherSnapshot } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'Home'>;

export function HomeScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const [userName, setUserName] = useState(PLACEHOLDER_USER_NAME);
  const [menuOpen, setMenuOpen] = useState(false);
  const [plan, setPlan] = useState<FarmPlan | null>(null);
  const [weather, setWeather] = useState<WeatherSnapshot | null>(null);
  const initial = userName.trim().charAt(0).toUpperCase() || 'Y';

  useFocusEffect(
    useCallback(() => {
      let active = true;

      async function loadHome() {
        const savedLand = await getSavedLandSelection();
        const coord = coordFromLandSelection(savedLand);
        const [nextWeather, nextPlan, user] = await Promise.all([
          fetchWeather(coord),
          getCurrentPlan(),
          getCurrentUser(),
        ]);
        if (active) {
          setWeather(nextWeather);
          setPlan(nextPlan);
          if (user?.name) {
            setUserName(user.name);
          }
        }
      }

      loadHome();
      return () => {
        active = false;
      };
    }, []),
  );

  async function handleCreatePlan() {
    const starter: FarmPlan = {
      id: `plan-${Date.now()}`,
      title: 'My first crop plan',
      description: 'A season guide for sowing, watering, and harvest on your fields.',
    };
    await saveCurrentPlan(starter);
    setPlan(starter);
  }

  return (
    <View style={styles.screen}>
      <View pointerEvents="none" style={styles.blobOne} />
      <View pointerEvents="none" style={styles.blobTwo} />

      <SafeAreaView style={styles.safe}>
        <ScrollView
          contentContainerStyle={[
            styles.content,
            { paddingBottom: Math.max(insets.bottom, 16) + 108 },
          ]}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.header}>
            <View style={styles.avatar}>
              <Text style={styles.avatarLetter}>{initial}</Text>
            </View>

            <View style={styles.welcomeBlock}>
              <Text style={styles.welcomeCursive}>Welcome,</Text>
              <Text style={styles.userName} numberOfLines={1}>
                {userName}
              </Text>
            </View>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Options"
              onPress={() => setMenuOpen(true)}
              style={styles.menuBox}
            >
              <View style={styles.menuLine} />
              <View style={styles.menuLine} />
              <View style={styles.menuLine} />
            </Pressable>
          </View>

          {weather ? <WeatherCard weather={weather} /> : <View style={styles.weatherPlaceholder} />}

          {plan ? (
            <View style={styles.planCard}>
              <Text style={styles.sectionKicker}>Current plan</Text>
              <Text style={styles.planTitle}>{plan.title}</Text>
              <Text style={styles.planBody}>{plan.description}</Text>
              <Pressable
                accessibilityRole="button"
                onPress={() => navigation.navigate('Plans')}
                style={styles.viewAll}
              >
                <Text style={styles.viewAllText}>View all</Text>
              </Pressable>
            </View>
          ) : (
            <Pressable
              accessibilityRole="button"
              onPress={handleCreatePlan}
              style={({ pressed }) => [styles.createCard, pressed && styles.createCardPressed]}
            >
              <Text style={styles.createTitle}>Create your plan</Text>
              <Text style={styles.createHint}>Build a crop plan for your fields.</Text>
            </Pressable>
          )}
        </ScrollView>
      </SafeAreaView>

      <Modal visible={menuOpen} transparent animationType="fade" onRequestClose={() => setMenuOpen(false)}>
        <Pressable style={styles.menuBackdrop} onPress={() => setMenuOpen(false)}>
          <Pressable style={styles.menuSheet} onPress={() => {}}>
            <Text style={styles.menuTitle}>Options</Text>
            <Text style={styles.menuItem}>Profile — coming soon</Text>
            <Text style={styles.menuItem}>Settings — coming soon</Text>
            <Text style={styles.menuItem}>Language — coming soon</Text>
            <Pressable onPress={() => setMenuOpen(false)} style={styles.menuClose}>
              <Text style={styles.menuCloseText}>Close</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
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
    opacity: 0.55,
  },
  blobTwo: {
    position: 'absolute',
    bottom: 80,
    left: -60,
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: colors.paleSage,
    opacity: 0.7,
  },
  safe: {
    flex: 1,
  },
  content: {
    paddingHorizontal: spacing.screen,
    paddingTop: spacing.sm,
    gap: spacing.lg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 52,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarLetter: {
    color: colors.surface,
    fontFamily: fonts.bold,
    fontSize: 18,
  },
  welcomeBlock: {
    flex: 1,
    marginHorizontal: spacing.compact,
    alignItems: 'center',
  },
  welcomeCursive: {
    fontFamily: fonts.cursive,
    fontSize: 26,
    color: colors.primary,
    lineHeight: 32,
  },
  userName: {
    fontFamily: fonts.serif,
    fontSize: 22,
    color: colors.text,
    marginTop: -4,
  },
  menuBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  menuLine: {
    width: 16,
    height: 2,
    borderRadius: 1,
    backgroundColor: colors.primary,
  },
  weatherPlaceholder: {
    height: 150,
    borderRadius: 16,
    backgroundColor: colors.paleSage,
  },
  planCard: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 20,
    padding: spacing.card,
  },
  sectionKicker: {
    color: colors.secondary,
    fontFamily: fonts.semibold,
    fontSize: 13,
    marginBottom: spacing.xs,
  },
  planTitle: {
    color: colors.text,
    fontFamily: fonts.bold,
    fontSize: 20,
    marginBottom: spacing.sm,
  },
  planBody: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 15,
    lineHeight: 22,
    marginBottom: spacing.md,
  },
  viewAll: {
    alignSelf: 'flex-start',
    backgroundColor: colors.paleSage,
    borderRadius: 12,
    minHeight: 44,
    paddingHorizontal: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  viewAllText: {
    color: colors.primary,
    fontFamily: fonts.semibold,
    fontSize: 15,
  },
  createCard: {
    backgroundColor: colors.primary,
    borderRadius: 20,
    minHeight: 120,
    padding: spacing.card,
    justifyContent: 'center',
  },
  createCardPressed: {
    backgroundColor: colors.primaryDark,
  },
  createTitle: {
    color: colors.surface,
    fontFamily: fonts.bold,
    fontSize: 22,
    marginBottom: spacing.sm,
  },
  createHint: {
    color: colors.lightGreen,
    fontFamily: fonts.body,
    fontSize: 15,
  },
  menuBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(16, 35, 24, 0.35)',
    justifyContent: 'flex-start',
    alignItems: 'flex-end',
    paddingTop: 72,
    paddingRight: spacing.screen,
  },
  menuSheet: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.card,
    width: 220,
  },
  menuTitle: {
    color: colors.text,
    fontFamily: fonts.semibold,
    fontSize: 16,
    marginBottom: spacing.md,
  },
  menuItem: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 15,
    paddingVertical: spacing.compact,
  },
  menuClose: {
    marginTop: spacing.sm,
    minHeight: 44,
    justifyContent: 'center',
  },
  menuCloseText: {
    color: colors.primary,
    fontFamily: fonts.semibold,
    fontSize: 15,
  },
});
