import { Platform } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import { ExpoDocumentPickerAdapter } from './expo-document-picker-adapter';

jest.mock('expo-document-picker', () => ({
  getDocumentAsync: jest.fn(),
}));

describe('ExpoDocumentPickerAdapter', () => {
  const adapter = new ExpoDocumentPickerAdapter();
  const originalOS = Platform.OS;

  afterEach(() => {
    jest.clearAllMocks();
    Object.defineProperty(Platform, 'OS', { value: originalOS, configurable: true });
  });

  it('sets copyToCacheDirectory to false on Android so SAF content:// URI is returned', async () => {
    Object.defineProperty(Platform, 'OS', { value: 'android', configurable: true });
    (DocumentPicker.getDocumentAsync as jest.Mock).mockResolvedValueOnce({
      canceled: false,
      assets: [
        {
          uri: 'content://com.android.providers.downloads.documents/document/42',
          name: 'livro.epub',
          mimeType: 'application/epub+zip',
        },
      ],
    });

    const result = await adapter.pickEpub();

    expect(DocumentPicker.getDocumentAsync).toHaveBeenCalledWith(
      expect.objectContaining({ copyToCacheDirectory: false, multiple: false }),
    );
    expect(result).toEqual({
      uri: 'content://com.android.providers.downloads.documents/document/42',
      name: 'livro.epub',
      mimeType: 'application/epub+zip',
    });
  });

  it('keeps copyToCacheDirectory true on iOS and returns null when canceled', async () => {
    Object.defineProperty(Platform, 'OS', { value: 'ios', configurable: true });
    (DocumentPicker.getDocumentAsync as jest.Mock).mockResolvedValueOnce({
      canceled: true,
      assets: null,
    });

    const result = await adapter.pickEpub();

    expect(DocumentPicker.getDocumentAsync).toHaveBeenCalledWith(
      expect.objectContaining({ copyToCacheDirectory: true, multiple: false }),
    );
    expect(result).toBeNull();
  });
});
