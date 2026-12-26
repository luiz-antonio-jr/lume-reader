export interface FileStoragePort {
  copyToBooksDirectory(sourceUri: string, targetFileName: string): Promise<string>;
  writeBase64ToBooksDirectory(base64: string, targetFileName: string): Promise<string>;
  writeBase64Cover(base64: string, targetFileName: string): Promise<string>;
  readAsBase64(fileUri: string): Promise<string>;
  exists(fileUri: string): Promise<boolean>;
  delete(fileUri: string): Promise<void>;
}
