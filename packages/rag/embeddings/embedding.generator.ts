import type { DocumentChunk } from '../chunking/chunk.types';

import type { EmbeddingInputType} from './embedding.types';

export type EmbeddingFunction = (
  texts: string[],
  inputType: EmbeddingInputType
) => Promise<number[][]>;

export interface EmbeddedDocumentChunk extends DocumentChunk {
  embedding: number[];
}

export async function generateChunkEmbeddings(
  chunks: DocumentChunk[],
  embeddingFunction: EmbeddingFunction
): Promise<EmbeddedDocumentChunk[]> {

  if (chunks.length === 0) {
    return [];
  }

  const texts = chunks.map(chunk => chunk.content);

  const embeddings = await embeddingFunction(
    texts,
    'document'
  );

  if (embeddings.length !== chunks.length) {
    throw new Error(
      'Embedding count does not match chunk count.'
    );
  }

  const dimensions = embeddings[0]?.length ?? 0;

  if (dimensions === 0) {
    throw new Error('Embedding vectors cannot be empty.');
  }

  if (embeddings.some(vector => vector.length !== dimensions)) {
    throw new Error('Embedding dimensions are inconsistent.');
  }

  return chunks.map((chunk, index) => ({
    ...chunk,
    embedding: embeddings[index]
  }));
}