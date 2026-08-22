import { Ionicons } from '@expo/vector-icons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useEffect, useRef, useState } from 'react';
import { Alert, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PhotoSourceSheet } from '../components/PhotoCapture';
import { AskAIFab } from '../components/AskAIFab';
import { KeyboardAvoidScreen } from '../components/KeyboardAvoidScreen';
import { BotanicalFieldLens } from '../components/pest/BotanicalFieldLens';
import { PrimaryButton } from '../components/PrimaryButton';
import { QuickHelpPageHeader } from '../components/quick-help/QuickHelpPageHeader';
import { TAB_BAR_CONTENT_HEIGHT } from '../constants/tabs';
import { useLanguageId } from '../hooks/useLiveCopy';
import { getQuickHelpCopy } from '../i18n/quickHelp';
import { diagnosePestFromImage } from '../services/pest';
import { pickPhoto, type PhotoSource } from '../services/photoPicker';
import type { ThemeColors } from '../theme/colors';
import { useColors, useThemedStyles } from '../theme/ThemeProvider';
import { fonts } from '../theme/typography';
import type { HomeStackParamList } from '../types';

type Props = NativeStackScreenProps<HomeStackParamList, 'PestControl'>;

export function PestDiagnosisScreen({ navigation, route }: Props) {
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);
  const languageId = useLanguageId() ?? 'en';
  const ui = getQuickHelpCopy(languageId).pest;

  const [imageUri, setImageUri] = useState<string | null>(null);
  const [sourceOpen, setSourceOpen] = useState(false);
  const [assessing, setAssessing] = useState(false);
  const assessingLock = useRef(false);

  useEffect(() => {
    if (route.params?.resetToken) {
      setImageUri(null);
      setAssessing(false);
      assessingLock.current = false;
    }
  }, [route.params?.resetToken]);

  async function capture(source: PhotoSource) {
    setSourceOpen(false);
    const result = await pickPhoto(source);
    if (result.ok) {
      setImageUri(result.uri);
      return;
    }
    if (result.reason === 'denied') {
      Alert.alert(source === 'camera' ? ui.cameraNeeded : ui.galleryNeeded, ui.allowAccess);
    }
  }

  async function scanPlant() {
    if (!imageUri || assessingLock.current) {
      return;
    }
    assessingLock.current = true;
    setAssessing(true);
    try {
      const result = await diagnosePestFromImage(imageUri);
      if (result.irrelevant) {
        Alert.alert(
          result.report?.possibleCategory || 'Irrelevant content',
          result.answer || ui.diagnoseFailed,
        );
        return;
      }
      navigation.navigate('PestDiagnosisResult', {
        draft: {
          imageUri,
          capturedAt: new Date().toISOString(),
        },
        assessment: result.report,
        source: 'cnn',
      });
    } catch (error) {
      Alert.alert(ui.scanFailed, error instanceof Error ? error.message : ui.diagnoseFailed);
    } finally {
      setAssessing(false);
      assessingLock.current = false;
    }
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <KeyboardAvoidScreen style={styles.flex}>
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
          showsVerticalScrollIndicator={false}
        >
          <QuickHelpPageHeader
            title={ui.title}
            subtitle={ui.subtitle}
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
              labels={{
                kicker: ui.kicker,
                headline: ui.headline,
                support: ui.support,
                preparing: ui.lensPreparing,
                photoReady: ui.photoReady,
                replace: ui.replace,
                remove: ui.remove,
                takePicture: ui.takePicture,
                uploadPhoto: ui.uploadPhoto,
                caption: ui.caption,
              }}
            />

            {imageUri ? (
              <>
                <Text style={styles.checkLead}>{ui.checkLead}</Text>
                <Text style={styles.check}>{ui.checkVisible}</Text>
                <Text style={styles.check}>{ui.checkReady}</Text>

                {assessing ? (
                  <Text style={styles.preparing}>{ui.preparing}</Text>
                ) : (
                  <View style={styles.submit}>
                    <PrimaryButton
                      label={ui.scan}
                      accessibilityLabel={ui.scan}
                      onPress={() => {
                        void scanPlant();
                      }}
                    />
                  </View>
                )}
              </>
            ) : null}
          </View>
        </ScrollView>
      </KeyboardAvoidScreen>

      <PhotoSourceSheet
        visible={sourceOpen}
        copy={{
          camera: ui.camera,
          gallery: ui.gallery,
          cancel: ui.cancel,
          photoSourceTitle: ui.photoSourceTitle,
          photoSourceLede: ui.photoSourceLede,
          retake: ui.retake,
          ok: ui.ok,
          back: ui.back,
        }}
        onClose={() => setSourceOpen(false)}
        onPick={(source) => {
          void capture(source);
        }}
      />
      <AskAIFab />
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
    submit: {
      marginTop: 22,
      marginBottom: 8,
    },
  });
