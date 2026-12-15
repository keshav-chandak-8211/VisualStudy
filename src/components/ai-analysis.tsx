"use client";

import { useEffect, useState } from "react";
import {
  saveAnalysis,
  getAnalysis,
  type Analysis,
  type AIFactType,
  type AIProviderKind,
} from "@/lib/db";

type AIFactGroup = Record<
  string,
  Array<{ text: string; page: number; section?: string }>
>;

interface AIAnalysisProps {
  chapterId: string;
  title: string;
  pages: Array<{ pageNumber: number; textContent: string }>;
}

export function AIAnalysis({ chapterId, title, pages }: AIAnalysisProps) {
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    getAnalysis(chapterId).then((existing) => {
      if (!cancelled) setAnalysis(existing ?? null);
    });
    return () => {
      cancelled = true;
    };
  }, [chapterId]);

  const handleAnalyze = async () => {
    setError(null);
    setLoading(true);
    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chapterId, title, pages }),
      });

      if (!response.ok) {
        const body = (await response.json()) as { error?: string };
        throw new Error(body.error ?? "Analysis failed");
      }

      const data = (await response.json()) as {
        provider: string;
        isMock: boolean;
        facts: Array<{
          type: string;
          text: string;
          pageNumber: number;
          sectionReference?: string;
          sourceText?: string;
        }>;
      };

      const analysisInput = {
        chapterId,
        provider: (data.isMock ? "mock" : "real") as AIProviderKind,
        facts: data.facts.map((f) => ({
          id: `${chapterId}-${f.pageNumber}-${f.text.slice(0, 20)}`,
          type: f.type as AIFactType,
          text: f.text,
          pageNumber: f.pageNumber,
          sectionReference: f.sectionReference,
          sourceText: f.sourceText,
        })),
      };

      const saved = await saveAnalysis(analysisInput);
      setAnalysis(saved);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Analysis failed");
    } finally {
      setLoading(false);
    }
  };

  const groupFacts = (facts: Analysis["facts"]): AIFactGroup => {
    const groups: AIFactGroup = {};
    for (const fact of facts) {
      (groups[fact.type] ??= []).push({
        text: fact.text,
        page: fact.pageNumber,
        section: fact.sectionReference,
      });
    }
    return groups;
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">AI content analysis</h2>
          <p className="text-xs text-slate-600">
            Topics, definitions, terminology, facts and relationships extracted
            from this chapter, each linked to its source page.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {analysis && (
            <span
              className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                analysis.provider === "mock"
                  ? "bg-amber-50 text-amber-800 border border-amber-200"
                  : "bg-emerald-50 text-emerald-800 border border-emerald-200"
              }`}
            >
              {analysis.provider === "mock"
                ? "MOCK AI — not real model output"
                : "Real AI provider"}
            </span>
          )}
          <button
            type="button"
            disabled={loading}
            onClick={handleAnalyze}
            className={[
              "inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-sm",
              "hover:bg-slate-50 disabled:opacity-60 disabled:cursor-not-allowed",
            ].join(" ")}
          >
            {loading ? "Analyzing…" : "Analyze chapter with AI"}
          </button>
        </div>
      </div>

      {analysis && analysis.facts.length > 0 && (
        <div className="space-y-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">
            Extracted facts ({analysis.facts.length})
          </p>
          <div className="grid gap-2 sm:grid-cols-2">
            {Object.entries(groupFacts(analysis.facts)).map(([type, items]) => (
              <div key={type} className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 mb-2">
                  {type}
                </p>
                <ul className="space-y-1.5 text-sm text-slate-700">
                  {items.map((item, index) => (
                    <li key={index} className="leading-relaxed">
                      {item.text}
                      <span className="text-xs text-slate-500">
                        &nbsp;(p. {item.page}{item.section ? ", " + item.section : ""})
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      )}

      {!analysis && !loading && !error && pages.length > 0 && (
        <p className="text-xs text-slate-500">
          No AI analysis yet. Run analysis to extract topics, definitions,
          terminology and relationships from this chapter.
        </p>
      )}

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          Analysis failed: {error}
        </div>
      )}

      <p className="text-[11px] text-slate-400">
        Running AI analysis sends this chapter&rsquo;s extracted text to the
        configured AI provider. Analysis results are stored locally in your
        browser. Original extracted text is preserved separately.
      </p>
    </div>
  );
}
