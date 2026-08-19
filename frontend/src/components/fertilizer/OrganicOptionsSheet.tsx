import { Ionicons } from '@expo/vector-icons';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { ORGANIC_ALTERNATIVES } from '../../data/mockFertilizerRecommendations';
import type { ThemeColors } from '../../theme/colors';
import { useColors, useThemedStyles } from '../../theme/ThemeProvider';
import { fonts } from '../../theme/typography';

const SHORT_NAMES: Record<string, string> = {
  fym: 'Farmyard manure',
  vermi: 'Vermicompost',
  neem: 'Neem cake',
  bio: 'Biofertilizer',
};

type OrganicOptionsSheetProps = {
  visible: boolean;
  onClose: () => void;
};

export function OrganicOptionsSheet({ visible, onClose }: OrganicOptionsSheetProps) {
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.sheet} onPress={() => undefined}>
          <View style={styles.top}>
            <Text style={styles.title}>Organic options</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close"
              onPress={onClose}
              style={styles.close}
            >
              <Ionicons name="close" size={20} color={colors.primary} />
            </Pressable>
          </View>
          {ORGANIC_ALTERNATIVES.map((item, index) => (
            <View
              key={item.id}
              style={[styles.row, index === ORGANIC_ALTERNATIVES.length - 1 && styles.rowLast]}
            >
              <View style={styles.iconBox}>
                <Ionicons name={item.icon} size={18} color={colors.primary} />
              </View>
              <View style={styles.copy}>
                <Text style={styles.name}>{SHORT_NAMES[item.id] ?? item.name}</Text>
                <Text style={styles.benefit}>{item.benefit}</Text>
              </View>
            </View>
          ))}
          <Text style={styles.note}>
            These alternatives may not completely replace every nutrient requirement. Confirm the
            suitable quantity locally.
          </Text>
        </Pressable>
      </Pressable>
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
    sheet: {
      backgroundColor: colors.surface,
      borderTopLeftRadius: 20,
      borderTopRightRadius: 20,
      paddingHorizontal: 20,
      paddingTop: 16,
      paddingBottom: 28,
    },
    top: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 12,
    },
    title: {
      flex: 1,
      fontFamily: fonts.bold,
      fontSize: 20,
      color: colors.primary,
    },
    close: {
      width: 44,
      height: 44,
      alignItems: 'center',
      justifyContent: 'center',
    },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      paddingVertical: 12,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: colors.border,
    },
    rowLast: {
      borderBottomWidth: 0,
    },
    iconBox: {
      width: 36,
      height: 36,
      borderRadius: 10,
      backgroundColor: colors.paleSage,
      alignItems: 'center',
      justifyContent: 'center',
    },
    copy: {
      flex: 1,
    },
    name: {
      fontFamily: fonts.semibold,
      fontSize: 15,
      color: colors.text,
    },
    benefit: {
      marginTop: 2,
      fontFamily: fonts.body,
      fontSize: 13,
      lineHeight: 18,
      color: colors.textMuted,
    },
    note: {
      marginTop: 12,
      fontFamily: fonts.body,
      fontSize: 13,
      lineHeight: 19,
      color: colors.textMuted,
    },
  });
