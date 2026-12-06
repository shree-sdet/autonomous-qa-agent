
import {
  retrieveDocuments
} from '../retrieval/document.retriever';

async function main() {

  const query =
    'What happens when a user enters invalid login credentials?';

  console.log('Searching knowledge base...');
  console.log(`Query: ${query}`);

  const results = await retrieveDocuments(query, {
    topK: 3,
    scoreThreshold: 0
  });

  console.log('\nRetrieved documents:');

  if (results.length === 0) {
    console.log('No relevant documents found.');
    return;
  }

  results.forEach((result, index) => {
    console.log(`\nResult ${index + 1}`);
    console.log('Content:', result.content);
    console.log('Source:', result.source);
    console.log('Feature:', result.feature);
    console.log('Score:', result.score);
  });
}

main().catch(error => {
  console.error('Retrieval failed:', error);
  process.exitCode = 1;
});
