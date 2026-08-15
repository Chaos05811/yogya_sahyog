import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors } from '../theme/colors';
import { fonts } from '../theme/typography';
import { spacing } from '../theme/spacing';
import type { RootStackParamList } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'Plans'>;

export function PlansScreen({ navigation }: Props) {
  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.content}>
        <Text style={styles.heading}>All plans</Text>
        <Text style={styles.body}>Your saved crop plans will appear here.</Text>
        <Pressable onPress={() => navigation.goBack()} style={styles.back}>
          <Text style={styles.backText}>Back to home</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    flex: 1,
    paddingHorizontal: spacing.screen,
    paddingTop: spacing.lg,
  },
  heading: {
    color: colors.text,
    fontFamily: fonts.serif,
    fontSize: 30,
    marginBottom: spacing.sm,
  },
  body: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 16,
    lineHeight: 24,
  },
  back: {
    marginTop: spacing.lg,
    minHeight: 44,
    justifyContent: 'center',
  },
  backText: {
    color: colors.primary,
    fontFamily: fonts.semibold,
    fontSize: 16,
  },
});
