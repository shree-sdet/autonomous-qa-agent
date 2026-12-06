
export interface RetrievalEvaluationCase {
  id: string;
  query: string;
  relevantSources: string[];
}

export interface RetrievalResult {
  source: string;
  score: number;
}

export interface RetrievalEvaluationResult {
  caseId: string;
  query: string;
  expectedSources: string[];
  retrievedDocuments: RetrievalResult[];
  hitAt1: boolean | null;
  hitAtK: boolean | null;
  reciprocalRank: number | null;
  noMatchCorrect: boolean | null;
}

export interface RetrievalEvaluationSummary {
  totalCases: number;
  relevantCases: number;
  noMatchCases: number;
  hitAt1: number;
  hitAtK: number;
  mrr: number;
  noMatchCorrect: number;
  noMatchAccuracy: number | null;
  results: RetrievalEvaluationResult[];
}

export function evaluateRetrievalResults(
  evaluationCases: RetrievalEvaluationCase[],
  retrievedResults: RetrievalResult[][],
  topK: number
): RetrievalEvaluationSummary {

  if (topK <= 0 || !Number.isInteger(topK)) {
    throw new Error('topK must be a positive integer.');
  }

  if (evaluationCases.length !== retrievedResults.length) {
    throw new Error(
      'Each evaluation case must have corresponding retrieval results.'
    );
  }

  const results: RetrievalEvaluationResult[] =
    evaluationCases.map((testCase, index) => {

      const documents = retrievedResults[index];

      const expectedSources = testCase.relevantSources;

      // No relevant source is expected for this query.
      if (expectedSources.length === 0) {
        return {
          caseId: testCase.id,
          query: testCase.query,
          expectedSources,
          retrievedDocuments: documents,
          hitAt1: null,
          hitAtK: null,
          reciprocalRank: null,
          noMatchCorrect: documents.length === 0
        };
      }

      const rankedDocuments = documents.slice(0, topK);

      const relevantRank = rankedDocuments.findIndex(
        document => expectedSources.includes(document.source)
      );

      return {
        caseId: testCase.id,
        query: testCase.query,
        expectedSources,
        retrievedDocuments: rankedDocuments,
        hitAt1: relevantRank === 0,
        hitAtK: relevantRank >= 0,
        reciprocalRank:
          relevantRank >= 0 ? 1 / (relevantRank + 1) : 0,
        noMatchCorrect: null
      };
    });

  const relevantResults = results.filter(
    result => result.hitAt1 !== null
  );

  const noMatchResults = results.filter(
    result => result.noMatchCorrect !== null
  );

  const hitAt1Count = relevantResults.filter(
    result => result.hitAt1
  ).length;

  const hitAtKCount = relevantResults.filter(
    result => result.hitAtK
  ).length;

  const mrrTotal = relevantResults.reduce(
    (total, result) => total + (result.reciprocalRank ?? 0),
    0
  );

  const noMatchCorrectCount = noMatchResults.filter(
    result => result.noMatchCorrect
  ).length;

  return {
    totalCases: evaluationCases.length,
    relevantCases: relevantResults.length,
    noMatchCases: noMatchResults.length,
    hitAt1: relevantResults.length
      ? hitAt1Count / relevantResults.length
      : 0,
    hitAtK: relevantResults.length
      ? hitAtKCount / relevantResults.length
      : 0,
    mrr: relevantResults.length
      ? mrrTotal / relevantResults.length
      : 0,
    noMatchCorrect: noMatchCorrectCount,
    noMatchAccuracy: noMatchResults.length
      ? noMatchCorrectCount / noMatchResults.length
      : null,
    results
  };
}
