import { Ionicons } from '@expo/vector-icons';
import type { ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import type { ThemeColors } from '../../theme/colors';
import { useColors, useThemedStyles } from '../../theme/ThemeProvider';
import { fonts } from '../../theme/typography';

export type QuickHelpPageHeaderProps = {
  title: string;
  subtitle?: string;
  icon?: ReactNode;
  onBack: () => void;
};

export function QuickHelpPageHeader({ title, subtitle, icon, onBack }: QuickHelpPageHeaderProps) {
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);
  const { width } = useWindowDimensions();
  const compact = width < 360;

  return (
    <View style={styles.header}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Go back"
        hitSlop={2}
        onPress={onBack}
        style={styles.backButton}
      >
        <Ionicons name="chevron-back" size={22} color={colors.primary} />
      </Pressable>

      <View style={styles.titleContainer}>
        {icon ? (
          <View style={[styles.iconContainer, compact && styles.iconContainerCompact]}>{icon}</View>
        ) : null}
        <Text style={[styles.title, compact && styles.titleCompact]}>{title}</Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
        <View style={styles.accent} />
      </View>
    </View>
  );
}

const makeStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    header: {
      position: 'relative',
      paddingTop: 10,
      paddingBottom: 24,
      paddingHorizontal: 20,
    },
    backButton: {
      position: 'absolute',
      left: 20,
      top: 4,
      zIndex: 2,
      width: 48,
      height: 48,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
      alignItems: 'center',
      justifyContent: 'center',
      ...Platform.select({
        ios: {
          shadowColor: colors.text,
          shadowOffset: { width: 0, height: 1 },
          shadowOpacity: 0.08,
          shadowRadius: 2,
        },
        android: {
          elevation: 1,
        },
        default: {},
      }),
    },
    titleContainer: {
      width: '100%',
      alignItems: 'center',
      paddingHorizontal: 58,
    },
    iconContainer: {
      width: 44,
      height: 44,
      borderRadius: 13,
      backgroundColor: colors.paleSage,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 9,
    },
    iconContainerCompact: {
      width: 40,
      height: 40,
      borderRadius: 12,
    },
    title: {
      fontFamily: fonts.bold,
      fontSize: 25,
      lineHeight: 31,
      fontWeight: '700',
      color: colors.primary,
      textAlign: 'center',
      letterSpacing: -0.3,
    },
    titleCompact: {
      fontSize: 22,
      lineHeight: 28,
    },
    subtitle: {
      marginTop: 7,
      fontSize: 14,
      lineHeight: 20,
      fontFamily: fonts.body,
      color: colors.textMuted,
      textAlign: 'center',
    },
    accent: {
      marginTop: 12,
      width: 40,
      height: 3,
      borderRadius: 999,
      backgroundColor: colors.primary,
      opacity: 0.85,
    },
  });
