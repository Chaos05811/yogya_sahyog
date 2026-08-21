import { useEffect, useRef } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';

import type { ThemeColors } from '../../theme/colors';
import { useColors, useThemedStyles } from '../../theme/ThemeProvider';
import { fonts } from '../../theme/typography';

type BotanicalFieldLensProps = {
  imageUri: string | null;
  assessing?: boolean;
  onTakePicture: () => void;
  onUpload: () => void;
  onReplace?: () => void;
  onRemove?: () => void;
  labels?: {
    kicker?: string;
    headline?: string;
    support?: string;
    preparing?: string;
    photoReady?: string;
    replace?: string;
    remove?: string;
    takePicture?: string;
    uploadPhoto?: string;
    caption?: string;
  };
};

export function BotanicalFieldLens({
  imageUri,
  assessing = false,
  onTakePicture,
  onUpload,
  onReplace,
  onRemove,
  labels,
}: BotanicalFieldLensProps) {
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);
  const scan = useRef(new Animated.Value(0)).current;
  const loopRef = useRef<Animated.CompositeAnimation | null>(null);
  const L = {
    kicker: labels?.kicker ?? 'FIELD LENS',
    headline: labels?.headline ?? 'Photograph the affected crop',
    support: labels?.support ?? 'Keep the affected area clear and in focus.',
    preparing: labels?.preparing ?? 'Preparing…',
    photoReady: labels?.photoReady ?? 'Photo ready',
    replace: labels?.replace ?? 'Replace',
    remove: labels?.remove ?? 'Remove',
    takePicture: labels?.takePicture ?? 'Take a picture',
    uploadPhoto: labels?.uploadPhoto ?? 'Upload photo',
    caption: labels?.caption ?? 'Photos stay on your device during this demonstration.',
  };

  useEffect(() => {
    let cancelled = false;

    AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (cancelled) {
        return;
      }
      loopRef.current?.stop();
      scan.setValue(0);
      if (reduce) {
        return;
      }
      if (imageUri && !assessing) {
        return;
      }
      const animation = assessing
        ? Animated.timing(scan, {
            toValue: 1,
            duration: 1200,
            easing: Easing.inOut(Easing.quad),
            useNativeDriver: true,
          })
        : Animated.loop(
            Animated.sequence([
              Animated.timing(scan, {
                toValue: 1,
                duration: 3000,
                easing: Easing.inOut(Easing.quad),
                useNativeDriver: true,
              }),
              Animated.timing(scan, {
                toValue: 0,
                duration: 0,
                useNativeDriver: true,
              }),
            ]),
          );
      loopRef.current = animation;
      loopRef.current.start();
    });

    return () => {
      cancelled = true;
      loopRef.current?.stop();
    };
  }, [assessing, imageUri, scan]);

  const translateY = scan.interpolate({
    inputRange: [0, 1],
    outputRange: [8, 168],
  });

  const showScan = !imageUri || assessing;

  return (
    <View style={styles.wrap}>
      <View style={styles.canvas}>
        {imageUri ? (
          <Image source={{ uri: imageUri }} style={styles.photo} resizeMode="cover" />
        ) : (
          <View style={styles.empty}>
            <View pointerEvents="none" style={styles.veins}>
              <Svg width="100%" height="100%" viewBox="0 0 280 210">
                <Path
                  d="M40 180 C 90 40, 140 40, 240 30"
                  stroke={colors.mutedSage}
                  strokeWidth="1.2"
                  fill="none"
                />
                <Path
                  d="M90 160 L 130 90 M 130 150 L 170 80 M 170 155 L 210 85"
                  stroke={colors.mutedSage}
                  strokeWidth="1"
                  fill="none"
                />
              </Svg>
            </View>
            <Text style={styles.kicker}>{L.kicker}</Text>
            <Text style={styles.headline}>{L.headline}</Text>
            <Text style={styles.support}>{L.support}</Text>
          </View>
        )}

        {showScan ? (
          <Animated.View pointerEvents="none" style={[styles.scan, { transform: [{ translateY }] }]} />
        ) : null}

        <View pointerEvents="none" style={[styles.corner, styles.tl]} />
        <View pointerEvents="none" style={[styles.corner, styles.tr]} />
        <View pointerEvents="none" style={[styles.corner, styles.bl]} />
        <View pointerEvents="none" style={[styles.corner, styles.br]} />

        {imageUri ? (
          <View style={styles.readyBadge}>
            <Text style={styles.readyText}>{assessing ? L.preparing : L.photoReady}</Text>
          </View>
        ) : null}
      </View>

      {imageUri ? (
        <View style={styles.photoActions}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Replace crop photograph"
            onPress={onReplace}
            style={styles.linkBtn}
          >
            <Text style={styles.linkText}>{L.replace}</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Remove crop photograph"
            onPress={onRemove}
            style={styles.linkBtn}
          >
            <Text style={styles.linkText}>{L.remove}</Text>
          </Pressable>
        </View>
      ) : (
        <View style={styles.captureActions}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Take crop photograph"
            onPress={onTakePicture}
            style={styles.primary}
          >
            <Text style={styles.primaryText}>{L.takePicture}</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Upload crop photograph"
            onPress={onUpload}
            style={styles.secondary}
          >
            <Text style={styles.secondaryText}>{L.uploadPhoto}</Text>
          </Pressable>
        </View>
      )}

      <Text style={styles.caption}>{L.caption}</Text>
    </View>
  );
}

const makeStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    wrap: {
      marginBottom: 8,
    },
    canvas: {
      aspectRatio: 4 / 3,
      borderRadius: 18,
      overflow: 'hidden',
      backgroundColor: colors.paleSage,
      borderWidth: 1,
      borderColor: colors.border,
    },
    photo: {
      width: '100%',
      height: '100%',
    },
    empty: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: 24,
    },
    veins: {
      ...StyleSheet.absoluteFillObject,
      opacity: 0.28,
    },
    kicker: {
      fontFamily: fonts.semibold,
      fontSize: 11,
      letterSpacing: 1.4,
      color: colors.primary,
      marginBottom: 8,
    },
    headline: {
      fontFamily: fonts.bold,
      fontSize: 20,
      lineHeight: 26,
      color: colors.primary,
      textAlign: 'center',
    },
    support: {
      marginTop: 8,
      fontFamily: fonts.body,
      fontSize: 14,
      lineHeight: 20,
      color: colors.textMuted,
      textAlign: 'center',
    },
    scan: {
      position: 'absolute',
      left: 16,
      right: 16,
      height: 2,
      backgroundColor: colors.mutedSage,
      opacity: 0.35,
    },
    corner: {
      position: 'absolute',
      width: 18,
      height: 18,
      borderColor: colors.primary,
    },
    tl: {
      top: 10,
      left: 10,
      borderTopWidth: 2,
      borderLeftWidth: 2,
      borderTopLeftRadius: 4,
    },
    tr: {
      top: 10,
      right: 10,
      borderTopWidth: 2,
      borderRightWidth: 2,
      borderTopRightRadius: 4,
    },
    bl: {
      bottom: 10,
      left: 10,
      borderBottomWidth: 2,
      borderLeftWidth: 2,
      borderBottomLeftRadius: 4,
    },
    br: {
      bottom: 10,
      right: 10,
      borderBottomWidth: 2,
      borderRightWidth: 2,
      borderBottomRightRadius: 4,
    },
    readyBadge: {
      position: 'absolute',
      top: 14,
      alignSelf: 'center',
      left: 0,
      right: 0,
      alignItems: 'center',
    },
    readyText: {
      fontFamily: fonts.semibold,
      fontSize: 12,
      color: colors.onPrimary,
      backgroundColor: colors.primary,
      overflow: 'hidden',
      borderRadius: 999,
      paddingHorizontal: 10,
      paddingVertical: 4,
    },
    captureActions: {
      flexDirection: 'row',
      gap: 8,
      marginTop: 12,
    },
    primary: {
      flex: 1,
      minHeight: 48,
      borderRadius: 14,
      backgroundColor: colors.primary,
      alignItems: 'center',
      justifyContent: 'center',
    },
    primaryText: {
      fontFamily: fonts.semibold,
      fontSize: 15,
      color: colors.onPrimary,
    },
    secondary: {
      flex: 1,
      minHeight: 48,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: colors.primary,
      backgroundColor: colors.surface,
      alignItems: 'center',
      justifyContent: 'center',
    },
    secondaryText: {
      fontFamily: fonts.semibold,
      fontSize: 15,
      color: colors.primary,
    },
    photoActions: {
      flexDirection: 'row',
      gap: 16,
      marginTop: 10,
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
    caption: {
      marginTop: 8,
      fontFamily: fonts.body,
      fontSize: 12,
      color: colors.textMuted,
    },
  });
