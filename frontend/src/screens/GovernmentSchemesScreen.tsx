import { useCallback, useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useFocusEffect } from '@react-navigation/native';
import { Linking, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { QuickHelpPageHeader } from '../components/quick-help/QuickHelpPageHeader';
import { TAB_BAR_CONTENT_HEIGHT } from '../constants/tabs';
import { fetchSchemes, type SchemeRecord } from '../services/schemes';
import type { ThemeColors } from '../theme/colors';
import { spacing } from '../theme/spacing';
import { useColors, useThemedStyles } from '../theme/ThemeProvider';
import { fonts } from '../theme/typography';
import type { HomeStackParamList } from '../types';
import { formatIndianCurrency } from '../utils/financialEstimate';

type Props = NativeStackScreenProps<HomeStackParamList, 'GovernmentSchemes'>;

export function GovernmentSchemesScreen({ navigation, route }: Props) {
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);
  const params = route.params;
  const [stateName, setStateName] = useState('');
  const [schemes, setSchemes] = useState<SchemeRecord[]>([]);
  const [status, setStatus] = useState('Loading schemes…');

  useFocusEffect(
    useCallback(() => {
      let active = true;
      setStatus('Loading schemes…');
      fetchSchemes()
        .then((result) => {
          if (!active) {
            return;
          }
          setStateName(result.state);
          setSchemes(result.schemes);
          setStatus(
            result.schemes.length
              ? ''
              : 'No matching schemes were retrieved for this state.',
          );
        })
        .catch((error) => {
          if (!active) {
            return;
          }
          setSchemes([]);
          setStatus(error instanceof Error ? error.message : 'Could not load schemes.');
        });
      return () => {
        active = false;
      };
    }, []),
  );

  return (
    <View style={styles.screen}>
      <SafeAreaView style={styles.safe} edges={['top']}>
        <QuickHelpPageHeader
          title="Government Schemes"
          subtitle="Find agricultural support relevant to your farm."
          icon={<Ionicons name="ribbon-outline" size={22} color={colors.primary} />}
          onBack={() => navigation.goBack()}
        />
        <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
          <Text style={styles.lede}>
            Matching schemes will appear here. Eligibility is not confirmed from this estimate.
          </Text>
          {params?.source === 'financial-support' ? (
            <Text style={styles.context}>
              Saved for later filters
              {params.cropName ? `: ${params.cropName}` : ''}
              {params.estimatedCost != null
                ? ` • estimated ${formatIndianCurrency(params.estimatedCost)}`
                : ''}
              {params.budget != null ? ` • budget ${formatIndianCurrency(params.budget)}` : ''}
              {params.placeName ? ` • ${params.placeName}` : ''}.
            </Text>
          ) : null}
          {stateName ? (
            <Text style={styles.context}>State: {stateName}</Text>
          ) : null}
          {status ? <Text style={styles.context}>{status}</Text> : null}
          {schemes.map((item) => (
            <View key={item.id} style={styles.card}>
              <Text style={styles.tag}>{item.type === 'scheme' ? 'Scheme' : 'Knowledge'}</Text>
              <Text style={styles.cardTitle}>{item.name}</Text>
              <Text style={styles.cardBody}>{item.text}</Text>
              {item.url ? (
                <Text
                  style={styles.link}
                  onPress={() => {
                    void Linking.openURL(item.url);
                  }}
                >
                  {item.url}
                </Text>
              ) : null}
            </View>
          ))}
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

const makeStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: colors.ivory,
    },
    safe: {
      flex: 1,
    },
    body: {
      paddingHorizontal: spacing.screen,
      paddingBottom: TAB_BAR_CONTENT_HEIGHT + spacing.lg,
    },
    lede: {
      fontFamily: fonts.body,
      fontSize: 16,
      lineHeight: 24,
      color: colors.text,
    },
    context: {
      marginTop: spacing.md,
      fontFamily: fonts.body,
      fontSize: 14,
      lineHeight: 21,
      color: colors.textMuted,
    },
    card: {
      marginTop: spacing.md,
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
    cardBody: {
      color: colors.textMuted,
      fontFamily: fonts.body,
      fontSize: 15,
      lineHeight: 22,
    },
    link: {
      marginTop: spacing.sm,
      color: colors.primary,
      fontFamily: fonts.body,
      fontSize: 13,
      lineHeight: 19,
    },
  });
