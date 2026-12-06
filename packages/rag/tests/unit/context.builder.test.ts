
import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  buildContext
} from '../../retrieval/context.builder';

import type {
  RetrievedDocument
} from '../../retrieval/document.retriever';

const sampleDocuments: RetrievedDocument[] = [
  {
    chunkId: 'login-api-1',
    content: 'Invalid credentials return 401 Unauthorized.',
    source: 'login-api.md',
    documentType: 'markdown',
    feature: 'authentication',
    score: 0.49
  },
  {
    chunkId: 'login-api-2',
    content: 'Valid credentials return 200 OK.',
    source: 'login-api.md',
    documentType: 'markdown',
    feature: 'authentication',
    score: 0.45
  }
];

test('should build context from retrieved documents', () => {
  const result = buildContext(sampleDocuments);

  assert.ok(
    result.context.includes('401 Unauthorized')
  );

  assert.ok(
    result.context.includes('200 OK')
  );

  assert.equal(result.totalDocuments, 2);
});

test('should preserve unique source filenames', () => {
  const result = buildContext(sampleDocuments);

  assert.deepEqual(
    result.sources,
    ['login-api.md']
  );
});

test('should return empty context for no documents', () => {
  const result = buildContext([]);

  assert.equal(result.context, '');
  assert.deepEqual(result.sources, []);
  assert.equal(result.totalDocuments, 0);
});

test('should preserve feature and source metadata', () => {
  const result = buildContext(sampleDocuments);

  assert.ok(result.context.includes('authentication'));
  assert.ok(result.context.includes('login-api.md'));
});
