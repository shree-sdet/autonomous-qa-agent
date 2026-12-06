import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  createCollection,
  client,
  COLLECTION_NAME,
  VECTOR_SIZE
} from '../../vector-store/qdrant.client';

test('should create Qdrant collection', async () => {
  await createCollection();

  const collections = await client.getCollections();

  const exists = collections.collections.some(
    collection => collection.name === COLLECTION_NAME
  );

  assert.equal(exists, true);
});

test('should configure collection with 1024 dimensions', async () => {
  const collection = await client.getCollection(COLLECTION_NAME);
  const vectors = collection.config.params.vectors;

  assert.ok(vectors);
  assert.ok('size' in vectors);
  assert.equal(vectors.size, VECTOR_SIZE);
});

test('should not fail when collection already exists', async () => {
  await createCollection();

  const collections = await client.getCollections();

  assert.ok(
    collections.collections.some(
      collection => collection.name === COLLECTION_NAME
    )
  );
});