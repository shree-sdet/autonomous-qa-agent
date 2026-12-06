import { QdrantClient } from '@qdrant/js-client-rest';

const COLLECTION_NAME = 'qa_knowledge_base';
const VECTOR_SIZE = 1024;

const client = new QdrantClient({
  url: 'http://localhost:6333'
});

export async function createCollection(): Promise<void> {
  const collections = await client.getCollections();

  const collectionExists = collections.collections.some(
    collection => collection.name === COLLECTION_NAME
  );

  if (collectionExists) {
    console.log(`Collection ${COLLECTION_NAME} already exists.`);
    return;
  }

  await client.createCollection(COLLECTION_NAME, {
    vectors: {
      size: VECTOR_SIZE,
      distance: 'Cosine'
    }
  });

  console.log(`Collection ${COLLECTION_NAME} created successfully.`);
}

export { client, COLLECTION_NAME, VECTOR_SIZE };