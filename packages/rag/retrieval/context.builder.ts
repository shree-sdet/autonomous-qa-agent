
import type {
  RetrievedDocument
} from './document.retriever';

export interface RetrievedContext {
  context: string;
  sources: string[];
  totalDocuments: number;
}

export function buildContext(
  documents: RetrievedDocument[]
): RetrievedContext {

  if (documents.length === 0) {
    return {
      context: '',
      sources: [],
      totalDocuments: 0
    };
  }

  const sources = [
    ...new Set(documents.map(document => document.source))
  ];

  const context = documents
    .map((document, index) => {
      return `
DOCUMENT ${index + 1}

Source: ${document.source}
Feature: ${document.feature}
Relevance score: ${document.score}

Content:
${document.content}
`;
    })
    .join('\n-------------------------\n');

  return {
    context: context.trim(),
    sources,
    totalDocuments: documents.length
  };
}
