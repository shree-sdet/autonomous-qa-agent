export type DocumentType =
  | 'markdown'
  | 'json';

export interface IngestedDocument {
  content: string;

  metadata: {
    source: string;
    documentType: DocumentType;
    feature: string;
  };
}