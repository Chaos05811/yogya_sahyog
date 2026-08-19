import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { ORGANIC_ALTERNATIVES } from '../../data/mockFertilizerRecommendations';
import type { ThemeColors } from '../../theme/colors';
import { useColors, useThemedStyles } from '../../theme/ThemeProvider';
import { fonts } from '../../theme/typography';

export function OrganicAlternativeList() {
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);
  const [openId, setOpenId] = useState<string | null>(null);

  return (
    <View>
      {ORGANIC_ALTERNATIVES.map((item, index) => {
        const open = openId === item.id;
        return (
          <Pressable
            key={item.id}
            accessibilityRole="button"
            accessibilityState={{ expanded: open }}
            onPress={() => setOpenId(open ? null : item.id)}
            style={[styles.row, index === ORGANIC_ALTERNATIVES.length - 1 && styles.rowLast]}
          >
            <View style={styles.top}>
              <View style={styles.iconBox}>
                <Ionicons name={item.icon} size={18} color={colors.primary} />
              </View>
              <View style={styles.heading}>
                <Text style={styles.name}>{item.name}</Text>
                <Text style={styles.benefit}>{item.benefit}</Text>
              </View>
              <Ionicons
                name={open ? 'chevron-up' : 'chevron-down'}
                size={16}
                color={colors.textMuted}
              />
            </View>
            {open ? (
              <View style={styles.detail}>
                <Text style={styles.detailText}>{item.supports}</Text>
                <Text style={styles.detailText}>Stage: {item.applicationStage}</Text>
                <Text style={styles.caution}>Caution: {item.caution}</Text>
              </View>
            ) : null}
          </Pressable>
        );
      })}
    </View>
  );
}

const makeStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    row: {
      paddingVertical: 12,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: colors.border,
    },
    rowLast: {
      borderBottomWidth: 0,
    },
    top: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      minHeight: 44,
    },
    iconBox: {
      width: 36,
      height: 36,
      borderRadius: 10,
      backgroundColor: colors.paleSage,
      alignItems: 'center',
      justifyContent: 'center',
    },
    heading: {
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
    detail: {
      marginTop: 8,
      marginLeft: 46,
    },
    detailText: {
      fontFamily: fonts.body,
      fontSize: 13,
      lineHeight: 19,
      color: colors.text,
      marginBottom: 4,
    },
    caution: {
      fontFamily: fonts.medium,
      fontSize: 13,
      lineHeight: 19,
      color: colors.textMuted,
    },
  });
