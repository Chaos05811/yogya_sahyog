import { Ionicons } from '@expo/vector-icons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useEffect, useState } from 'react';
import {
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { KeyboardAvoidScreen } from '../components/KeyboardAvoidScreen';
import { getProfileHubCopy } from '../i18n/profileHub';
import { submitFeedback } from '../services/feedback';
import { getLanguageId } from '../services/userStore';
import type { ThemeColors } from '../theme/colors';
import { useColors, useThemedStyles } from '../theme/ThemeProvider';
import { fonts } from '../theme/typography';
import { spacing } from '../theme/spacing';
import type { ProfileStackParamList } from '../types';

type Props = NativeStackScreenProps<ProfileStackParamList, 'Feedback'>;

export function FeedbackScreen({ navigation }: Props) {
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);
  const [languageId, setLanguageId] = useState('en');
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const hub = getProfileHubCopy(languageId);

  useEffect(() => {
    getLanguageId().then(setLanguageId);
  }, []);

  async function sendFeedback() {
    const trimmed = text.trim();
    if (!trimmed) {
      Alert.alert(hub.feedbackRequired);
      return;
    }
    setSending(true);
    try {
      await submitFeedback({ text: trimmed, languageId });
      Alert.alert(hub.feedbackSent);
      setText('');
      navigation.goBack();
    } catch {
      Alert.alert(hub.feedbackFailed);
    } finally {
      setSending(false);
    }
  }

  return (
    <View style={styles.screen}>
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.topBar}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={hub.back}
            onPress={() => navigation.goBack()}
            style={styles.iconBtn}
          >
            <Ionicons name="chevron-back" size={22} color={colors.primary} />
          </Pressable>
          <Text style={styles.topTitle}>{hub.feedbackTitle}</Text>
          <View style={styles.sideSpacer} />
        </View>

        <KeyboardAvoidScreen style={styles.flex}>
          <ScrollView
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
            showsVerticalScrollIndicator={false}
          >
            <Text style={styles.lede}>{hub.feedbackLede}</Text>
            <TextInput
              value={text}
              onChangeText={setText}
              style={styles.input}
              placeholder={hub.feedbackPlaceholder}
              placeholderTextColor={colors.textMuted}
              multiline
              textAlignVertical="top"
            />
            <Pressable
              onPress={sendFeedback}
              disabled={sending}
              style={[styles.sendBtn, sending && styles.sendBtnDisabled]}
            >
              <Text style={styles.sendText}>{hub.feedbackSend}</Text>
            </Pressable>
          </ScrollView>
        </KeyboardAvoidScreen>
      </SafeAreaView>
    </View>
  );
}

const makeStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.background },
    safe: { flex: 1 },
    flex: { flex: 1 },
    topBar: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: spacing.screen,
      paddingTop: spacing.md,
      paddingBottom: spacing.sm,
    },
    iconBtn: {
      width: 44,
      height: 44,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
      alignItems: 'center',
      justifyContent: 'center',
    },
    sideSpacer: {
      width: 44,
      height: 44,
    },
    topTitle: {
      color: colors.primary,
      fontFamily: fonts.semibold,
      fontSize: 17,
    },
    content: {
      paddingHorizontal: spacing.screen,
      paddingTop: spacing.md,
      paddingBottom: spacing.xxl,
    },
    lede: {
      color: colors.textMuted,
      fontFamily: fonts.body,
      fontSize: 15,
      lineHeight: 22,
      marginBottom: spacing.md,
    },
    input: {
      minHeight: 180,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 16,
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.md,
      color: colors.text,
      fontFamily: fonts.body,
      fontSize: 16,
      lineHeight: 24,
    },
    sendBtn: {
      marginTop: spacing.lg,
      minHeight: 54,
      borderRadius: 14,
      backgroundColor: colors.primary,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: 24,
      paddingVertical: 16,
    },
    sendBtnDisabled: { opacity: 0.7 },
    sendText: {
      color: colors.onPrimary,
      fontFamily: fonts.bold,
      fontSize: 16,
    },
  });
