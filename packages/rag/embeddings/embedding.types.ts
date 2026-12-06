export type EmbeddingInputType = 'document' | 'query';

export interface EmbeddedDocument {
  content: string;
  embedding: number[];
  dimensions: number;
}