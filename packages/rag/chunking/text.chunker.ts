
import type { IngestedDocument } from '../ingestion/document.types';
import type { DocumentChunk } from './chunk.types';

interface ChunkOptions {
  chunkSize: number;
  chunkOverlap: number;
}

export function chunkDocument(
  document: IngestedDocument,
  options: ChunkOptions
): DocumentChunk[] {
  const { chunkSize, chunkOverlap } = options;

  if (!Number.isInteger(chunkSize) || chunkSize <= 0) {
    throw new Error('Chunk size must be a positive integer.');
  }

  if (
    !Number.isInteger(chunkOverlap) ||
    chunkOverlap < 0 ||
    chunkOverlap >= chunkSize
  ) {
    throw new Error(
      'Chunk overlap must be non-negative and smaller than chunk size.'
    );
  }

  const text = document.content.trim();

  if (!text) return [];

  const sentences = text
    .split(/(?<=[.!?])\s+|\n+/)
    .map(sentence => sentence.trim())
    .filter(Boolean);

  const chunks: DocumentChunk[] = [];
  let currentChunk = '';
  let chunkIndex = 1;

  const addChunk = (content: string) => {
    if (!content) return;

    chunks.push({
      chunkId: `${document.metadata.source}-${chunkIndex++}`,
      content,
      metadata: document.metadata
    });
  };

  const getOverlap = (content: string): string => {
    if (chunkOverlap === 0) return '';

    const words = content.split(/\s+/);
    const overlap: string[] = [];

    for (let i = words.length - 1; i >= 0; i--) {
      const candidate = [words[i], ...overlap].join(' ');

      if (candidate.length > chunkOverlap) break;

      overlap.unshift(words[i]);
    }

    return overlap.join(' ');
  };

  const splitLongSentence = (sentence: string): string[] => {
    const words = sentence.split(/\s+/);
    const parts: string[] = [];
    let part = '';

    for (const word of words) {
      if (word.length > chunkSize) {
        if (part) {
          parts.push(part);
          part = '';
        }

        parts.push(word);
        continue;
      }

      const candidate = part ? `${part} ${word}` : word;

      if (candidate.length <= chunkSize) {
        part = candidate;
      } else {
        parts.push(part);
        part = word;
      }
    }

    if (part) parts.push(part);

    return parts;
  };

  for (const sentence of sentences) {
    const parts = sentence.length > chunkSize
      ? splitLongSentence(sentence)
      : [sentence];

    for (const part of parts) {
      const candidate = currentChunk
        ? `${currentChunk} ${part}`
        : part;

      if (candidate.length <= chunkSize) {
        currentChunk = candidate;
        continue;
      }

      if (currentChunk) {
        addChunk(currentChunk);
      }

      const overlap = getOverlap(currentChunk);
      currentChunk = overlap;

      for (const word of part.split(/\s+/)) {
        const nextCandidate = currentChunk
          ? `${currentChunk} ${word}`
          : word;

        if (nextCandidate.length <= chunkSize) {
          currentChunk = nextCandidate;
        } else {
          if (currentChunk) {
            addChunk(currentChunk);
          }

          currentChunk = word;
        }
      }
    }
  }

  if (currentChunk) {
    addChunk(currentChunk);
  }

  return chunks;
}
