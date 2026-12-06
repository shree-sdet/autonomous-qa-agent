
import { ingestDocument } from '../ingestion/ingestion.pipeline';

import {
  embedTexts
} from '../embeddings/embedding.provider';

const filePath =
  'evaluation-datasets/rag-documents/login-api.md';

async function main() {
  console.log('Starting RAG document ingestion...');

  const totalChunks = await ingestDocument(
    filePath,
    embedTexts,
    {
      chunkSize: 500,
      chunkOverlap: 50
    }
  );

  console.log('Ingestion completed!');
  console.log(`Total chunks stored: ${totalChunks}`);
}

main().catch(error => {
  console.error('Ingestion failed:', error);
  process.exitCode = 1;
});
