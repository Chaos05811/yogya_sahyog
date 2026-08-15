import React, { useRef, useState, useContext } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  TextInputProps,
} from 'react-native';
import { FontSize, Radius, getFontFamily } from '../constants/theme';
import { useColors, useThemedStyles } from '../../theme/ThemeProvider';
import type { ThemeColors } from '../../theme/colors';
import { AuthFocusContext } from './AuthScreenLayout';

type Props = TextInputProps & {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  error?: string;
  /** Fixed prefix displayed before the input (e.g. "+91") */
  prefix?: string;
  languageId?: string;
};

/**
 * FormInput — Labelled text input with optional prefix, focus styling,
 * soft focus glow halo, and error state.
 */
export default function FormInput({
  label,
  value,
  onChangeText,
  error,
  prefix,
  style,
  languageId = 'en',
  onFocus,
  onBlur,
  ...rest
}: Props) {
  const Colors = useColors();
  const styles = useThemedStyles(makeStyles);
  const inputRef = useRef<TextInput>(null);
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
          {prefix ? (
            <View style={styles.prefixBox}>
              <Text style={[styles.prefixText, { fontFamily: getFontFamily(languageId, '600') }]}>{prefix}</Text>
              <View style={styles.prefixDivider} />
            </View>
          ) : null}

          <TextInput
            ref={inputRef}
            style={[styles.input, { fontFamily: getFontFamily(languageId, '400') }, prefix ? styles.inputWithPrefix : null, style]}
            value={value}
            onChangeText={onChangeText}
            onFocus={handleFocus}
            onBlur={handleBlur}
            placeholderTextColor={Colors.border}
            {...rest}
          />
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
    overflow: 'hidden',
  },
  inputRowFocused: {
    backgroundColor: Colors.white,
  },
  prefixBox: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 14,
  },
  prefixText: {
    fontSize: FontSize.input,
    fontWeight: '600',
    color: Colors.mainText,
  },
  prefixDivider: {
    width: 1,
    height: 22,
    backgroundColor: Colors.border,
    marginLeft: 10,
  },
  input: {
    flex: 1,
    height: '100%',
    paddingHorizontal: 14,
    fontSize: FontSize.input,
    color: Colors.mainText,
  },
  inputWithPrefix: {
    paddingLeft: 10,
  },
  errorText: {
    marginTop: 5,
    fontSize: 12,
    color: Colors.error,
    lineHeight: 16,
  },
});
