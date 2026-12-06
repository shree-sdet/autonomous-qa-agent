import { test } from 'node:test';
import assert from 'node:assert/strict';

import path from 'node:path';
import { processDocument } from '../../ingestion/document.processor';

test('should load and chunk a markdown document', async () => {

  const filePath = path.resolve(
    'evaluation-datasets/rag-documents/login-api.md'
  );

  const chunks = await processDocument(filePath, {
    chunkSize: 100,
    chunkOverlap: 20
  });

  assert.ok(chunks.length > 0);

  assert.equal(
    chunks[0].metadata.source,
    'login-api.md'
  );

  console.log('Generated chunks:', chunks);
});