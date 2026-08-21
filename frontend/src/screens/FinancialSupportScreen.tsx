import { Ionicons } from '@expo/vector-icons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CropPickerModal } from '../components/financial/CropPickerModal';
import { AskAIFab } from '../components/AskAIFab';
import { KeyboardAvoidScreen } from '../components/KeyboardAvoidScreen';
import { PrimaryButton } from '../components/PrimaryButton';
import { QuickHelpPageHeader } from '../components/quick-help/QuickHelpPageHeader';
import { TAB_BAR_CONTENT_HEIGHT } from '../constants/tabs';
import { getCropProfile } from '../data/mockCropCosts';
import { fetchFinancialEstimate } from '../services/financial';
import type { ThemeColors } from '../theme/colors';
import { useColors, useThemedStyles } from '../theme/ThemeProvider';
import { fonts } from '../theme/typography';
import type { HomeStackParamList } from '../types';
import type { LandUnit } from '../types/financial';
import {
  formatIndianGrouped,
  parseBudgetDigits,
  parsePositiveDecimal,
} from '../utils/financialEstimate';

type Props = NativeStackScreenProps<HomeStackParamList, 'FinancialSupport'>;

const BUDGET_EXAMPLES = [25000, 50000, 100000];

export function FinancialSupportScreen({ navigation, route }: Props) {
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);
  const draft = route.params?.draft;
  const scrollViewRef = useRef<ScrollView>(null);
  const budgetSectionRef = useRef<View>(null);
  const scrollOffsetRef = useRef(0);

  const [cropId, setCropId] = useState(draft?.cropId ?? '');
  const [areaText, setAreaText] = useState(draft?.areaText ?? '');
  const [unit, setUnit] = useState<LandUnit>(draft?.unit ?? 'acre');
  const [budgetDigits, setBudgetDigits] = useState(draft?.budgetDigits ?? '');
  const [pickerOpen, setPickerOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const next = route.params?.draft;
    if (!next) {
      return;
    }
    setCropId(next.cropId);
    setAreaText(next.areaText);
    setUnit(next.unit);
    setBudgetDigits(next.budgetDigits);
  }, [route.params?.draft]);

  const crop = cropId ? getCropProfile(cropId) : undefined;
  const areaValue = parsePositiveDecimal(areaText);
  const budgetValue = parseBudgetDigits(budgetDigits);
  const formValid = Boolean(crop && areaValue && budgetValue) && !submitting;

  const budgetDisplay = useMemo(
    () => (budgetDigits ? formatIndianGrouped(Number(budgetDigits)) : ''),
    [budgetDigits],
  );

  function onBudgetChange(text: string) {
    setBudgetDigits(text.replace(/\D/g, '').slice(0, 9));
    setError(null);
  }

  function onScroll(event: NativeSyntheticEvent<NativeScrollEvent>) {
    scrollOffsetRef.current = event.nativeEvent.contentOffset.y;
  }

  /** Scroll budget field into view without measureLayout/findNodeHandle (New Arch safe). */
  function scrollBudgetSectionIntoView() {
    requestAnimationFrame(() => {
      const scroll = scrollViewRef.current;
      const section = budgetSectionRef.current;
      if (!scroll || !section) {
        return;
      }

      section.measureInWindow((_sx: number, sectionY: number) => {
        // ScrollView host view supports measureInWindow at runtime.
        (scroll as unknown as View).measureInWindow((_vx: number, scrollY: number) => {
          const delta = sectionY - scrollY - 120;
          const nextY = Math.max(0, scrollOffsetRef.current + delta);
          scroll.scrollTo({ y: nextY, animated: true });
        });
      });
    });
  }

  async function submit() {
    if (!crop || !areaValue || !budgetValue || submitting) {
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const estimate = await fetchFinancialEstimate({
        cropId: crop.cropId,
        cropName: crop.cropName,
        area: areaValue,
        unit,
        budget: budgetValue,
      });
      navigation.navigate('FinancialEstimate', {
        estimate,
        draft: { cropId: crop.cropId, areaText, unit, budgetDigits },
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not estimate cultivation cost.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <KeyboardAvoidScreen style={styles.keyboardView}>
        <ScrollView
          ref={scrollViewRef}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
          showsVerticalScrollIndicator={false}
          onScroll={onScroll}
          scrollEventThrottle={16}
        >
          <QuickHelpPageHeader
            title="Financial Support"
            subtitle="Estimate your cultivation cost and understand your budget."
            icon={<Ionicons name="wallet-outline" size={22} color={colors.primary} />}
            onBack={() => navigation.goBack()}
          />

          <View style={styles.form}>
            <Text style={styles.step}>Step 1 of 2</Text>
            <Text style={styles.intro}>
              Answer three questions to understand whether your available budget is suitable for
              your crop plan.
            </Text>

            <View style={styles.questionBlock}>
              <Text style={styles.number}>1</Text>
              <View style={styles.questionBody}>
                <Text style={styles.label}>Which crop do you want to grow?</Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Select crop"
                  onPress={() => {
                    setPickerOpen(true);
                    setError(null);
                  }}
                  style={styles.selector}
                >
                  <Text style={[styles.selectorText, !crop && styles.placeholder]}>
                    {crop?.cropName ?? 'Select a crop'}
                  </Text>
                  <Ionicons name="chevron-down" size={18} color={colors.primary} />
                </Pressable>
              </View>
            </View>

            <View style={styles.questionBlock}>
              <Text style={styles.number}>2</Text>
              <View style={styles.questionBody}>
                <Text style={styles.label}>How much land will you use?</Text>
                <View style={styles.areaRow}>
                  <TextInput
                    value={areaText}
                    onChangeText={(text) => {
                      setAreaText(text);
                      setError(null);
                    }}
                    keyboardType="decimal-pad"
                    placeholder="0.0"
                    placeholderTextColor={colors.textMuted}
                    accessibilityLabel="Enter land area"
                    style={styles.areaInput}
                  />
                  <View accessibilityLabel="Select land unit" style={styles.unitToggle}>
                    {(['acre', 'hectare'] as const).map((option) => {
                      const selected = unit === option;
                      return (
                        <Pressable
                          key={option}
                          accessibilityRole="button"
                          accessibilityLabel={option === 'acre' ? 'Acre' : 'Hectare'}
                          accessibilityState={{ selected }}
                          onPress={() => setUnit(option)}
                          style={[styles.unitChip, selected && styles.unitChipSelected]}
                        >
                          <Text style={[styles.unitText, selected && styles.unitTextSelected]}>
                            {option === 'acre' ? 'Acre' : 'Hectare'}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
                <Text style={styles.helper}>
                  Unit: {unit === 'acre' ? 'Acre' : 'Hectare'}. Decimals such as 1.5 are allowed.
                </Text>
              </View>
            </View>

            <View ref={budgetSectionRef} collapsable={false} style={styles.questionThree}>
              <Text style={styles.number}>3</Text>
              <View style={styles.questionBody}>
                <Text style={styles.label}>What is your available budget?</Text>
                <View style={styles.budgetField}>
                  <Text style={styles.rupee}>₹</Text>
                  <TextInput
                    value={budgetDisplay}
                    onChangeText={onBudgetChange}
                    keyboardType="number-pad"
                    placeholder="50,000"
                    placeholderTextColor={colors.textMuted}
                    accessibilityLabel="Enter available budget"
                    style={styles.budgetInput}
                    onFocus={scrollBudgetSectionIntoView}
                  />
                </View>
                <View style={styles.budgetSuggestions}>
                  {BUDGET_EXAMPLES.map((amount) => (
                    <Pressable
                      key={amount}
                      accessibilityRole="button"
                      accessibilityLabel={`₹${formatIndianGrouped(amount)}`}
                      onPress={() => setBudgetDigits(String(amount))}
                      style={styles.exampleChip}
                    >
                      <Text style={styles.exampleText}>₹{formatIndianGrouped(amount)}</Text>
                    </Pressable>
                  ))}
                </View>
              </View>
            </View>

            <View style={styles.estimateButton}>
              <PrimaryButton
                label={submitting ? 'Estimating…' : 'Estimate cultivation cost'}
                accessibilityLabel="Estimate cultivation cost"
                disabled={!formValid}
                onPress={() => {
                  void submit();
                }}
              />
            </View>
            {error ? <Text style={styles.errorText}>{error}</Text> : null}
          </View>
        </ScrollView>
      </KeyboardAvoidScreen>

      <CropPickerModal
        visible={pickerOpen}
        selectedCropId={cropId}
        onClose={() => setPickerOpen(false)}
        onSelect={setCropId}
      />
      <AskAIFab />
    </SafeAreaView>
  );
}

const makeStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    safeArea: {
      flex: 1,
      backgroundColor: colors.background,
    },
    keyboardView: {
      flex: 1,
    },
    scrollContent: {
      paddingTop: 8,
      paddingBottom: 32 + TAB_BAR_CONTENT_HEIGHT,
      flexGrow: 1,
      justifyContent: 'flex-start',
    },
    form: {
      marginTop: 20,
      paddingHorizontal: 20,
    },
    step: {
      fontFamily: fonts.medium,
      fontSize: 13,
      color: colors.textMuted,
      marginBottom: 4,
    },
    intro: {
      fontFamily: fonts.body,
      fontSize: 15,
      lineHeight: 22,
      color: colors.text,
      marginBottom: 24,
    },
    questionBlock: {
      flexDirection: 'row',
      gap: 12,
      marginBottom: 24,
    },
    questionThree: {
      flexDirection: 'row',
      gap: 12,
    },
    number: {
      width: 28,
      fontFamily: fonts.bold,
      fontSize: 18,
      color: colors.primary,
      paddingTop: 2,
    },
    questionBody: {
      flex: 1,
    },
    label: {
      fontFamily: fonts.semibold,
      fontSize: 16,
      color: colors.primary,
      marginBottom: 10,
    },
    selector: {
      minHeight: 52,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 16,
      paddingHorizontal: 14,
      backgroundColor: colors.inputBg,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    selectorText: {
      fontFamily: fonts.medium,
      fontSize: 16,
      color: colors.text,
    },
    placeholder: {
      color: colors.textMuted,
    },
    areaRow: {
      flexDirection: 'row',
      gap: 8,
    },
    areaInput: {
      flex: 1,
      minHeight: 52,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 16,
      paddingHorizontal: 14,
      fontFamily: fonts.medium,
      fontSize: 16,
      color: colors.text,
      backgroundColor: colors.inputBg,
    },
    unitToggle: {
      flexDirection: 'row',
      backgroundColor: colors.chipBg,
      borderRadius: 16,
      padding: 4,
    },
    unitChip: {
      minHeight: 44,
      minWidth: 72,
      paddingHorizontal: 10,
      borderRadius: 12,
      alignItems: 'center',
      justifyContent: 'center',
    },
    unitChipSelected: {
      backgroundColor: colors.paleSage,
    },
    unitText: {
      fontFamily: fonts.medium,
      fontSize: 13,
      color: colors.textMuted,
    },
    unitTextSelected: {
      color: colors.primary,
      fontFamily: fonts.semibold,
    },
    helper: {
      marginTop: 8,
      fontFamily: fonts.body,
      fontSize: 13,
      color: colors.textMuted,
    },
    budgetField: {
      minHeight: 52,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 16,
      paddingHorizontal: 14,
      backgroundColor: colors.inputBg,
      flexDirection: 'row',
      alignItems: 'center',
    },
    rupee: {
      fontFamily: fonts.semibold,
      fontSize: 18,
      color: colors.primary,
      marginRight: 8,
    },
    budgetInput: {
      flex: 1,
      fontFamily: fonts.medium,
      fontSize: 16,
      color: colors.text,
      minHeight: 52,
    },
    budgetSuggestions: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 10,
      marginTop: 12,
    },
    exampleChip: {
      minHeight: 36,
      paddingHorizontal: 12,
      borderRadius: 12,
      backgroundColor: colors.paleSage,
      justifyContent: 'center',
    },
    exampleText: {
      fontFamily: fonts.medium,
      fontSize: 13,
      color: colors.primary,
    },
    estimateButton: {
      width: '100%',
      minHeight: 54,
      marginTop: 22,
      marginBottom: 8,
    },
    errorText: {
      marginTop: 4,
      marginBottom: 8,
      fontFamily: fonts.body,
      fontSize: 14,
      lineHeight: 20,
      color: colors.error,
    },
  });
