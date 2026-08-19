import { Ionicons } from '@expo/vector-icons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useEffect, useRef, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PhotoSourceSheet } from '../components/PhotoCapture';
import { BotanicalFieldLens } from '../components/pest/BotanicalFieldLens';
import { ContextQuestion } from '../components/pest/ContextQuestion';
import { PrimaryButton } from '../components/PrimaryButton';
import { QuickHelpPageHeader } from '../components/quick-help/QuickHelpPageHeader';
import { TAB_BAR_CONTENT_HEIGHT } from '../constants/tabs';
import {
  DURATION_OPTIONS,
  PEST_CROP_OPTIONS,
  SPREAD_OPTIONS,
} from '../data/mockPestDiagnosis';
import { getCurrentPlan } from '../services/plan';
import { pickPhoto, type PhotoSource } from '../services/photoPicker';
import type { ThemeColors } from '../theme/colors';
import { useColors, useThemedStyles } from '../theme/ThemeProvider';
import { fonts } from '../theme/typography';
import type { HomeStackParamList } from '../types';
import type { NoticeDuration, SpreadLevel } from '../types/pest';
import { inferCropIdFromPlanText } from '../utils/fertilizerRecommendation';
import { buildPestAssessment } from '../utils/pestDiagnosis';

type Props = NativeStackScreenProps<HomeStackParamList, 'PestControl'>;

export function PestDiagnosisScreen({ navigation, route }: Props) {
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);

  const [imageUri, setImageUri] = useState<string | null>(null);
  const [cropId, setCropId] = useState('');
  const [fromPlan, setFromPlan] = useState(false);
  const [spread, setSpread] = useState<SpreadLevel | ''>('');
  const [duration, setDuration] = useState<NoticeDuration | ''>('');
  const [note, setNote] = useState('');
  const [sourceOpen, setSourceOpen] = useState(false);
  const [assessing, setAssessing] = useState(false);
  const assessTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (assessTimer.current) {
        clearTimeout(assessTimer.current);
      }
    };
  }, []);

  useEffect(() => {
    if (route.params?.resetToken) {
      setImageUri(null);
      setSpread('');
      setDuration('');
      setNote('');
      setAssessing(false);
    }
  }, [route.params?.resetToken]);

  useEffect(() => {
    let active = true;
    getCurrentPlan().then((plan) => {
      if (!active || !plan) {
        return;
      }
      const inferred = inferCropIdFromPlanText(`${plan.title} ${plan.description}`);
      if (inferred) {
        setCropId((current) => {
          if (!current) {
            setFromPlan(true);
            return inferred;
          }
          return current;
        });
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const ready = Boolean(imageUri && cropId && spread && duration);

  async function capture(source: PhotoSource) {
    setSourceOpen(false);
    const result = await pickPhoto(source);
    if (result.ok) {
      setImageUri(result.uri);
      return;
    }
    if (result.reason === 'denied') {
      Alert.alert(
        source === 'camera' ? 'Camera needed' : 'Gallery needed',
        'Allow access so you can add one crop photograph.',
      );
    }
  }

  function assess() {
    if (!imageUri || !cropId || !spread || !duration) {
      return;
    }
    // This transition is a frontend demonstration and must later be connected
    // to the image-analysis service.
    setAssessing(true);
    const assessment = buildPestAssessment({ cropId, spread, duration });
    assessTimer.current = setTimeout(() => {
      setAssessing(false);
      navigation.navigate('PestDiagnosisResult', {
        draft: {
          imageUri,
          cropId,
          spread,
          duration,
          note: note.trim(),
          capturedAt: new Date().toISOString(),
        },
        assessment,
      });
    }, 1400);
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={0}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
          showsVerticalScrollIndicator={false}
        >
          <QuickHelpPageHeader
            title="Pest Diagnosis"
            subtitle="Identify possible crop problems from an image."
            icon={<Ionicons name="scan-outline" size={22} color={colors.primary} />}
            onBack={() => navigation.goBack()}
          />

          <View style={styles.body}>
            <BotanicalFieldLens
              imageUri={imageUri}
              assessing={assessing}
              onTakePicture={() => {
                void capture('camera');
              }}
              onUpload={() => {
                void capture('gallery');
              }}
              onReplace={() => setSourceOpen(true)}
              onRemove={() => setImageUri(null)}
            />

            {imageUri ? (
              <>
                <Text style={styles.checkLead}>
                  Before continuing, make sure the affected area is clearly visible.
                </Text>
                <Text style={styles.check}>✓ Subject is clearly visible</Text>
                <Text style={styles.check}>✓ Image is ready for assessment</Text>

                {assessing ? (
                  <Text style={styles.preparing}>Preparing a preliminary assessment…</Text>
                ) : (
                  <>
                    <Text style={styles.contextTitle}>Add a little context</Text>
                    <Text style={styles.contextLede}>
                      This helps distinguish problems that may look similar.
                    </Text>

                    <ContextQuestion
                      label="Which crop is this?"
                      accessibilityLabel="Select crop"
                      options={PEST_CROP_OPTIONS.map((crop) => ({
                        id: crop.id,
                        label: crop.name,
                      }))}
                      selectedId={cropId}
                      onSelect={(id) => {
                        setCropId(id);
                        setFromPlan(false);
                      }}
                      hint={fromPlan ? 'From your active crop plan' : undefined}
                    />

                    <ContextQuestion
                      label="How much of the crop is affected?"
                      accessibilityLabel="Select affected field area"
                      options={SPREAD_OPTIONS}
                      selectedId={spread}
                      onSelect={setSpread}
                    />

                    <ContextQuestion
                      label="When did you first notice it?"
                      accessibilityLabel="Select when the problem was noticed"
                      options={DURATION_OPTIONS}
                      selectedId={duration}
                      onSelect={setDuration}
                    />

                    <Text style={styles.noteLabel}>Anything else you noticed? Optional</Text>
                    <TextInput
                      value={note}
                      onChangeText={setNote}
                      placeholder="For example: the problem spread after rainfall…"
                      placeholderTextColor={colors.textMuted}
                      accessibilityLabel="Add optional observation"
                      multiline
                      textAlignVertical="top"
                      style={styles.note}
                    />

                    <View style={styles.submit}>
                      <PrimaryButton
                        label="Assess crop problem"
                        accessibilityLabel="Assess crop problem"
                        disabled={!ready}
                        onPress={assess}
                      />
                    </View>
                  </>
                )}
              </>
            ) : null}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <PhotoSourceSheet
        visible={sourceOpen}
        copy={{
          camera: 'Camera',
          gallery: 'Gallery',
          cancel: 'Cancel',
          photoSourceTitle: 'Replace crop photo',
          photoSourceLede: 'Take a new picture or pick one from gallery.',
          retake: 'Retake',
          ok: 'OK',
          back: 'Back',
        }}
        onClose={() => setSourceOpen(false)}
        onPick={(source) => {
          void capture(source);
        }}
      />
    </SafeAreaView>
  );
}

const makeStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    safe: {
      flex: 1,
      backgroundColor: colors.ivory,
    },
    flex: {
      flex: 1,
    },
    scroll: {
      paddingBottom: 32 + TAB_BAR_CONTENT_HEIGHT,
      flexGrow: 1,
      justifyContent: 'flex-start',
    },
    body: {
      paddingHorizontal: 20,
    },
    checkLead: {
      marginTop: 8,
      marginBottom: 8,
      fontFamily: fonts.body,
      fontSize: 14,
      lineHeight: 20,
      color: colors.text,
    },
    check: {
      fontFamily: fonts.medium,
      fontSize: 14,
      color: colors.text,
      marginBottom: 4,
    },
    preparing: {
      marginTop: 18,
      fontFamily: fonts.medium,
      fontSize: 15,
      color: colors.primary,
    },
    contextTitle: {
      marginTop: 24,
      fontFamily: fonts.semibold,
      fontSize: 18,
      color: colors.primary,
    },
    contextLede: {
      marginTop: 6,
      marginBottom: 20,
      fontFamily: fonts.body,
      fontSize: 14,
      lineHeight: 20,
      color: colors.textMuted,
    },
    noteLabel: {
      fontFamily: fonts.semibold,
      fontSize: 16,
      color: colors.primary,
      marginBottom: 10,
    },
    note: {
      minHeight: 88,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 16,
      paddingHorizontal: 14,
      paddingVertical: 12,
      fontFamily: fonts.body,
      fontSize: 15,
      color: colors.text,
      backgroundColor: colors.inputBg,
    },
    submit: {
      marginTop: 22,
      marginBottom: 8,
    },
  });

