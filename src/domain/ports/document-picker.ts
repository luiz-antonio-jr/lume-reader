export interface PickedDocument {
  readonly uri: string;
  readonly name: string;
  readonly mimeType: string | null;
}

export interface DocumentPickerPort {
  pickEpub(): Promise<PickedDocument | null>;
}
