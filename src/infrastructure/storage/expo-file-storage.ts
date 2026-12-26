import { Directory, File, Paths } from 'expo-file-system';
import * as LegacyFileSystem from 'expo-file-system/legacy';
import { FileStorageError } from '@/domain/errors/domain-errors';
import type { FileStoragePort } from '@/domain/ports/file-storage';

const BOOKS_DIRECTORY_NAME = 'lume-books';
const COVERS_DIRECTORY_NAME = 'lume-covers';

function formatErrorReason(error: unknown): string {
  if (error instanceof Error && error.message.trim().length > 0) {
    return error.message.trim();
  }
  return 'erro desconhecido';
}

function normalizeTrailingSlash(uri: string): string {
  return uri.endsWith('/') ? uri : `${uri}/`;
}

export class ExpoFileStorage implements FileStoragePort {
  private async ensureSubDirectoryUri(directoryName: string): Promise<string> {
    try {
      const directory = new Directory(Paths.document, directoryName);
      if (!directory.exists) {
        directory.create({ intermediates: true, idempotent: true });
      }
      return normalizeTrailingSlash(directory.uri);
    } catch {
      const baseDir = LegacyFileSystem.documentDirectory;
      if (!baseDir) {
        throw new FileStorageError('Diretório de documentos do app indisponível.');
      }
      const dirUri = `${normalizeTrailingSlash(baseDir)}${directoryName}/`;
      await LegacyFileSystem.makeDirectoryAsync(dirUri, { intermediates: true });
      return dirUri;
    }
  }

  private resolveDestinationUri(directoryUri: string, targetFileName: string): string {
    return `${normalizeTrailingSlash(directoryUri)}${targetFileName}`;
  }

  private async writeBase64ToSubDirectory(
    directoryName: string,
    base64: string,
    targetFileName: string,
    errorPrefix: string,
  ): Promise<string> {
    const directoryUri = await this.ensureSubDirectoryUri(directoryName);
    const destinationUri = this.resolveDestinationUri(directoryUri, targetFileName);

    let lastError: unknown = null;

    try {
      const destination = new File(destinationUri);
      if (!destination.exists) {
        destination.create({ intermediates: true, overwrite: true });
      }
      await destination.write(base64, { encoding: 'base64' });
      return destination.uri;
    } catch (error) {
      lastError = error;
    }

    try {
      await LegacyFileSystem.writeAsStringAsync(destinationUri, base64, { encoding: 'base64' });
      return destinationUri;
    } catch (error) {
      lastError = error;
    }

    console.error(`[ExpoFileStorage] writeBase64ToSubDirectory (${directoryName}) failed`, {
      destinationUri,
      error: lastError,
    });
    throw new FileStorageError(`${errorPrefix} (${formatErrorReason(lastError)}).`);
  }

  async copyToBooksDirectory(sourceUri: string, targetFileName: string): Promise<string> {
    const directoryUri = await this.ensureSubDirectoryUri(BOOKS_DIRECTORY_NAME);
    const destinationUri = this.resolveDestinationUri(directoryUri, targetFileName);

    await this.delete(destinationUri);

    let lastError: unknown = null;

    // Attempt 1: Modern expo-file-system File.copy (single-arg form)
    try {
      const source = new File(sourceUri);
      const destination = new File(destinationUri);
      await source.copy(destination);
      return destination.uri;
    } catch (error) {
      lastError = error;
    }

    // Attempt 2: Legacy copyAsync (handles content:// and percent-encoded URIs reliably)
    try {
      await LegacyFileSystem.copyAsync({ from: sourceUri, to: destinationUri });
      return destinationUri;
    } catch (error) {
      lastError = error;
    }

    // Attempt 3: Read as base64 and write to destination
    try {
      const base64 = await LegacyFileSystem.readAsStringAsync(sourceUri, { encoding: 'base64' });
      await LegacyFileSystem.writeAsStringAsync(destinationUri, base64, { encoding: 'base64' });
      return destinationUri;
    } catch (error) {
      lastError = error;
    }

    // Attempt 4: Fetch bytes via React Native ContentResolver/file handler and write directly
    try {
      const response = await fetch(sourceUri);
      const buffer = await response.arrayBuffer();
      const bytes = new Uint8Array(buffer);
      const destination = new File(destinationUri);
      if (!destination.exists) {
        destination.create({ intermediates: true, overwrite: true });
      }
      await destination.write(bytes);
      return destination.uri;
    } catch (error) {
      lastError = error;
    }

    console.error('[ExpoFileStorage] copyToBooksDirectory failed', {
      sourceUri,
      destinationUri,
      error: lastError,
    });
    throw new FileStorageError(
      `Não foi possível salvar uma cópia do EPUB no aparelho (${formatErrorReason(lastError)}).`,
    );
  }

  writeBase64ToBooksDirectory(base64: string, targetFileName: string): Promise<string> {
    return this.writeBase64ToSubDirectory(
      BOOKS_DIRECTORY_NAME,
      base64,
      targetFileName,
      'Não foi possível gravar o livro de exemplo no aparelho',
    );
  }

  writeBase64Cover(base64: string, targetFileName: string): Promise<string> {
    return this.writeBase64ToSubDirectory(
      COVERS_DIRECTORY_NAME,
      base64,
      targetFileName,
      'Não foi possível salvar a capa do livro no aparelho',
    );
  }

  async readAsBase64(fileUri: string): Promise<string> {
    let lastError: unknown = null;

    try {
      const file = new File(fileUri);
      if (file.exists) {
        return await file.base64();
      }
    } catch (error) {
      lastError = error;
    }

    try {
      const info = await LegacyFileSystem.getInfoAsync(fileUri);
      if (!info.exists) {
        throw new FileStorageError('O arquivo do livro não foi encontrado no aparelho.');
      }
      return await LegacyFileSystem.readAsStringAsync(fileUri, { encoding: 'base64' });
    } catch (error) {
      if (error instanceof FileStorageError) {
        throw error;
      }
      lastError = error;
    }

    console.error('[ExpoFileStorage] readAsBase64 failed', { fileUri, error: lastError });
    throw new FileStorageError(
      `Não foi possível ler o arquivo EPUB (${formatErrorReason(lastError)}).`,
    );
  }

  async exists(fileUri: string): Promise<boolean> {
    try {
      if (new File(fileUri).exists) {
        return true;
      }
    } catch {
      // Fallback to legacy getInfoAsync
    }

    try {
      const info = await LegacyFileSystem.getInfoAsync(fileUri);
      return info.exists;
    } catch {
      return false;
    }
  }

  async delete(fileUri: string): Promise<void> {
    try {
      const file = new File(fileUri);
      if (file.exists) {
        file.delete();
        return;
      }
    } catch {
      // Fallback to legacy deleteAsync
    }

    try {
      await LegacyFileSystem.deleteAsync(fileUri, { idempotent: true });
    } catch {
      // Ignore cleanup errors when removing files
    }
  }
}
