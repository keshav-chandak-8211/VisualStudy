"use client";

import { useState } from "react";
import Link from "next/link";
import {
  exampleById,
  exampleFacts,
  visualExamples,
} from "@/lib/visual/examples";
import { encodeFacts } from "@/lib/visual/encoding";
import { layout } from "@/lib/visual/layout";
import { VisualComposition } from "@/components/visual-composition";

export default function VisualDemoPage() {
  const [exampleId, setExampleId] = useState<string | null>(null);

  const example = exampleId ? exampleById(exampleId) : null;
  const facts = exampleId ? exampleFacts(exampleId) : undefined;

  const plan = example && facts ? encodeFacts(facts) : null;
  const composed = plan ? layout(plan) : null;

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm font-medium text-emerald-800">Visual Encoding Engine</p>
        <h1 className="mt-2 font-serif text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
          Demonstration: visual compositions
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-700 sm:text-base">
          The encoding engine selects a different visual structure depending on
          the type of information: concept maps for relationships, process
          diagrams for sequences, hierarchies for classifications, illustrations
          for labelled parts, timelines for sequences and relationship maps for
          connections. Exact CBSE terminology and source references are preserved.
        </p>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-3">
          Choose a demonstration
        </p>
        <div className="grid gap-2 sm:grid-cols-3 lg:grid-cols-4">
          {visualExamples.map((ex) => (
            <button
              key={ex.id}
              type="button"
              onClick={() => setExampleId(ex.id)}
              className={[
                "flex flex-col items-center gap-2 rounded-xl border px-3 py-4 text-sm font-medium transition-colors",
                exampleId === ex.id
                  ? "border-emerald-500 bg-emerald-50 text-emerald-900 shadow-sm"
                  : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50",
              ].join(" ")}
            >
              <div className="w-8 h-8 rounded-lg flex items-center justify-center mb-1 text-xs font-bold">
                {ex.structure === "concept-map"
                  ? "C"
                  : ex.structure === "process"
                    ? "P"
                    : ex.structure === "comparison"
                      ? "X"
                      : ex.structure === "hierarchy"
                        ? "H"
                        : ex.structure === "illustration"
                          ? "I"
                          : ex.structure === "timeline"
                            ? "T"
                            : "R"}
              </div>
              <p className="text-center leading-tight">{ex.chapter}</p>
              <p className="text-[10px] text-slate-500">{ex.subject}</p>
            </button>
          ))}
        </div>
      </div>

      {composed && example && (
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between gap-4 mb-4">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">
                {example.chapter}
              </h2>
              <p className="text-sm text-slate-600">{example.description}</p>
            </div>
            <Link
              href="/chapters"
              className="text-sm font-medium text-emerald-700 hover:underline"
            >
              ← Back to chapter library
            </Link>
          </div>
          <VisualComposition layout={composed} showSourceRefs />
        </div>
      )}

      {!exampleId && (
        <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center">
          <p className="text-sm text-slate-600">
            Select a demonstration above to see its visual composition.
          </p>
        </div>
      )}
    </div>
  );
}
