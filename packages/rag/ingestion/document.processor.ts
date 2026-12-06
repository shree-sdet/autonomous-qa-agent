import { loadDocument } from './document.loader';
import { chunkDocument } from '../chunking/text.chunker';

import type { DocumentChunk } from '../chunking/chunk.types';

interface ProcessingOptions {
  chunkSize: number;
  chunkOverlap: number;
}

export async function processDocument(
  filePath: string,
  options: ProcessingOptions
): Promise<DocumentChunk[]> {

  // Step 1: Load document
  const document = await loadDocument(filePath);

  // Step 2: Split into chunks
  const chunks = chunkDocument(document, options);

  return chunks;
}