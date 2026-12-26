export interface EpubCover {
  readonly base64: string;
  readonly extension: string;
}

export interface EpubMetadata {
  readonly title: string;
  readonly author: string;
  readonly cover?: EpubCover | null;
}

export interface EpubMetadataParserPort {
  parseFromBase64(base64: string, fileName: string): Promise<EpubMetadata>;
}
