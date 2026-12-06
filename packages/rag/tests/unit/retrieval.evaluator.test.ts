
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import {
  evaluateRetrievalResults,
  type RetrievalEvaluationCase,
  type RetrievalResult
} from '../../evaluation/retrieval.evaluator';

describe('Retrieval Evaluator', () => {
  const evaluationCases: RetrievalEvaluationCase[] = [
    {
      id: 'TEST-001',
      query: 'Find login documentation',
      relevantSources: ['login-api.md']
    },
    {
      id: 'TEST-002',
      query: 'Find registration documentation',
      relevantSources: ['registration.json']
    },
    {
      id: 'TEST-003',
      query: 'Find password reset documentation',
      relevantSources: []
    }
  ];

  it('should calculate Hit@1, Hit@K and MRR correctly', () => {
    const retrievedResults: RetrievalResult[][] = [
      [
        { source: 'login-api.md', score: 0.90 },
        { source: 'registration.json', score: 0.20 }
      ],
      [
        { source: 'login-api.md', score: 0.80 },
        { source: 'registration.json', score: 0.70 }
      ],
      []
    ];

    const result = evaluateRetrievalResults(
      evaluationCases,
      retrievedResults,
      3
    );

    assert.equal(result.hitAt1, 0.5);
    assert.equal(result.hitAtK, 1);

    // Reciprocal ranks: 1 and 1/2
    assert.equal(result.mrr, 0.75);

    assert.equal(result.noMatchCorrect, 1);
    assert.equal(result.noMatchAccuracy, 1);
  });

  it('should identify an incorrect top result', () => {
    const retrievedResults: RetrievalResult[][] = [
      [
        { source: 'registration.json', score: 0.90 },
        { source: 'login-api.md', score: 0.80 }
      ],
      [
        { source: 'registration.json', score: 0.90 }
      ],
      []
    ];

    const result = evaluateRetrievalResults(
      evaluationCases,
      retrievedResults,
      3
    );

    assert.equal(result.results[0].hitAt1, false);
    assert.equal(result.results[0].hitAtK, true);
    assert.equal(result.results[0].reciprocalRank, 0.5);
  });

  it('should reject mismatched evaluation input lengths', () => {
    assert.throws(
      () => evaluateRetrievalResults(
        evaluationCases,
        [],
        3
      ),
      /corresponding retrieval results/
    );
  });

  it('should reject an invalid topK value', () => {
    assert.throws(
      () => evaluateRetrievalResults(
        evaluationCases,
        [[], [], []],
        0
      ),
      /topK must be a positive integer/
    );
  });
});
