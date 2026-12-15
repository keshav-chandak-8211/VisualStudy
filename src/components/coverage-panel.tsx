"use client";

import { useState } from "react";
import { computeCoverage } from "@/lib/coverage";
import type { AIFact } from "@/lib/db";
import type { DiagramNodeData } from "@/lib/db";

interface CoveragePanelProps {
  facts: AIFact[];
  diagramNodes: DiagramNodeData[];
  onAddFact: (fact: Partial<AIFact>) => void;
}

const TYPE_LABELS: Record<string, string> = {
  definition: "Definition",
  terminology: "Terminology",
  fact: "Fact",
  example: "Example",
  concept: "Concept",
  relationship: "Relationship",
};

export function CoveragePanel({
  facts,
  diagramNodes,
  onAddFact,
}: CoveragePanelProps) {
  const report = computeCoverage(facts, diagramNodes);
  const [expandedType, setExpandedType] = useState<string | null>(null);

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5">
      <div className="flex items-center justify-between gap-3 mb-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">Coverage check</h2>
          <p className="text-xs text-slate-600">
            Facts from this chapter not yet represented in the diagram.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span
            className={`px-2.5 py-0.5 rounded text-[10px] font-semibold ${
              report.complete
                ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                : "bg-amber-50 text-amber-800 border border-amber-200"
            }`}
          >
            {report.complete
              ? "All facts represented"
              : `${report.coveragePercentage}% covered`}
          </span>
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between text-sm">
          <span className="text-slate-600">
            {report.representedFacts} of {report.totalFacts} facts represented
          </span>
          <span className="font-semibold text-slate-900">
            {report.coveragePercentage}%
          </span>
        </div>

        {report.complete ? (
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
            All extracted facts are represented in this diagram. Coverage is not
            guaranteed to be exhaustive — check against the source chapter.
          </div>
        ) : (
          <>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">
              Missing facts ({report.missingFacts.length})
            </p>
            <div className="space-y-2">
              {Object.entries(report.missingByType).map(([type, items]) => (
                <div key={type} className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                  <div className="flex items-center justify-between mb-2">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedType(
                          expandedType === type ? null : type
                        )
                      }
                      className="flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-slate-500 hover:text-slate-700"
                    >
                      {TYPE_LABELS[type] ?? type} ({items.length})
                      <span className="text-[10px]">
                        {expandedType === type ? "▲" : "▼"}
                      </span>
                    </button>
                  </div>
                  {expandedType === type && (
                    <ul className="space-y-1.5 text-sm text-slate-700">
                      {items.map((fact) => (
                        <li key={fact.id} className="flex items-center gap-2">
                          <span className="truncate text-slate-600">
                            {fact.text}
                          </span>
                          <span className="text-[10px] text-slate-400">
                            p. {fact.pageNumber}
                          </span>
                          <button
                            type="button"
                            onClick={() => onAddFact(fact)}
                            className="ml-auto shrink-0 rounded border border-slate-300 bg-white px-2 py-1 text-[10px] font-medium text-slate-700 hover:bg-slate-100"
                            title="Add to diagram"
                          >
                            Add
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>

            <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-700">
              Coverage is not guaranteed to be exhaustive. Some minor but
              testable details may still be missing from the diagram.
            </div>
          </>
        )}
      </div>
    </div>
  );
}
