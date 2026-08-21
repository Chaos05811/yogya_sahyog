import { Ionicons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { KeyboardAvoidScreen } from '../KeyboardAvoidScreen';
import { MOCK_CROP_COSTS } from '../../data/mockCropCosts';
import type { ThemeColors } from '../../theme/colors';
import { useColors, useThemedStyles } from '../../theme/ThemeProvider';
import { fonts } from '../../theme/typography';
import { spacing } from '../../theme/spacing';

const CROP_ICONS: Record<string, keyof typeof Ionicons.glyphMap> = {
  barley: 'nutrition-outline',
  cotton: 'flower-outline',
  'ground-nuts': 'ellipse-outline',
  maize: 'sunny-outline',
  millets: 'leaf-outline',
  'oil-seeds': 'sparkles-outline',
  pulses: 'nutrition-outline',
  sugarcane: 'rose-outline',
  tobacco: 'flame-outline',
  wheat: 'leaf-outline',
};

type CropPickerModalProps = {
  visible: boolean;
  selectedCropId: string;
  onClose: () => void;
  onSelect: (cropId: string) => void;
};

export function CropPickerModal({
  visible,
  selectedCropId,
  onClose,
  onSelect,
}: CropPickerModalProps) {
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);
  const [query, setQuery] = useState('');

  const crops = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) {
      return MOCK_CROP_COSTS;
    }
    return MOCK_CROP_COSTS.filter((crop) => crop.cropName.toLowerCase().includes(needle));
  }, [query]);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidScreen style={styles.backdrop}>
        <Pressable style={styles.flexFill} onPress={onClose}>
          <Pressable style={styles.sheet} onPress={() => {}}>
            <Text style={styles.title}>Select crop</Text>
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Search crop"
              placeholderTextColor={colors.textMuted}
              accessibilityLabel="Search crop"
              style={styles.search}
            />
            <ScrollView
              style={styles.list}
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
            >
              {crops.map((crop) => {
                const selected = crop.cropId === selectedCropId;
                return (
                  <Pressable
                    key={crop.cropId}
                    accessibilityRole="button"
                    accessibilityLabel={crop.cropName}
                    accessibilityState={{ selected }}
                    onPress={() => {
                      onSelect(crop.cropId);
                      setQuery('');
                      onClose();
                    }}
                    style={[styles.row, selected && styles.rowSelected]}
                  >
                    <View style={[styles.iconBox, selected && styles.iconBoxSelected]}>
                      <Ionicons
                        name={CROP_ICONS[crop.cropId] ?? 'leaf-outline'}
                        size={20}
                        color={selected ? colors.primary : colors.text}
                      />
                    </View>
                    <Text style={styles.cropName}>{crop.cropName}</Text>
                    {selected ? (
                      <Ionicons name="checkmark" size={18} color={colors.primary} />
                    ) : null}
                  </Pressable>
                );
              })}
            </ScrollView>
            <Pressable accessibilityRole="button" onPress={onClose} style={styles.closeBtn}>
              <Text style={styles.closeText}>Close</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </KeyboardAvoidScreen>
    </Modal>
  );
}

const makeStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    backdrop: {
      flex: 1,
      backgroundColor: colors.overlay,
      justifyContent: 'flex-end',
    },
    flexFill: {
      flex: 1,
      justifyContent: 'flex-end',
    },
    sheet: {
      backgroundColor: colors.surface,
      borderTopLeftRadius: 20,
      borderTopRightRadius: 20,
      paddingHorizontal: spacing.screen,
      paddingTop: spacing.lg,
      paddingBottom: spacing.xl,
      maxHeight: '72%',
    },
    title: {
      fontFamily: fonts.semibold,
      fontSize: 18,
      color: colors.primary,
      marginBottom: spacing.md,
    },
    search: {
      minHeight: 48,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 14,
      paddingHorizontal: spacing.md,
      fontFamily: fonts.body,
      fontSize: 16,
      color: colors.text,
      backgroundColor: colors.inputBg,
      marginBottom: spacing.md,
    },
    list: {
      maxHeight: 340,
    },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      minHeight: 52,
      paddingVertical: 8,
      paddingHorizontal: 8,
      borderRadius: 14,
      gap: 12,
    },
    rowSelected: {
      backgroundColor: colors.paleSage,
    },
    iconBox: {
      width: 40,
      height: 40,
      borderRadius: 12,
      backgroundColor: colors.chipBg,
      alignItems: 'center',
      justifyContent: 'center',
    },
    iconBoxSelected: {
      backgroundColor: colors.lightGreen,
    },
    cropName: {
      flex: 1,
      fontFamily: fonts.semibold,
      fontSize: 16,
      color: colors.text,
    },
    closeBtn: {
      minHeight: 48,
      alignItems: 'center',
      justifyContent: 'center',
      marginTop: spacing.sm,
    },
    closeText: {
      fontFamily: fonts.semibold,
      fontSize: 16,
      color: colors.primary,
    },
  });
