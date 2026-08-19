import { Ionicons } from '@expo/vector-icons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { QuickHelpPageHeader } from '../components/quick-help/QuickHelpPageHeader';
import { getSchemesCopy } from '../i18n/schemes';
import { getLanguageId } from '../services/userStore';
import type { ThemeColors } from '../theme/colors';
import { useColors, useThemedStyles } from '../theme/ThemeProvider';
import { fonts } from '../theme/typography';
import { spacing } from '../theme/spacing';
import type { HomeStackParamList } from '../types';

type Props = NativeStackScreenProps<HomeStackParamList, 'Schemes'>;

export function SchemesScreen({ navigation }: Props) {
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);
  const [languageId, setLanguageId] = useState('en');
  const copy = getSchemesCopy(languageId);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      getLanguageId().then((id) => {
        if (active) {
          setLanguageId(id);
        }
      });
      return () => {
        active = false;
      };
    }, []),
  );

  return (
    <View style={styles.screen}>
      <View pointerEvents="none" style={styles.blob} />
      <SafeAreaView style={styles.safe} edges={['top']}>
        <QuickHelpPageHeader
          title="Government Schemes"
          subtitle="Find agricultural support relevant to your farm."
          icon={<Ionicons name="business-outline" size={22} color={colors.primary} />}
          onBack={() => navigation.goBack()}
        />
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          {copy.items.map((item) => (
            <View key={item.id} style={styles.card}>
              <Text style={styles.tag}>{item.tag}</Text>
              <Text style={styles.cardTitle}>{item.title}</Text>
              <Text style={styles.body}>{item.body}</Text>
            </View>
          ))}
          <Text style={styles.notice}>{copy.lede}</Text>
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
    card: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 18,
      padding: spacing.card,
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
      marginBottom: spacing.sm,
    },
    body: {
      color: colors.textMuted,
      fontFamily: fonts.body,
      fontSize: 15,
      lineHeight: 22,
    },
    notice: {
      color: colors.textMuted,
      fontFamily: fonts.body,
      fontSize: 13,
      lineHeight: 19,
      marginTop: spacing.sm,
    },
  });
