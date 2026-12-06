import { readFile } from 'node:fs/promises';
import path from 'node:path';

import type {
  DocumentType,
  IngestedDocument
} from './document.types';

export async function loadDocument(
  filePath: string
): Promise<IngestedDocument> {

  const extension = path.extname(filePath).toLowerCase();

  let content: string;
  let documentType: DocumentType;

  if (extension === '.md') {
    content = await readFile(filePath, 'utf-8');
    documentType = 'markdown';
  } else if (extension === '.json') {
    const rawContent = await readFile(filePath, 'utf-8');

    const parsedContent = JSON.parse(rawContent);

    content = JSON.stringify(parsedContent, null, 2);
    documentType = 'json';
  } else {
    throw new Error(
      `Unsupported document format: ${extension}`
    );
  }

  return {
    content,
    metadata: {
      source: path.basename(filePath),
      documentType,
      feature:
        documentType === 'json'
          ? JSON.parse(content).feature ?? 'unknown'
          : 'unknown'
    }
  };
}