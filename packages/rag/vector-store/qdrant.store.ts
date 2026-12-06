import { createHash } from 'node:crypto';

import {
  client,
  COLLECTION_NAME
} from './qdrant.client';

import type {
  EmbeddedDocumentChunk
} from '../embeddings/embedding.generator';

export async function upsertChunks(
  chunks: EmbeddedDocumentChunk[]
): Promise<void> {
  if (chunks.length === 0) return;

  const points = chunks.map(chunk => ({
    id: generatePointId(
      chunk.metadata.source,
      chunk.chunkId
    ),
    vector: chunk.embedding,
    payload: {
      chunkId: chunk.chunkId,
      content: chunk.content,
      source: chunk.metadata.source,
      documentType: chunk.metadata.documentType,
      feature: chunk.metadata.feature
    }
  }));

  await client.upsert(COLLECTION_NAME, {
    wait: true,
    points
  });

  console.log(`Stored ${points.length} chunks in Qdrant.`);
}

function generatePointId(
  source: string,
  chunkId: string
): string {
  const hash = createHash('sha256')
    .update(`${source}:${chunkId}`)
    .digest('hex');

  return [
    hash.slice(0, 8),
    hash.slice(8, 12),
    `5${hash.slice(13, 16)}`,
    `a${hash.slice(17, 20)}`,
    hash.slice(20, 32)
  ].join('-');
}