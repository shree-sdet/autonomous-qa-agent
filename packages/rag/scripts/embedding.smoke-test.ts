import path from 'node:path';

import { processDocument } from '../ingestion/document.processor';

import { embedTexts } from '../embeddings/embedding.provider';

async function main() {

  const filePath = path.resolve(
    'evaluation-datasets/rag-documents/login-api.md'
  );

  // Step 1: Load and chunk the document
  const chunks = await processDocument(filePath, {
    chunkSize: 100,
    chunkOverlap: 20
  });

  // Step 2: Extract chunk text
  const texts = chunks.map(chunk => chunk.content);

  // Step 3: Generate real embeddings
  const embeddings = await embedTexts(texts, 'document');

  // Step 4: Display results
  console.log('Total chunks:', chunks.length);
  console.log('Total embeddings:', embeddings.length);

  console.log('Vector dimensions:', embeddings[0]?.length);

  console.log(
    'First 5 vector values:',
    embeddings[0]?.slice(0, 5)
  );
}

main().catch(error => {
  console.error('Embedding generation failed:', error);
  process.exitCode = 1;
});