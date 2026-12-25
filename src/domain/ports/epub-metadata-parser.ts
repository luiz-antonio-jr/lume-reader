export interface EpubMetadata {
  readonly title: string;
  readonly author: string;
}

export interface EpubMetadataParserPort {
  parseFromBase64(base64: string, fileName: string): Promise<EpubMetadata>;
}
