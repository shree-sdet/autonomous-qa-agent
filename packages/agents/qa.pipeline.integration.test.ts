
import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  runQAPipeline,
  type QAPipelineDependencies
} from './qa.pipeline';

import type { EvaluationResult } from '../evaluations/testcase.evaluator';

import type {
  RequirementAnalysis,
  TestCaseResponse
} from '../schemas/requirement_testcase.schema';

const mockAnalysis: RequirementAnalysis = {
  feature: 'Sample Feature',
  summary: 'A generic software requirement.',
  requirements: [
    {
      id: 'REQ-001',
      description: 'The user can perform the specified action.',
      priority: 'High',
      category: 'Functional',
      acceptanceCriteria: [
        'The specified action can be completed.'
      ],
      source: 'User requirement'
    }
  ],
  assumptions: [],
  openQuestions: [],
  needsClarification: false
};

const mockTestCases: TestCaseResponse = {
  feature: 'Sample Feature',
  scenarios: [
    {
      id: 'TC-001',
      title: 'Verify the specified action',
      priority: 'High',
      category: 'Functional',
      requirementIds: ['REQ-001'],
      steps: ['Perform the specified action.'],
      expectedResult: 'The action is completed.'
    }
  ]
};

const mockEvaluation = {
  qualityStatus: 'PASS',
  coveragePercentage: 100,
  acceptanceCriteriaCoveragePercentage: 100,
  scenarioQualityPercentage: 100
} as EvaluationResult;

function createDependencies(
  retrieveResult: Awaited<
    ReturnType<QAPipelineDependencies['retrieveDocuments']>
  > = []
) {
  let receivedContext: unknown;
  let retrievalCalls = 0;

  const dependencies: QAPipelineDependencies = {
    analyzeRequirement: async () => mockAnalysis,

    retrieveDocuments: async () => {
      retrievalCalls++;
      return retrieveResult;
    },

    generateTestCases: async (_analysis, context) => {
      receivedContext = context;
      return mockTestCases;
    },

    evaluateTestCases: async () => mockEvaluation
  };

  return {
    dependencies,
    getReceivedContext: () => receivedContext,
    getRetrievalCalls: () => retrievalCalls
  };
}

test('RAG enabled passes retrieved knowledge to the generator', async () => {
  const retrievedDocument = {
    chunkId: 'chunk-001',
    content: 'Reference documentation for a software feature.',
    source: 'feature-doc.md',
    documentType: 'markdown',
    feature: 'Sample Feature',
    score: 0.85
  };

  const mock = createDependencies([retrievedDocument]);

  const result = await runQAPipeline(
    'A generic software requirement.',
    { useRag: true },
    mock.dependencies
  );

  assert.equal(result.status, 'completed');
  assert.equal(result.rag.enabled, true);
  assert.equal(result.rag.totalDocuments, 1);
  assert.deepEqual(result.rag.sources, ['feature-doc.md']);

  const context = mock.getReceivedContext() as {
    context: string;
    sources: string[];
    totalDocuments: number;
  };

  assert.ok(context.context.includes('Reference documentation'));
  assert.deepEqual(context.sources, ['feature-doc.md']);
  assert.equal(mock.getRetrievalCalls(), 1);
});

test('RAG enabled with no documents passes empty context to the generator', async () => {
  const mock = createDependencies([]);

  const result = await runQAPipeline(
    'A generic software requirement.',
    { useRag: true },
    mock.dependencies
  );

  assert.equal(result.status, 'completed');
  assert.equal(result.rag.enabled, true);
  assert.equal(result.rag.totalDocuments, 0);
  assert.deepEqual(result.rag.sources, []);

  const context = mock.getReceivedContext() as {
    context: string;
    sources: string[];
    totalDocuments: number;
  };

  assert.equal(context.context, '');
  assert.deepEqual(context.sources, []);
  assert.equal(context.totalDocuments, 0);
  assert.equal(mock.getRetrievalCalls(), 1);
});

test('RAG disabled runs the pipeline without retrieval', async () => {
  const mock = createDependencies();

  const result = await runQAPipeline(
    'A generic software requirement.',
    { useRag: false },
    mock.dependencies
  );

  assert.equal(result.status, 'completed');
  assert.equal(result.rag.enabled, false);
  assert.equal(result.rag.totalDocuments, 0);
  assert.deepEqual(result.rag.sources, []);

  assert.equal(mock.getReceivedContext(), undefined);
  assert.equal(mock.getRetrievalCalls(), 0);
});
