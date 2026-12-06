
import { readFile } from 'node:fs/promises';

import { embedTexts } from '../embeddings/embedding.provider';
import {
  retrieveDocumentsByVector
} from '../retrieval/document.retriever';

import {
  evaluateRetrievalResults,
  type RetrievalEvaluationCase
} from '../evaluation/retrieval.evaluator';

interface RetrievalEvaluationDataset {
  evaluationCases: RetrievalEvaluationCase[];
}

async function main() {
  const datasetPath =
    'evaluation-datasets/rag-documents/retrieval-evaluation.json';

  const datasetContent = await readFile(datasetPath, 'utf-8');

  const dataset = JSON.parse(
    datasetContent
  ) as RetrievalEvaluationDataset;

  const evaluationCases = dataset.evaluationCases;

  if (!evaluationCases.length) {
    throw new Error('Evaluation dataset is empty.');
  }

  const topK = 3;

  // Provisional diagnostic threshold.
  // We will calibrate this using evaluation results.
  const scoreThreshold = 0.30;

  console.log('Starting generic retrieval evaluation...');
  console.log(`Evaluation cases: ${evaluationCases.length}`);
  console.log(`Top K: ${topK}`);
  console.log(`Provisional score threshold: ${scoreThreshold}`);

  // Generate all query embeddings in one Voyage API request.
  const vectors = await embedTexts(
    evaluationCases.map(testCase => testCase.query),
    'query'
  );

  if (vectors.length !== evaluationCases.length) {
    throw new Error('Query embedding count does not match evaluation cases.');
  }

  // Retrieve documents using the pre-generated vectors.
  const retrievedResults = [];

  for (let index = 0; index < evaluationCases.length; index++) {
    const testCase = evaluationCases[index];

    console.log(`\nEvaluating: ${testCase.id}`);

    const documents = await retrieveDocumentsByVector(
      vectors[index],
      {
        topK,
        scoreThreshold
      }
    );

    console.log(`Retrieved documents: ${documents.length}`);

    documents.forEach((document, rank) => {
      console.log(
        `${rank + 1}. ${document.source} | Score: ${document.score.toFixed(4)}`
      );
    });

    retrievedResults.push(
      documents.map(document => ({
        source: document.source,
        score: document.score
      }))
    );
  }

  // Evaluate retrieval performance.
  const report = evaluateRetrievalResults(
    evaluationCases,
    retrievedResults,
    topK
  );

  console.log('\n========== RETRIEVAL EVALUATION REPORT ==========');

  console.log(`Total cases: ${report.totalCases}`);
  console.log(`Relevant cases: ${report.relevantCases}`);
  console.log(`No-match cases: ${report.noMatchCases}`);

  console.log(
    `Hit@1: ${(report.hitAt1 * 100).toFixed(2)}%`
  );

  console.log(
    `Hit@${topK}: ${(report.hitAtK * 100).toFixed(2)}%`
  );

  console.log(
    `MRR: ${report.mrr.toFixed(4)}`
  );

  if (report.noMatchAccuracy !== null) {
    console.log(
      `No-match accuracy: ${(report.noMatchAccuracy * 100).toFixed(2)}%`
    );
  }

  console.log('\nDetailed results:');

  report.results.forEach(result => {
    console.log(`\n${result.caseId}: ${result.query}`);
    console.log(`Expected: ${result.expectedSources.join(', ') || 'No match'}`);

    if (result.hitAt1 !== null) {
      console.log(`Hit@1: ${result.hitAt1 ? 'PASS' : 'FAIL'}`);
      console.log(`Hit@${topK}: ${result.hitAtK ? 'PASS' : 'FAIL'}`);
      console.log(`Reciprocal rank: ${result.reciprocalRank}`);
    } else {
      console.log(
        `No-match detection: ${result.noMatchCorrect ? 'PASS' : 'FAIL'}`
      );
    }
  });
}

main().catch(error => {
  console.error('Retrieval evaluation failed:', error);
  process.exitCode = 1;
});
