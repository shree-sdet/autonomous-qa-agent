
import { analyzeRequirement } from '../llm/requirement.analyzer';
import { generateTestCases } from '../llm/testcase.generator';
import { regressionBaseline } from '../evaluations/regression.baseline';
import { executeRepeatabilityTest } from '../evaluations/repeatability';
import type {
  RequirementAnalysis,
  TestCaseResponse
} from '../schemas/requirement_testcase.schema';

import {
  evaluateTestCases,
  type EvaluationResult,
  type RegressionMetrics,
  compareRegressionMetrics
} from '../evaluations/testcase.evaluator';

import { goldenDataset } from '../evaluations/golden.dataset';

import {
  retrieveDocuments
} from '../rag/retrieval/document.retriever';
import type {
  RetrievedDocument
} from '../rag/retrieval/document.retriever';

import {
  buildContext
} from '../rag/retrieval/context.builder';

export interface QAPipelineOptions {
  useRag?: boolean;
}

export interface QAPipelineDependencies {
  analyzeRequirement: typeof analyzeRequirement;
  retrieveDocuments: typeof retrieveDocuments;
  generateTestCases: typeof generateTestCases;
  evaluateTestCases: typeof evaluateTestCases;
}

const defaultDependencies: QAPipelineDependencies = {
  analyzeRequirement,
  retrieveDocuments,
  generateTestCases,
  evaluateTestCases
};

// ==========================================
// 1. Pipeline Result Type
// ==========================================

export type QAPipelineResult = {
  status: 'completed' | 'needs_clarification';

  requirementAnalysis: RequirementAnalysis;

  testCases: TestCaseResponse | null;

  evaluation: EvaluationResult | null;
  rag: {
    enabled: boolean;
    totalDocuments: number;
    sources: string[];
    results: {
      source: string;
      feature: string;
      score: number;
    }[];
  };
};

// ==========================================
// 2. Main QA Pipeline
// ==========================================


export async function runQAPipeline(
  userRequirement: string,
  options: QAPipelineOptions = {},
  dependencies: QAPipelineDependencies = defaultDependencies
): Promise<QAPipelineResult> {

  if (!userRequirement.trim()) {
    throw new Error(
      'Please provide a software requirement.'
    );
  }

  const useRag = options.useRag ?? false;

  // Step 1: Analyze the requirement
  const requirementAnalysis =
    await dependencies.analyzeRequirement(userRequirement);

  // Step 2: Check whether clarification is required
  if (
    requirementAnalysis.needsClarification ||
    requirementAnalysis.requirements.length === 0
  ) {
    return {
      status: 'needs_clarification',
      requirementAnalysis,
      testCases: null,
      evaluation: null,
      rag: {
        enabled: false,
        totalDocuments: 0,
        sources: [],
        results: []
      }
    };
  }

  // Step 3: Retrieve supporting documentation when enabled
  let retrievedContext;
  let retrievedDocuments: RetrievedDocument[] = [];

  if (useRag) {
    console.log('\nRetrieving relevant documentation...');

    retrievedDocuments = await dependencies.retrieveDocuments(
      userRequirement,
      {
        topK: 3,
        scoreThreshold: 0
      }
    );

    retrievedContext = buildContext(retrievedDocuments);

    console.log(
      `Retrieved ${retrievedContext.totalDocuments} documents.`
    );
  }

  // Step 4: Generate test cases
  const testCases = await dependencies.generateTestCases(
    requirementAnalysis,
    retrievedContext
  );

  // Step 5: Evaluate generated test cases
  const evaluation = await dependencies.evaluateTestCases({
    requirementAnalysis,
    testCases
  });

  // Step 6: Return the complete QA result
  return {
    status: 'completed',
    requirementAnalysis,
    testCases,
    evaluation,
    rag: {
      enabled: useRag,
      totalDocuments: retrievedContext?.totalDocuments ?? 0,
      sources: retrievedContext?.sources ?? [],
      results: retrievedDocuments.map(document => ({
        source: document.source,
        feature: document.feature,
        score: document.score
      }))
    }
  };
}




export async function runGoldenDatasetRegression() {
  const results: {
    exampleId: string;
    feature: string;
    qualityStatus: 'PASS' | 'FAIL';
    regressionStatus: 'PASS' | 'FAIL';
    metrics: RegressionMetrics;
    comparisons: {
      metric: string;
      baseline: number;
      current: number;
      difference: number;
      passed: boolean;
    }[];
  }[] = [];

  // Run examples sequentially to avoid concurrent LLM requests.
  for (const example of goldenDataset) {
    console.log(`\nRunning regression: ${example.id}`);

    const result = await runQAPipeline(
      example.inputRequirement
    );

    if (result.status !== 'completed' || !result.evaluation) {
      throw new Error(
        `Regression failed to execute for ${example.id}`
      );
    }

    const evaluation = result.evaluation;

    // Collect current evaluation metrics.
    const metrics: RegressionMetrics = {
      requirementCoverage: evaluation.coveragePercentage,
      acceptanceCriteriaCoverage:
        evaluation.acceptanceCriteriaCoveragePercentage,
      scenarioQuality: evaluation.scenarioQualityPercentage
    };

    // Get the saved baseline for this example.
    const baseline = regressionBaseline[example.id];

    if (!baseline) {
      throw new Error(
        `Baseline not found for ${example.id}`
      );
    }

    // Compare current metrics against the saved baseline.
    const regression = compareRegressionMetrics(
      baseline,
      metrics
    );

    results.push({
      exampleId: example.id,
      feature: result.requirementAnalysis.feature,
      qualityStatus: evaluation.qualityStatus,
      regressionStatus: regression.status,
      metrics,
      comparisons: regression.comparisons
    });
  }

  return results;
}


export async function runRepeatabilityTest(
  exampleId: string,
  repetitions: number = 2
) {
  const example = goldenDataset.find(
    (item) => item.id === exampleId
  );

  if (!example) {
    throw new Error(`Golden Dataset example not found: ${exampleId}`);
  }

  const report = await executeRepeatabilityTest(
    example.inputRequirement,
    repetitions,
    runQAPipeline
  );

  return {
    exampleId,
    runs: report.runs
  };
}
