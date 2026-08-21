import type { ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

type KeyboardAvoidScreenProps = {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  /** Extra offset above the keyboard (headers, status bar). */
  offset?: number;
};

/**
 * Shared keyboard avoidance for form/chat screens.
 * Uses padding on both platforms so focused inputs stay above the keyboard.
 */
export function KeyboardAvoidScreen({
  children,
  style,
  offset,
}: KeyboardAvoidScreenProps) {
  return (
    <KeyboardAvoidingView
      style={[styles.flex, style]}
      behavior="padding"
      keyboardVerticalOffset={
        offset ?? (Platform.OS === 'ios' ? 8 : 0)
      }
    >
      {children}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
});
