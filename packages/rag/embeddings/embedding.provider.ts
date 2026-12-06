import 'dotenv/config';
import { VoyageAIClient } from 'voyageai';
import type { EmbeddingInputType } from './embedding.types';

let client: VoyageAIClient | undefined;

function getClient(): VoyageAIClient {
  const apiKey = process.env.VOYAGE_API_KEY;

  if (!apiKey) {
    throw new Error('VOYAGE_API_KEY is missing in .env');
  }

  client ??= new VoyageAIClient({
    apiKey,
    maxRetries: 1,
    timeoutInSeconds: 30
  });

  return client;
}

const MODEL = 'voyage-4-lite';

export async function embedTexts(
  texts: string[],
  inputType: EmbeddingInputType
): Promise<number[][]> {

  if (texts.length === 0) {
    return [];
  }

  const response = await getClient().embed({
    input: texts,
    model: MODEL,
    inputType
  });

  if (!response.data) {
    throw new Error('Embedding response did not contain data.');
  }

  const orderedEmbeddings = [...response.data]
    .sort((a, b) => (a.index ?? 0) - (b.index ?? 0));

  return orderedEmbeddings.map(item => {
    if (!item.embedding) {
      throw new Error('Embedding response contained an empty vector.');
    }

    return item.embedding;
  });
}