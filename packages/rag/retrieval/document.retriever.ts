
import {
  client,
  COLLECTION_NAME,
  VECTOR_SIZE
} from '../vector-store/qdrant.client';

import {
  embedTexts
} from '../embeddings/embedding.provider';

export interface RetrievedDocument {
  chunkId: string;
  content: string;
  source: string;
  documentType: string;
  feature: string;
  score: number;
}

export interface RetrievalOptions {
  topK?: number;
  scoreThreshold?: number;
}

export async function retrieveDocumentsByVector(
  queryVector: number[],
  options: RetrievalOptions = {}
): Promise<RetrievedDocument[]> {
  const {
    topK = 3,
    scoreThreshold = 0
  } = options;

  if (!Number.isInteger(topK) || topK <= 0) {
    throw new Error('topK must be a positive integer.');
  }

  if (scoreThreshold < -1 || scoreThreshold > 1) {
    throw new Error('scoreThreshold must be between -1 and 1.');
  }

  if (queryVector.length !== VECTOR_SIZE) {
    throw new Error(`Expected a ${VECTOR_SIZE}-dimensional query embedding.`);
  }

  const searchResult = await client.query(COLLECTION_NAME, {
    query: queryVector,
    limit: topK,
    with_payload: true,
    score_threshold: scoreThreshold
  });

  return searchResult.points.map(point => {
    const payload = point.payload ?? {};

    return {
      chunkId: String(payload.chunkId ?? ''),
      content: String(payload.content ?? ''),
      source: String(payload.source ?? ''),
      documentType: String(payload.documentType ?? ''),
      feature: String(payload.feature ?? ''),
      score: point.score
    };
  });
}

export async function retrieveDocuments(
  query: string,
  options: RetrievalOptions = {}
): Promise<RetrievedDocument[]> {
  if (!query.trim()) {
    throw new Error('Search query cannot be empty.');
  }

  const embeddings = await embedTexts([query], 'query');
  const queryVector = embeddings[0];

  if (!queryVector) {
    throw new Error('Query embedding was not generated.');
  }

  return retrieveDocumentsByVector(queryVector, options);
}
