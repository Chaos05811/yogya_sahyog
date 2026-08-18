import * as ImagePicker from 'expo-image-picker';

export type PhotoSource = 'camera' | 'gallery';

export type PhotoPickResult =
  | { ok: true; uri: string }
  | { ok: false; reason: 'denied' | 'canceled' | 'failed' };

const OPTIONS: ImagePicker.ImagePickerOptions = {
  mediaTypes: ['images'],
  allowsEditing: false,
  quality: 0.8,
};

export async function pickPhoto(source: PhotoSource): Promise<PhotoPickResult> {
  try {
    if (source === 'camera') {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) {
        return { ok: false, reason: 'denied' };
      }
      const result = await ImagePicker.launchCameraAsync(OPTIONS);
      if (result.canceled || !result.assets?.[0]?.uri) {
        return { ok: false, reason: 'canceled' };
      }
      return { ok: true, uri: result.assets[0].uri };
    }

    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      return { ok: false, reason: 'denied' };
    }
    const result = await ImagePicker.launchImageLibraryAsync(OPTIONS);
    if (result.canceled || !result.assets?.[0]?.uri) {
      return { ok: false, reason: 'canceled' };
    }
    return { ok: true, uri: result.assets[0].uri };
  } catch {
    return { ok: false, reason: 'failed' };
  }
}
