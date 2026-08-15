import React from 'react';
import { View, Text, Image, StyleSheet } from 'react-native';

import { fonts } from '../../../theme/typography';
import type { ThemeColors } from '../../../theme/colors';
import { useThemedStyles } from '../../../theme/ThemeProvider';

export default function BrandHeader() {
  const styles = useThemedStyles(makeStyles);

  return (
    <View style={styles.container}>
      <View style={styles.logoWrapper}>
        <Image
          source={require('../../../../assets/images/yogya-sahyog-logo.png')}
          style={styles.logo}
          resizeMode="contain"
        />
      </View>

      <View style={styles.divider} />

      <Text style={styles.heading}>Choose your language</Text>
      <Text style={styles.subtext}>
        Select the language you are most comfortable with.
      </Text>
      <Text style={styles.hindiLine}>अपनी पसंदीदा भाषा चुनें</Text>
    </View>
  );
}

const makeStyles = (colors: ThemeColors) =>
  StyleSheet.create({
  container: {
    alignItems: 'center',
    paddingTop: 12,
    paddingBottom: 8,
  },
  logoWrapper: {
    alignItems: 'center',
    marginBottom: 16,
  },
  logo: {
    width: 240,
    height: 86,
  },
  divider: {
    width: 48,
    height: 2,
    backgroundColor: colors.border,
    borderRadius: 1,
    marginBottom: 20,
  },
  heading: {
    fontFamily: fonts.cursive,
    fontSize: 40,
    color: colors.primary,
    textAlign: 'center',
    marginBottom: 8,
  },
  subtext: {
    fontSize: 15,
    color: colors.textMuted,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 6,
    paddingHorizontal: 8,
  },
  hindiLine: {
    fontSize: 14,
    color: colors.primary,
    fontWeight: '500',
    textAlign: 'center',
    marginBottom: 4,
  },
});
