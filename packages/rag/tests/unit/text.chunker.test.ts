import { test } from 'node:test';
import assert from 'node:assert/strict';

import { chunkDocument } from '../../chunking/text.chunker';

import type { IngestedDocument } from '../../ingestion/document.types';

const sampleDocument: IngestedDocument = {
  content:
    'Login API validates user credentials. ' +
    'Valid credentials return 200 OK. ' +
    'Invalid credentials return 401 Unauthorized.',
  metadata: {
    source: 'login-api.md',
    documentType: 'markdown',
    feature: 'authentication'
  }
};

test('should split document into chunks', () => {

  const chunks = chunkDocument(sampleDocument, {
    chunkSize: 80,
    chunkOverlap: 10
  });

  assert.ok(chunks.length > 1);
});

test('should preserve document metadata', () => {

  const chunks = chunkDocument(sampleDocument, {
    chunkSize: 80,
    chunkOverlap: 10
  });

  assert.equal(
    chunks[0].metadata.source,
    'login-api.md'
  );

  assert.equal(
    chunks[0].metadata.feature,
    'authentication'
  );
});

test('should return empty array for empty content', () => {

  const emptyDocument = {
    ...sampleDocument,
    content: '   '
  };

  const chunks = chunkDocument(emptyDocument, {
    chunkSize: 80,
    chunkOverlap: 10
  });

  assert.equal(chunks.length, 0);
});

test('should reject invalid chunk configuration', () => {

  assert.throws(() => {
    chunkDocument(sampleDocument, {
      chunkSize: 100,
      chunkOverlap: 100
    });
  });
});


test('should not split words at chunk boundaries', () => {
  const document = {
    ...sampleDocument,
    content: 'Login API validates credentials. Invalid credentials return 401.'
  };

  const chunks = chunkDocument(document, {
    chunkSize: 40,
    chunkOverlap: 10
  });

  for (const chunk of chunks) {
    const words = chunk.content.split(/\s+/);

    assert.ok(words.every(word => word.length > 0));
  }

  const originalWords = document.content.split(/\s+/);

  for (const chunk of chunks) {
    for (const word of chunk.content.split(/\s+/)) {
      assert.ok(originalWords.includes(word));
    }
  }
});

test('should preserve overlap using complete words', () => {
  const document = {
    ...sampleDocument,
    content: 'Alpha beta gamma. Delta epsilon zeta.'
  };

  const chunks = chunkDocument(document, {
    chunkSize: 25,
    chunkOverlap: 10
  });

  assert.ok(chunks.length > 1);

  const firstWords = chunks[0].content.split(/\s+/);
  const secondWords = chunks[1].content.split(/\s+/);

  assert.ok(firstWords.includes('gamma.'));
  assert.ok(secondWords.includes('gamma.'));
});

test('should split long sentences at word boundaries', () => {
  const document = {
    ...sampleDocument,
    content: 'Alpha beta gamma delta epsilon zeta eta theta.'
  };

  const chunks = chunkDocument(document, {
    chunkSize: 20,
    chunkOverlap: 5
  });

  assert.ok(chunks.length > 1);

  for (const chunk of chunks) {
    assert.ok(chunk.content.length <= 20);
  }
});

test('should preserve all original words', () => {
  const document = {
    ...sampleDocument,
    content: 'Alpha beta gamma delta epsilon zeta.'
  };

  const chunks = chunkDocument(document, {
    chunkSize: 15,
    chunkOverlap: 5
  });

  const normalize = (value: string) =>
    value.trim().split(/\s+/);

  const originalWords = normalize(document.content);

  const reconstructedWords = normalize(
    chunks.map(chunk => chunk.content).join(' ')
  );

  for (const word of originalWords) {
    assert.ok(reconstructedWords.includes(word));
  }
});

test('should handle a word larger than chunk size', () => {
  const document = {
    ...sampleDocument,
    content: 'Authentication supercalifragilisticexpialidocious works.'
  };

  const chunks = chunkDocument(document, {
    chunkSize: 15,
    chunkOverlap: 5
  });

  assert.ok(
    chunks.some(chunk =>
      chunk.content.includes('supercalifragilisticexpialidocious')
    )
  );
});
