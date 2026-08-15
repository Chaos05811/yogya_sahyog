import React, { useState, useContext } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  TextInputProps,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { FontSize, Radius, getFontFamily } from '../constants/theme';
import { useColors, useThemedStyles } from '../../theme/ThemeProvider';
import type { ThemeColors } from '../../theme/colors';
import { AuthFocusContext } from './AuthScreenLayout';

type Props = {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  error?: string;
  placeholder?: string;
  languageId?: string;
  onFocus?: TextInputProps['onFocus'];
  onBlur?: TextInputProps['onBlur'];
};

/**
 * PasswordInput — Secure text field with show/hide toggle, focus styling,
 * and soft focus glow halo.
 */
export default function PasswordInput({
  label,
  value,
  onChangeText,
  error,
  placeholder,
  languageId = 'en',
  onFocus,
  onBlur,
}: Props) {
  const Colors = useColors();
  const styles = useThemedStyles(makeStyles);
  const [secure, setSecure] = useState(true);
  const [focused, setFocused] = useState(false);
  const authFocus = useContext(AuthFocusContext);

  const handleFocus: TextInputProps['onFocus'] = (e) => {
    setFocused(true);
    authFocus?.setFormFocused(true);
    if (onFocus) onFocus(e);
  };

  const handleBlur: TextInputProps['onBlur'] = (e) => {
    setFocused(false);
    authFocus?.setFormFocused(false);
    if (onBlur) onBlur(e);
  };

  const borderColor = error
    ? Colors.error
    : focused
    ? Colors.primary
    : Colors.border;

  return (
    <View style={styles.wrapper}>
      <Text style={[styles.label, { fontFamily: getFontFamily(languageId, '600') }]}>{label}</Text>

      <View style={styles.inputContainer}>
        {/* Soft pale-green outer focus glow halo */}
        {focused && !error && (
          <View style={styles.focusGlowLayer} pointerEvents="none" />
        )}

        <View
          style={[
            styles.inputRow,
            { borderColor },
            focused && styles.inputRowFocused,
          ]}
        >
          <TextInput
            style={[styles.input, { fontFamily: getFontFamily(languageId, '400') }]}
            value={value}
            onChangeText={onChangeText}
            secureTextEntry={secure}
            onFocus={handleFocus}
            onBlur={handleBlur}
            placeholder={placeholder ?? '••••••••'}
            placeholderTextColor={Colors.border}
            autoCapitalize="none"
            autoCorrect={false}
          />
          <TouchableOpacity
            style={styles.eyeButton}
            onPress={() => setSecure((s) => !s)}
            accessibilityLabel={secure ? 'Show password' : 'Hide password'}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Ionicons
              name={secure ? 'eye-off-outline' : 'eye-outline'}
              size={20}
              color={Colors.mutedText}
            />
          </TouchableOpacity>
        </View>
      </View>

      {error ? <Text style={[styles.errorText, { fontFamily: getFontFamily(languageId, '400') }]}>{error}</Text> : null}
    </View>
  );
}

const makeStyles = (Colors: ThemeColors) =>
  StyleSheet.create({
  wrapper: {
    marginBottom: 14,
  },
  label: {
    fontSize: FontSize.inputLabel,
    fontWeight: '600',
    color: Colors.mainText,
    marginBottom: 6,
    letterSpacing: 0.1,
  },
  inputContainer: {
    position: 'relative',
  },
  focusGlowLayer: {
    position: 'absolute',
    top: -4,
    bottom: -4,
    left: -4,
    right: -4,
    borderRadius: Radius.input + 4,
    backgroundColor: Colors.glowSelected,
    opacity: 0.22,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 54,
    backgroundColor: Colors.inputBg,
    borderWidth: 1.5,
    borderRadius: Radius.input,
    paddingLeft: 14,
    overflow: 'hidden',
  },
  inputRowFocused: {
    backgroundColor: Colors.white,
  },
  input: {
    flex: 1,
    height: '100%',
    fontSize: FontSize.input,
    color: Colors.mainText,
  },
  eyeButton: {
    paddingHorizontal: 14,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorText: {
    marginTop: 5,
    fontSize: 12,
    color: Colors.error,
    lineHeight: 16,
  },
});
