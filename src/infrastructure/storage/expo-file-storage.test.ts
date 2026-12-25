import { FileStorageError } from '@/domain/errors/domain-errors';
import { ExpoFileStorage } from './expo-file-storage';

const mockFileCopy = jest.fn();
const mockFileWrite = jest.fn();
const mockFileCreate = jest.fn();
const mockFileBase64 = jest.fn();
const mockFileDelete = jest.fn();
const mockDirectoryCreate = jest.fn();

const mockLegacyCopyAsync = jest.fn();
const mockLegacyMakeDirectoryAsync = jest.fn();
const mockLegacyReadAsStringAsync = jest.fn();
const mockLegacyWriteAsStringAsync = jest.fn();
const mockLegacyGetInfoAsync = jest.fn();
const mockLegacyDeleteAsync = jest.fn();

let mockFileExists = false;
let mockDirExists = true;

jest.mock('expo-file-system', () => ({
  Paths: {
    document: { uri: 'file:///documents/' },
  },
  Directory: jest.fn().mockImplementation((base: { uri: string }, name: string) => ({
    uri: `${base.uri}${name}`,
    get exists() {
      return mockDirExists;
    },
    create: mockDirectoryCreate,
  })),
  File: jest.fn().mockImplementation((uri: string) => ({
    uri,
    get exists() {
      return mockFileExists;
    },
    copy: mockFileCopy,
    write: mockFileWrite,
    create: mockFileCreate,
    base64: mockFileBase64,
    delete: mockFileDelete,
  })),
}));

jest.mock('expo-file-system/legacy', () => ({
  documentDirectory: 'file:///documents/',
  copyAsync: (...args: unknown[]) => mockLegacyCopyAsync(...args),
  makeDirectoryAsync: (...args: unknown[]) => mockLegacyMakeDirectoryAsync(...args),
  readAsStringAsync: (...args: unknown[]) => mockLegacyReadAsStringAsync(...args),
  writeAsStringAsync: (...args: unknown[]) => mockLegacyWriteAsStringAsync(...args),
  getInfoAsync: (...args: unknown[]) => mockLegacyGetInfoAsync(...args),
  deleteAsync: (...args: unknown[]) => mockLegacyDeleteAsync(...args),
}));

describe('ExpoFileStorage', () => {
  const storage = new ExpoFileStorage();
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    jest.clearAllMocks();
    mockFileExists = false;
    mockDirExists = true;
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  it('copies via modern File.copy first when it succeeds', async () => {
    mockFileCopy.mockResolvedValueOnce(undefined);

    const uri = await storage.copyToBooksDirectory('file:///cache/book.epub', 'id-1.epub');
    expect(uri).toBe('file:///documents/lume-books/id-1.epub');
    expect(mockFileCopy).toHaveBeenCalledTimes(1);
    expect(mockLegacyCopyAsync).not.toHaveBeenCalled();
  });

  it('falls back to LegacyFileSystem.copyAsync when modern File.copy fails', async () => {
    mockFileCopy.mockRejectedValueOnce(new Error('Unsupported URI scheme'));
    mockLegacyCopyAsync.mockResolvedValueOnce(undefined);

    const uri = await storage.copyToBooksDirectory(
      'content://com.android.providers/document/1',
      'id-2.epub',
    );
    expect(uri).toBe('file:///documents/lume-books/id-2.epub');
    expect(mockLegacyCopyAsync).toHaveBeenCalledWith({
      from: 'content://com.android.providers/document/1',
      to: 'file:///documents/lume-books/id-2.epub',
    });
  });

  it('falls back to base64 read/write when both copy methods fail', async () => {
    mockFileCopy.mockRejectedValueOnce(new Error('copy 1 failed'));
    mockLegacyCopyAsync.mockRejectedValueOnce(new Error('copy 2 failed'));
    mockLegacyReadAsStringAsync.mockResolvedValueOnce('BASE64DATA');
    mockLegacyWriteAsStringAsync.mockResolvedValueOnce(undefined);

    const uri = await storage.copyToBooksDirectory('file:///inbox/livro%201.epub', 'id-3.epub');
    expect(uri).toBe('file:///documents/lume-books/id-3.epub');
    expect(mockLegacyReadAsStringAsync).toHaveBeenCalledWith('file:///inbox/livro%201.epub', {
      encoding: 'base64',
    });
    expect(mockLegacyWriteAsStringAsync).toHaveBeenCalledWith(
      'file:///documents/lume-books/id-3.epub',
      'BASE64DATA',
      { encoding: 'base64' },
    );
  });

  it('falls back to fetch + binary write when file system strategies fail', async () => {
    mockFileCopy.mockRejectedValueOnce(new Error('copy 1 failed'));
    mockLegacyCopyAsync.mockRejectedValueOnce(new Error('copy 2 failed'));
    mockLegacyReadAsStringAsync.mockRejectedValueOnce(new Error('Location is not readable'));
    mockFileWrite.mockResolvedValueOnce(undefined);

    const sampleBytes = new Uint8Array([80, 75, 3, 4]);
    const mockFetch = jest.fn().mockResolvedValueOnce({
      arrayBuffer: async () => sampleBytes.buffer,
    });
    globalThis.fetch = mockFetch as unknown as typeof fetch;

    const uri = await storage.copyToBooksDirectory(
      'file:///data/user/0/host.exp.exponent/cache/DocumentPicker/abc.epub',
      'id-fetch.epub',
    );

    expect(uri).toBe('file:///documents/lume-books/id-fetch.epub');
    expect(mockFetch).toHaveBeenCalledWith(
      'file:///data/user/0/host.exp.exponent/cache/DocumentPicker/abc.epub',
    );
    expect(mockFileCreate).toHaveBeenCalledWith({ intermediates: true, overwrite: true });
    expect(mockFileWrite).toHaveBeenCalledWith(sampleBytes);
  });

  it('surfaces underlying error message when all copy strategies fail', async () => {
    mockFileCopy.mockRejectedValueOnce(new Error('copy 1 failed'));
    mockLegacyCopyAsync.mockRejectedValueOnce(new Error('copy 2 failed'));
    mockLegacyReadAsStringAsync.mockRejectedValueOnce(new Error('read failed'));
    globalThis.fetch = jest
      .fn()
      .mockRejectedValueOnce(new Error('Permission denied')) as unknown as typeof fetch;

    await expect(
      storage.copyToBooksDirectory('content://secret/book.epub', 'id-4.epub'),
    ).rejects.toThrow(
      new FileStorageError(
        'Não foi possível salvar uma cópia do EPUB no aparelho (Permission denied).',
      ),
    );
  });

  it('falls back to legacy writeAsStringAsync and readAsStringAsync', async () => {
    mockFileWrite.mockRejectedValueOnce(new Error('modern write failed'));
    mockLegacyWriteAsStringAsync.mockResolvedValueOnce(undefined);

    const uri = await storage.writeBase64ToBooksDirectory('U0FNUExF', 'sample.epub');
    expect(uri).toBe('file:///documents/lume-books/sample.epub');
    expect(mockLegacyWriteAsStringAsync).toHaveBeenCalledWith(
      'file:///documents/lume-books/sample.epub',
      'U0FNUExF',
      { encoding: 'base64' },
    );

    mockFileExists = true;
    mockFileBase64.mockRejectedValueOnce(new Error('modern read failed'));
    mockLegacyGetInfoAsync.mockResolvedValueOnce({ exists: true });
    mockLegacyReadAsStringAsync.mockResolvedValueOnce('U0FNUExF');

    expect(await storage.readAsBase64(uri)).toBe('U0FNUExF');
  });
});
