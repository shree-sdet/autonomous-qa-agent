import type { IngestedDocument } from '../ingestion/document.types';

export interface DocumentChunk {
  chunkId: string;
  content: string;
  metadata: IngestedDocument['metadata'];
}