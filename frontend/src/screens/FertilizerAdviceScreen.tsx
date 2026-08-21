import { Ionicons } from '@expo/vector-icons';
import type { CompositeScreenProps } from '@react-navigation/native';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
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

import { CropPickerModal } from '../components/financial/CropPickerModal';
import { AskAIFab } from '../components/AskAIFab';
import { KeyboardAvoidScreen } from '../components/KeyboardAvoidScreen';
import { PrimaryButton } from '../components/PrimaryButton';
import { QuickHelpPageHeader } from '../components/quick-help/QuickHelpPageHeader';
import { TAB_BAR_CONTENT_HEIGHT } from '../constants/tabs';
import {
  farmPlaceLabel,
  getFarmerProfile,
} from '../services/farmerProfile';
import { fetchFertilizerRecommendation } from '../services/fertilizer';
import {
  clearFertilizerSessionLocation,
  fertilizerSessionAcres,
  fertilizerSessionCenter,
  fertilizerSessionLabel,
  getFertilizerSessionLocation,
} from '../services/fertilizerSessionLocation';
import { getCurrentPlan } from '../services/plan';
import { getCurrentUser } from '../services/userStore';
import type { ThemeColors } from '../theme/colors';
import { useColors, useThemedStyles } from '../theme/ThemeProvider';
import { fonts } from '../theme/typography';
import type { HomeStackParamList, RootStackParamList } from '../types';
import type { FertilizerAreaSource } from '../types/fertilizer';
import {
  getCropName,
  inferCropIdFromPlanText,
  parsePositiveInteger,
} from '../utils/fertilizerRecommendation';

type Props = CompositeScreenProps<
  NativeStackScreenProps<HomeStackParamList, 'FertilizerAdvice'>,
  NativeStackScreenProps<RootStackParamList>
>;

type SessionCoord = { latitude: number; longitude: number };

export function FertilizerAdviceScreen({ navigation, route }: Props) {
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);
  const draft = route.params?.draft;

  const [cropId, setCropId] = useState(draft?.cropId ?? '');
  const [plantsText, setPlantsText] = useState(draft?.plantsText ?? '');
  const [areaSource, setAreaSource] = useState<FertilizerAreaSource | ''>(draft?.areaSource ?? '');
  const [areaLabel, setAreaLabel] = useState(draft?.areaLabel ?? '');
  const [sessionCoordinate, setSessionCoordinate] = useState<SessionCoord | null>(
    draft?.sessionCoordinate ?? null,
  );
  const [sessionAcres, setSessionAcres] = useState<number | null>(draft?.sessionAcres ?? null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [farmLine, setFarmLine] = useState('Your farm');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refreshSavedPlace = useCallback(async () => {
    const [user, profile] = await Promise.all([getCurrentUser(), getFarmerProfile()]);
    const place =
      farmPlaceLabel(profile) ||
      user?.placeName?.trim() ||
      [user?.city, user?.district, user?.state].filter(Boolean).join(', ') ||
      '';
    setFarmLine(place ? `Farm • ${place}` : 'Your farm');
    return place;
  }, []);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      async function load() {
        const [plan, place] = await Promise.all([getCurrentPlan(), refreshSavedPlace()]);
        if (!active) {
          return;
        }
        if (!route.params?.draft) {
          const inferred = plan
            ? inferCropIdFromPlanText(`${plan.title} ${plan.description}`)
            : null;
          if (inferred) {
            setCropId((current) => current || inferred);
          }
        }

        // One-time map selection — never written to profile.
        const session = getFertilizerSessionLocation();
        if (session) {
          const center = fertilizerSessionCenter(session);
          const acres = fertilizerSessionAcres(session);
          setAreaSource('map');
          setAreaLabel(fertilizerSessionLabel(session));
          setSessionCoordinate(center);
          setSessionAcres(acres);
          clearFertilizerSessionLocation();
        }
      }
      void load();
      return () => {
        active = false;
      };
    }, [refreshSavedPlace, route.params?.draft]),
  );

  const plantCount = parsePositiveInteger(plantsText);
  const formValid =
    Boolean(cropId && plantCount && areaSource && areaLabel) &&
    (areaSource !== 'map' || Boolean(sessionCoordinate)) &&
    !submitting;

  async function selectSavedLocation() {
    const place = await refreshSavedPlace();
    if (!place) {
      Alert.alert(
        'No farm location yet',
        'Save your farm first, or choose Draw on map to mark your field for this advice only.',
      );
      return;
    }
    setAreaSource('saved');
    setAreaLabel(place);
    setSessionCoordinate(null);
    setSessionAcres(null);
    setError(null);
  }

  function openMapDrawing() {
    setError(null);
    navigation.navigate('Location', { from: 'fertilizer' });
  }

  async function submit() {
    if (!cropId || !plantCount || !areaSource || !areaLabel) {
      return;
    }
    if (areaSource === 'map' && !sessionCoordinate) {
      Alert.alert('Map location needed', 'Draw your field on the map, then tap OK.');
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const result = await fetchFertilizerRecommendation({
        cropId,
        cropName: getCropName(cropId),
        plantCount,
        locationSource: areaSource === 'map' ? 'session' : 'saved',
        latitude: areaSource === 'map' ? sessionCoordinate?.latitude : undefined,
        longitude: areaSource === 'map' ? sessionCoordinate?.longitude : undefined,
        acres: areaSource === 'map' ? sessionAcres ?? undefined : undefined,
      });

      const label = result.placeLabel
        ? areaSource === 'map'
          ? `${result.placeLabel} (this advice only)`
          : result.placeLabel
        : areaLabel;

      navigation.navigate('FertilizerRecommendation', {
        draft: {
          cropId,
          plantsText,
          areaSource,
          areaLabel: label,
          sessionCoordinate: areaSource === 'map' ? sessionCoordinate : null,
          sessionAcres: areaSource === 'map' ? sessionAcres : null,
        },
        recommendation: result.recommendation,
        plantCount,
      });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Could not get fertilizer advice. Try again.';
      setError(message);
      Alert.alert('Fertilizer advice', message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <KeyboardAvoidScreen style={styles.keyboardView}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
          showsVerticalScrollIndicator={false}
        >
          <QuickHelpPageHeader
            title="Fertilizer Advice"
            subtitle="Get crop and area-based nutrient guidance."
            icon={<Ionicons name="leaf-outline" size={22} color={colors.primary} />}
            onBack={() => navigation.goBack()}
          />

          <View style={styles.form}>
            <Text style={styles.context}>{farmLine}</Text>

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
                <Text style={styles.label}>How many plants are you growing?</Text>
                <TextInput
                  value={plantsText}
                  onChangeText={(text) => setPlantsText(text.replace(/[^\d]/g, ''))}
                  keyboardType="number-pad"
                  placeholder="e.g. 500"
                  placeholderTextColor={colors.textMuted}
                  accessibilityLabel="Enter number of plants"
                  style={styles.plantsInput}
                />
                <Text style={styles.helper}>Enter the total number of plants in the field.</Text>
              </View>
            </View>

            <View style={styles.questionLast}>
              <Text style={styles.number}>3</Text>
              <View style={styles.questionBody}>
                <Text style={styles.label}>Which area are you looking for?</Text>
                <View accessibilityLabel="Choose farm area">
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ selected: areaSource === 'saved' }}
                    onPress={() => {
                      void selectSavedLocation();
                    }}
                    style={[styles.optionRow, areaSource === 'saved' && styles.optionRowSelected]}
                  >
                    <Ionicons
                      name="locate-outline"
                      size={20}
                      color={areaSource === 'saved' ? colors.primary : colors.text}
                    />
                    <View style={styles.optionCopy}>
                      <Text
                        style={[
                          styles.optionTitle,
                          areaSource === 'saved' && styles.optionTitleSelected,
                        ]}
                      >
                        Use my current location
                      </Text>
                      <Text style={styles.optionSub}>
                        Use the farm location already saved on your profile
                      </Text>
                    </View>
                  </Pressable>

                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ selected: areaSource === 'map' }}
                    onPress={openMapDrawing}
                    style={[styles.optionRow, areaSource === 'map' && styles.optionRowSelected]}
                  >
                    <Ionicons
                      name="map-outline"
                      size={20}
                      color={areaSource === 'map' ? colors.primary : colors.text}
                    />
                    <View style={styles.optionCopy}>
                      <Text
                        style={[
                          styles.optionTitle,
                          areaSource === 'map' && styles.optionTitleSelected,
                        ]}
                      >
                        Draw on map
                      </Text>
                      <Text style={styles.optionSub}>
                        One-time field for this advice — does not change your saved farm
                      </Text>
                    </View>
                  </Pressable>
                </View>

                {areaLabel ? (
                  <Text style={styles.selectedArea}>Selected area: {areaLabel}</Text>
                ) : (
                  <Text style={styles.helper}>Choose how you want to set the farm area.</Text>
                )}
              </View>
            </View>

            {error ? <Text style={styles.errorText}>{error}</Text> : null}

            <View style={styles.submitWrap}>
              <PrimaryButton
                label={submitting ? 'Getting advice…' : 'Get Fertilizer Advice'}
                accessibilityLabel="Get fertilizer advice"
                disabled={!formValid}
                onPress={() => {
                  void submit();
                }}
              />
              {submitting ? (
                <View style={styles.loadingRow}>
                  <ActivityIndicator color={colors.primary} />
                  <Text style={styles.loadingText}>Running fertilizer model…</Text>
                </View>
              ) : null}
            </View>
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
      marginBottom: 20,
      fontFamily: fonts.semibold,
      fontSize: 14,
      color: colors.text,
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
    plantsInput: {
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
    optionRow: {
      minHeight: 64,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: colors.border,
      paddingHorizontal: 12,
      paddingVertical: 10,
      marginBottom: 8,
      backgroundColor: colors.inputBg,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
    },
    optionRowSelected: {
      backgroundColor: colors.paleSage,
      borderColor: colors.primary,
    },
    optionCopy: {
      flex: 1,
      gap: 2,
    },
    optionTitle: {
      fontFamily: fonts.medium,
      fontSize: 15,
      color: colors.text,
    },
    optionTitleSelected: {
      color: colors.primary,
      fontFamily: fonts.semibold,
    },
    optionSub: {
      fontFamily: fonts.body,
      fontSize: 12,
      lineHeight: 17,
      color: colors.textMuted,
    },
    helper: {
      marginTop: 8,
      fontFamily: fonts.body,
      fontSize: 13,
      color: colors.textMuted,
    },
    selectedArea: {
      marginTop: 10,
      fontFamily: fonts.medium,
      fontSize: 13,
      lineHeight: 19,
      color: colors.primary,
    },
    errorText: {
      marginTop: 16,
      fontFamily: fonts.body,
      fontSize: 13,
      lineHeight: 18,
      color: '#8B3A2A',
    },
    submitWrap: {
      width: '100%',
      minHeight: 54,
      marginTop: 22,
      marginBottom: 8,
    },
    loadingRow: {
      marginTop: 12,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
    },
    loadingText: {
      fontFamily: fonts.body,
      fontSize: 13,
      color: colors.textMuted,
    },
  });
