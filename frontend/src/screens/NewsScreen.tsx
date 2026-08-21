import { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';

import { AskAIFab } from '../components/AskAIFab';
import { getNewsCopy } from '../i18n/news';
import { getLanguageId } from '../services/userStore';
import type { ThemeColors } from '../theme/colors';
import { useThemedStyles } from '../theme/ThemeProvider';
import { fonts } from '../theme/typography';
import { spacing } from '../theme/spacing';

export function NewsScreen() {
  const styles = useThemedStyles(makeStyles);
  const [languageId, setLanguageId] = useState('en');
  const copy = getNewsCopy(languageId);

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
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <Text style={styles.title}>{copy.title}</Text>
          <Text style={styles.lede}>{copy.lede}</Text>
          {copy.items.map((item) => (
            <View key={item.id} style={styles.card}>
              <Text style={styles.tag}>{item.tag}</Text>
              <Text style={styles.cardTitle}>{item.title}</Text>
              <Text style={styles.body}>{item.body}</Text>
            </View>
          ))}
        </ScrollView>
      </SafeAreaView>
      <AskAIFab />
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
      paddingTop: spacing.sm,
      paddingBottom: spacing.xl,
      gap: spacing.md,
    },
    title: {
      color: colors.text,
      fontFamily: fonts.serif,
      fontSize: 32,
    },
    lede: {
      color: colors.textMuted,
      fontFamily: fonts.body,
      fontSize: 15,
      lineHeight: 22,
      marginTop: -8,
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
  });
