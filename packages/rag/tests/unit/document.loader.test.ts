import { test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { loadDocument } from '../../ingestion/document.loader';

test('should load markdown document', async () => {

  const filePath = path.resolve(
    'evaluation-datasets/rag-documents/login-api.md'
  );

  const document = await loadDocument(filePath);

  assert.equal(document.metadata.documentType, 'markdown');

  assert.ok(document.content.includes('/api/login'));

  console.log(document);
});

test('should load JSON document', async () => {

  const filePath = path.resolve(
    'evaluation-datasets/rag-documents/registration.json'
  );

  const document = await loadDocument(filePath);

  assert.equal(document.metadata.documentType, 'json');

  assert.ok(document.content.includes('/api/register'));

  console.log(document);
});