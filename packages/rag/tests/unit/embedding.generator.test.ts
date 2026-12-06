import { test } from 'node:test';
import assert from 'node:assert/strict';

import { generateChunkEmbeddings } from '../../embeddings/embedding.generator';

import type { DocumentChunk } from '../../chunking/chunk.types';

const chunks: DocumentChunk[] = [
  {
    chunkId: 'login-1',
    content: 'Login API validates credentials.',
    metadata: {
      source: 'login-api.md',
      documentType: 'markdown',
      feature: 'authentication'
    }
  },
  {
    chunkId: 'login-2',
    content: 'Invalid credentials return 401.',
    metadata: {
      source: 'login-api.md',
      documentType: 'markdown',
      feature: 'authentication'
    }
  }
];

test('should generate embeddings for document chunks', async () => {

  const mockEmbeddingFunction = async () => [
    [0.1, 0.2, 0.3],
    [0.4, 0.5, 0.6]
  ];

  const result = await generateChunkEmbeddings(
    chunks,
    mockEmbeddingFunction
  );

  assert.equal(result.length, 2);
  assert.equal(result[0].embedding.length, 3);
  assert.equal(result[0].chunkId, 'login-1');
});

test('should preserve original metadata', async () => {

  const mockEmbeddingFunction = async () => [
    [0.1, 0.2],
    [0.3, 0.4]
  ];

  const result = await generateChunkEmbeddings(
    chunks,
    mockEmbeddingFunction
  );

  assert.equal(
    result[0].metadata.source,
    'login-api.md'
  );

  assert.equal(
    result[0].metadata.feature,
    'authentication'
  );
});

test('should reject mismatched embedding count', async () => {

  const mockEmbeddingFunction = async () => [
    [0.1, 0.2]
  ];

  await assert.rejects(
    () => generateChunkEmbeddings(chunks, mockEmbeddingFunction),
    /Embedding count does not match/
  );
});

test('should return empty array for empty chunks', async () => {

  const mockEmbeddingFunction = async () => [];

  const result = await generateChunkEmbeddings(
    [],
    mockEmbeddingFunction
  );

  assert.equal(result.length, 0);
});