import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors } from '../theme/colors';
import { fonts } from '../theme/typography';
import { spacing } from '../theme/spacing';
import type { RootStackParamList } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'AskAI'>;

export function AskAIScreen({ navigation }: Props) {
  const [message, setMessage] = useState('');

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.content}>
        <Pressable onPress={() => navigation.goBack()} style={styles.back}>
          <Text style={styles.backText}>Back</Text>
        </Pressable>
        <Text style={styles.heading}>Ask AI</Text>
        <Text style={styles.body}>
          Ask anything about crops, weather, or your plan. The assistant will be connected later.
        </Text>
        <TextInput
          value={message}
          onChangeText={setMessage}
          placeholder="Ask about your farm..."
          placeholderTextColor={colors.textMuted}
          style={styles.input}
          multiline
        />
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
    paddingTop: spacing.md,
  },
  back: {
    minHeight: 44,
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  backText: {
    color: colors.primary,
    fontFamily: fonts.semibold,
    fontSize: 16,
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
    marginBottom: spacing.lg,
  },
  input: {
    minHeight: 120,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    padding: spacing.md,
    color: colors.text,
    fontFamily: fonts.body,
    fontSize: 16,
    textAlignVertical: 'top',
  },
});
