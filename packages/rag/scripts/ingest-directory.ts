
import { readdir } from 'node:fs/promises';
import path from 'node:path';

import { processDocument } from '../ingestion/document.processor';
import {
  generateChunkEmbeddings
} from '../embeddings/embedding.generator';
import {
  embedTexts
} from '../embeddings/embedding.provider';
import {
  upsertChunks
} from '../vector-store/qdrant.store';

const DOCUMENT_DIRECTORY = 'evaluation-datasets/rag-documents';

const INGESTION_OPTIONS = {
  chunkSize: 500,
  chunkOverlap: 50
};

async function main() {
  const directoryPath = path.resolve(DOCUMENT_DIRECTORY);

  console.log('Starting generic RAG directory ingestion...');
  console.log(`Directory: ${directoryPath}`);

  // 1. Discover supported documents
  const entries = await readdir(directoryPath, {
    withFileTypes: true
  });

  const supportedExtensions = ['.md', '.json'];

  const documentPaths = entries
    .filter(entry => entry.isFile())
    .map(entry => path.join(directoryPath, entry.name))
    .filter(filePath =>
      supportedExtensions.includes(
        path.extname(filePath).toLowerCase()
      )
    )
    .sort();

  if (documentPaths.length === 0) {
    console.log('No supported documents found.');
    return;
  }

  console.log(`\nDiscovered ${documentPaths.length} documents:`);

  documentPaths.forEach(filePath => {
    console.log(`- ${path.basename(filePath)}`);
  });

  // 2. Process all documents into chunks
  const allChunks = [];

  for (const filePath of documentPaths) {
    console.log(`\nProcessing: ${path.basename(filePath)}`);

    const chunks = await processDocument(
      filePath,
      INGESTION_OPTIONS
    );

    console.log(`Created ${chunks.length} chunks.`);

    allChunks.push(...chunks);
  }

  if (allChunks.length === 0) {
    console.log('No chunks generated. Nothing to ingest.');
    return;
  }

  // 3. Generate embeddings in one batch
  console.log(
    `\nGenerating embeddings for ${allChunks.length} chunks...`
  );

  const embeddedChunks = await generateChunkEmbeddings(
    allChunks,
    embedTexts
  );

  // 4. Store all embedded chunks in Qdrant
  console.log('Storing chunks in Qdrant...');

  await upsertChunks(embeddedChunks);

  // 5. Print ingestion summary
  console.log('\n========== INGESTION SUMMARY ==========');
  console.log(`Documents discovered: ${documentPaths.length}`);
  console.log(`Chunks generated: ${allChunks.length}`);
  console.log(`Chunks stored: ${embeddedChunks.length}`);
  console.log('Status: SUCCESS');
}

main().catch(error => {
  console.error('\nDirectory ingestion failed:', error);
  process.exitCode = 1;
});
