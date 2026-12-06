
import { processDocument } from './document.processor';

import {
  generateChunkEmbeddings
} from '../embeddings/embedding.generator';

import type {
  EmbeddingFunction
} from '../embeddings/embedding.generator';

import { upsertChunks } from '../vector-store/qdrant.store';

interface IngestionOptions {
  chunkSize: number;
  chunkOverlap: number;
}

export async function ingestDocument(
  filePath: string,
  embeddingFunction: EmbeddingFunction,
  options: IngestionOptions
): Promise<number> {

  // Step 1: Load document and create chunks
  const chunks = await processDocument(
    filePath,
    options
  );

  if (chunks.length === 0) {
    return 0;
  }

  // Step 2: Generate embeddings
  const embeddedChunks = await generateChunkEmbeddings(
    chunks,
    embeddingFunction
  );

  // Step 3: Store embeddings in Qdrant
  await upsertChunks(embeddedChunks);

  return embeddedChunks.length;
}
