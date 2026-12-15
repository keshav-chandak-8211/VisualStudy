/**
 * M6 — Coverage checking.
 *
 * Tracks which extracted facts are represented in a diagram and identifies
 * missing facts, definitions, technical terms, examples and other potentially
 * omitted details. Never claims complete coverage is guaranteed.
 */

import type { AIFact } from "@/lib/db";
import type { DiagramNodeData } from "@/lib/db";

/**
 * Determines whether a fact is represented by any node in the diagram.
 * Matching is done on exact label text (case-insensitive, trimmed), since the
 * encoding engine preserves exact textbook terminology.
 */
function isFactRepresented(
  fact: AIFact,
  nodes: DiagramNodeData[]
): boolean {
  const normalized = fact.text.trim().toLowerCase();
  return nodes.some(
    (n) => n.label.trim().toLowerCase() === normalized
  );
}

export interface CoverageReport {
  totalFacts: number;
  representedFacts: number;
  missingFacts: AIFact[];
  coveragePercentage: number;
  missingByType: Record<string, AIFact[]>;
  complete: boolean;
}

/**
 * Compare extracted facts against diagram nodes and produce a coverage report.
 * The report is deliberately honest: missing facts are listed, and coverage is
 * never claimed to be complete unless every fact is represented.
 */
export function computeCoverage(
  facts: AIFact[],
  nodes: DiagramNodeData[]
): CoverageReport {
  const missingFacts: AIFact[] = [];
  const missingByType: Record<string, AIFact[]> = {};

  for (const fact of facts) {
    if (!isFactRepresented(fact, nodes)) {
      missingFacts.push(fact);
      const bucket = missingByType[fact.type] ?? [];
      bucket.push(fact);
      missingByType[fact.type] = bucket;
    }
  }

  const representedFacts = facts.length - missingFacts.length;
  const coveragePercentage =
    facts.length === 0
      ? 0
      : Math.round((representedFacts / facts.length) * 100);

  return {
    totalFacts: facts.length,
    representedFacts,
    missingFacts,
    coveragePercentage,
    missingByType,
    complete: missingFacts.length === 0,
  };
}
