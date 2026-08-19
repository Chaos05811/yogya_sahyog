import { Ionicons } from '@expo/vector-icons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useEffect, useState } from 'react';
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CropPickerModal } from '../components/financial/CropPickerModal';
import { PhotoSourceSheet } from '../components/PhotoCapture';
import { PrimaryButton } from '../components/PrimaryButton';
import { QuickHelpPageHeader } from '../components/quick-help/QuickHelpPageHeader';
import { TAB_BAR_CONTENT_HEIGHT } from '../constants/tabs';
import { GROWTH_STAGE_OPTIONS } from '../data/mockFertilizerRecommendations';
import { getCurrentPlan } from '../services/plan';
import { pickPhoto, type PhotoSource } from '../services/photoPicker';
import { getCurrentUser } from '../services/userStore';
import type { ThemeColors } from '../theme/colors';
import { useColors, useThemedStyles } from '../theme/ThemeProvider';
import { fonts } from '../theme/typography';
import type { HomeStackParamList, LandUnit } from '../types';
import type { CropGrowthStage, SoilTestOption, SoilTestValues } from '../types/fertilizer';
import {
  buildFertilizerRecommendation,
  convertAreaToAcres,
  getCropName,
  inferCropIdFromPlanText,
  parsePositiveDecimal,
} from '../utils/fertilizerRecommendation';

type Props = NativeStackScreenProps<HomeStackParamList, 'FertilizerAdvice'>;

const EMPTY_SOIL: SoilTestValues = {
  nitrogenText: '',
  phosphorusText: '',
  potassiumText: '',
  phText: '',
};

export function FertilizerAdviceScreen({ navigation, route }: Props) {
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);
  const draft = route.params?.draft;

  const [cropId, setCropId] = useState(draft?.cropId ?? '');
  const [areaText, setAreaText] = useState(draft?.areaText ?? '');
  const [unit, setUnit] = useState<LandUnit>(draft?.unit ?? 'acre');
  const [growthStage, setGrowthStage] = useState<CropGrowthStage | ''>(draft?.growthStage ?? '');
  const [soilOption, setSoilOption] = useState<SoilTestOption | ''>(draft?.soilOption ?? '');
  const [soilValues, setSoilValues] = useState<SoilTestValues>(draft?.soilValues ?? EMPTY_SOIL);
  const [reportUri, setReportUri] = useState<string | null>(draft?.reportUri ?? null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [sourceOpen, setSourceOpen] = useState(false);
  const [farmLine, setFarmLine] = useState('Greenfield Farm • Ahmedabad');
  const [soilLine, setSoilLine] = useState<string | null>('Loamy soil');

  useEffect(() => {
    const next = route.params?.draft;
    if (!next) {
      return;
    }
    setCropId(next.cropId);
    setAreaText(next.areaText);
    setUnit(next.unit);
    setGrowthStage(next.growthStage);
    setSoilOption(next.soilOption);
    setSoilValues(next.soilValues);
    setReportUri(next.reportUri);
  }, [route.params?.draft]);

  useEffect(() => {
    let active = true;
    async function loadContext() {
      const [user, plan] = await Promise.all([getCurrentUser(), getCurrentPlan()]);
      if (!active) {
        return;
      }
      const place = user?.placeName?.trim() || 'Ahmedabad';
      setFarmLine(`Greenfield Farm • ${place}`);
      setSoilLine('Loamy soil');
      if (!route.params?.draft) {
        const inferred = plan
          ? inferCropIdFromPlanText(`${plan.title} ${plan.description}`)
          : null;
        if (inferred) {
          setCropId((current) => current || inferred);
        }
      }
    }
    void loadContext();
    return () => {
      active = false;
    };
  }, [route.params?.draft]);

  const areaValue = parsePositiveDecimal(areaText);
  const formValid = Boolean(cropId && areaValue && unit && growthStage && soilOption);

  function updateSoil(field: keyof SoilTestValues, value: string) {
    setSoilValues((current) => ({ ...current, [field]: value }));
  }

  async function captureReport(source: PhotoSource) {
    setSourceOpen(false);
    const result = await pickPhoto(source);
    if (result.ok) {
      setReportUri(result.uri);
      return;
    }
    if (result.reason === 'denied') {
      Alert.alert(
        source === 'camera' ? 'Camera needed' : 'Gallery needed',
        'Allow access so you can attach one soil-test report image.',
      );
    }
  }

  function submit() {
    if (!cropId || !areaValue || !growthStage || !soilOption) {
      return;
    }
    const recommendation = buildFertilizerRecommendation(cropId, growthStage);
    navigation.navigate('FertilizerRecommendation', {
      draft: {
        cropId,
        areaText,
        unit,
        growthStage,
        soilOption,
        soilValues,
        reportUri,
      },
      recommendation,
      areaInput: areaValue,
      areaAcres: convertAreaToAcres(areaValue, unit),
      unit,
    });
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={0}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
          showsVerticalScrollIndicator={false}
        >
          <QuickHelpPageHeader
            title="Fertilizer Advice"
            subtitle="Get crop and soil-based nutrient guidance."
            icon={<Ionicons name="leaf-outline" size={22} color={colors.primary} />}
            onBack={() => navigation.goBack()}
          />

          <View style={styles.form}>
            <Text style={styles.context}>{farmLine}</Text>
            {soilLine ? <Text style={styles.soilContext}>{soilLine}</Text> : null}

            <View style={styles.questionBlock}>
              <Text style={styles.number}>1</Text>
              <View style={styles.questionBody}>
                <Text style={styles.label}>Which crop are you growing?</Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Select crop"
                  onPress={() => setPickerOpen(true)}
                  style={styles.selector}
                >
                  <Text style={[styles.selectorText, !cropId && styles.placeholder]}>
                    {cropId ? getCropName(cropId) : 'Select a crop'}
                  </Text>
                  <Ionicons name="chevron-down" size={18} color={colors.primary} />
                </Pressable>
              </View>
            </View>

            <View style={styles.questionBlock}>
              <Text style={styles.number}>2</Text>
              <View style={styles.questionBody}>
                <Text style={styles.label}>How much land is being cultivated?</Text>
                <View style={styles.areaRow}>
                  <TextInput
                    value={areaText}
                    onChangeText={setAreaText}
                    keyboardType="decimal-pad"
                    placeholder="0.0"
                    placeholderTextColor={colors.textMuted}
                    accessibilityLabel="Enter cultivated area"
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
              </View>
            </View>

            <View style={styles.questionBlock}>
              <Text style={styles.number}>3</Text>
              <View style={styles.questionBody}>
                <Text style={styles.label}>What is the crop’s current stage?</Text>
                <View accessibilityLabel="Select crop growth stage">
                  {GROWTH_STAGE_OPTIONS.map((option) => {
                    const selected = growthStage === option.id;
                    return (
                      <Pressable
                        key={option.id}
                        accessibilityRole="button"
                        accessibilityState={{ selected }}
                        onPress={() => setGrowthStage(option.id)}
                        style={[styles.stageRow, selected && styles.stageRowSelected]}
                      >
                        <Text style={[styles.stageText, selected && styles.stageTextSelected]}>
                          {option.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            </View>

            <View style={styles.questionLast}>
              <Text style={styles.number}>4</Text>
              <View style={styles.questionBody}>
                <Text style={styles.label}>Do you have a soil-test report?</Text>
                <View accessibilityLabel="Choose soil-test option">
                  {(
                    [
                      { id: 'enter', label: 'Yes, enter values' },
                      { id: 'upload', label: 'Upload report' },
                      { id: 'none', label: 'No, continue with basic guidance' },
                    ] as const
                  ).map((option) => {
                    const selected = soilOption === option.id;
                    return (
                      <Pressable
                        key={option.id}
                        accessibilityRole="button"
                        accessibilityState={{ selected }}
                        onPress={() => setSoilOption(option.id)}
                        style={[styles.stageRow, selected && styles.stageRowSelected]}
                      >
                        <Text style={[styles.stageText, selected && styles.stageTextSelected]}>
                          {option.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>

                {soilOption === 'enter' ? (
                  <View style={styles.soilFields}>
                    <Text style={styles.helper}>Optional values from your report</Text>
                    <SoilField
                      label="Nitrogen (kg/ha)"
                      value={soilValues.nitrogenText}
                      onChange={(text) => updateSoil('nitrogenText', text)}
                    />
                    <SoilField
                      label="Phosphorus (kg/ha)"
                      value={soilValues.phosphorusText}
                      onChange={(text) => updateSoil('phosphorusText', text)}
                    />
                    <SoilField
                      label="Potassium (kg/ha)"
                      value={soilValues.potassiumText}
                      onChange={(text) => updateSoil('potassiumText', text)}
                    />
                    <SoilField
                      label="Soil pH"
                      value={soilValues.phText}
                      onChange={(text) => updateSoil('phText', text)}
                    />
                  </View>
                ) : null}

                {soilOption === 'upload' ? (
                  <View style={styles.uploadBlock}>
                    {reportUri ? (
                      <>
                        <Image source={{ uri: reportUri }} style={styles.preview} />
                        <View style={styles.uploadActions}>
                          <Pressable
                            accessibilityRole="button"
                            accessibilityLabel="Upload soil-test report"
                            onPress={() => setSourceOpen(true)}
                            style={styles.linkBtn}
                          >
                            <Text style={styles.linkText}>Replace</Text>
                          </Pressable>
                          <Pressable
                            accessibilityRole="button"
                            onPress={() => setReportUri(null)}
                            style={styles.linkBtn}
                          >
                            <Text style={styles.linkText}>Remove</Text>
                          </Pressable>
                        </View>
                      </>
                    ) : (
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel="Upload soil-test report"
                        onPress={() => setSourceOpen(true)}
                        style={styles.uploadBtn}
                      >
                        <Text style={styles.uploadBtnText}>Choose one image</Text>
                      </Pressable>
                    )}
                    <Text style={styles.helper}>The image is stored only on this device for this flow.</Text>
                  </View>
                ) : null}

                {soilOption === 'none' ? (
                  <Text style={styles.notice}>
                    Without a soil test, the recommendation will use general crop-stage guidance.
                  </Text>
                ) : null}
              </View>
            </View>

            <View style={styles.submitWrap}>
              <PrimaryButton
                label="Get Fertilizer Advice"
                accessibilityLabel="Get fertilizer advice"
                disabled={!formValid}
                onPress={submit}
              />
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <CropPickerModal
        visible={pickerOpen}
        selectedCropId={cropId}
        onClose={() => setPickerOpen(false)}
        onSelect={setCropId}
      />
      <PhotoSourceSheet
        visible={sourceOpen}
        copy={{
          camera: 'Camera',
          gallery: 'Gallery',
          cancel: 'Cancel',
          photoSourceTitle: 'Add a report image',
          photoSourceLede: 'Take a picture or choose one from gallery.',
          retake: 'Retake',
          ok: 'OK',
          back: 'Back',
        }}
        onClose={() => setSourceOpen(false)}
        onPick={(source) => {
          void captureReport(source);
        }}
      />
    </SafeAreaView>
  );
}

function SoilField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (text: string) => void;
}) {
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.soilField}>
      <Text style={styles.soilLabel}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChange}
        keyboardType="decimal-pad"
        placeholder="—"
        placeholderTextColor={colors.textMuted}
        style={styles.areaInput}
      />
    </View>
  );
}

const makeStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    safeArea: {
      flex: 1,
      backgroundColor: colors.ivory,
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
      marginTop: 8,
      paddingHorizontal: 20,
    },
    context: {
      fontFamily: fonts.semibold,
      fontSize: 14,
      color: colors.text,
      textAlign: 'center',
    },
    soilContext: {
      marginTop: 2,
      marginBottom: 20,
      fontFamily: fonts.body,
      fontSize: 13,
      color: colors.textMuted,
      textAlign: 'center',
    },
    questionBlock: {
      flexDirection: 'row',
      gap: 12,
      marginBottom: 24,
    },
    questionLast: {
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
    stageRow: {
      minHeight: 48,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: colors.border,
      paddingHorizontal: 12,
      justifyContent: 'center',
      marginBottom: 8,
      backgroundColor: colors.inputBg,
    },
    stageRowSelected: {
      backgroundColor: colors.paleSage,
      borderColor: colors.primary,
    },
    stageText: {
      fontFamily: fonts.medium,
      fontSize: 15,
      color: colors.text,
    },
    stageTextSelected: {
      color: colors.primary,
      fontFamily: fonts.semibold,
    },
    helper: {
      marginTop: 8,
      fontFamily: fonts.body,
      fontSize: 13,
      color: colors.textMuted,
    },
    notice: {
      marginTop: 10,
      fontFamily: fonts.body,
      fontSize: 13,
      lineHeight: 19,
      color: colors.textMuted,
    },
    soilFields: {
      marginTop: 8,
      gap: 10,
    },
    soilField: {
      gap: 6,
    },
    soilLabel: {
      fontFamily: fonts.medium,
      fontSize: 13,
      color: colors.primary,
    },
    uploadBlock: {
      marginTop: 10,
    },
    preview: {
      width: '100%',
      height: 140,
      borderRadius: 14,
      backgroundColor: colors.paleSage,
    },
    uploadActions: {
      flexDirection: 'row',
      gap: 16,
      marginTop: 8,
    },
    linkBtn: {
      minHeight: 44,
      justifyContent: 'center',
    },
    linkText: {
      fontFamily: fonts.semibold,
      fontSize: 15,
      color: colors.primary,
    },
    uploadBtn: {
      minHeight: 52,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.paleSage,
    },
    uploadBtnText: {
      fontFamily: fonts.semibold,
      fontSize: 15,
      color: colors.primary,
    },
    submitWrap: {
      width: '100%',
      minHeight: 54,
      marginTop: 22,
      marginBottom: 8,
    },
  });
