import { Platform } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import type { DocumentPickerPort, PickedDocument } from '@/domain/ports/document-picker';

export class ExpoDocumentPickerAdapter implements DocumentPickerPort {
  async pickEpub(): Promise<PickedDocument | null> {
    const result = await DocumentPicker.getDocumentAsync({
      type: ['application/epub+zip', 'application/octet-stream', '*/*'],
      // On Android Expo Go, copyToCacheDirectory writes to an unscoped cache dir that expo-file-system cannot read.
      copyToCacheDirectory: Platform.OS !== 'android',
      multiple: false,
    });

    if (result.canceled || !result.assets[0]) {
      return null;
    }

    const asset = result.assets[0];
    return {
      uri: asset.uri,
      name: asset.name,
      mimeType: asset.mimeType ?? null,
    };
  }
}
