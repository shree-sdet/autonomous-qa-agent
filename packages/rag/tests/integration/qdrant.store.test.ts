
import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  upsertChunks
} from '../../vector-store/qdrant.store';

import {
  client,
  COLLECTION_NAME
} from '../../vector-store/qdrant.client';

import type { EmbeddedDocumentChunk } from '../../embeddings/embedding.generator';

test('should store embedded chunks in Qdrant', async () => {
  const chunks: EmbeddedDocumentChunk[] = [
    {
      chunkId: 'test-chunk-001',
      content: 'Users can register using a valid email address.',
      metadata: {
        source: 'registration.md',
        documentType: 'markdown',
        feature: 'registration'
      },
      embedding: Array(1024).fill(0.1)
    }
  ];

  await upsertChunks(chunks);

  const result = await client.scroll(COLLECTION_NAME, {
    limit: 100,
    with_payload: true,
    with_vector: false
  });

  const storedChunk = result.points.find(
    point =>
      point.payload?.chunkId === 'test-chunk-001'
  );

  assert.ok(storedChunk);
  assert.equal(
    storedChunk.payload?.content,
    chunks[0].content
  );
});
