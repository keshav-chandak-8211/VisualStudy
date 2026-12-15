"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { db, type Analysis, type AIFact, type Chapter } from "@/lib/db";
import Link from "next/link";

export default function ForgottenConceptsPage() {
  const params = useParams<{ id: string }>();
  const chapterId = params.id ?? "";

  const [chapter, setChapter] = useState<Chapter | null>(null);
  const [forgotten, setForgotten] = useState<
    Array<{
      id: string;
      topic: string;
      expectedAnswer: string;
      sourceRef: string;
      timesPractised: number;
      lastPractised: string | null;
      timesFailed: number;
      lastFailed: string | null;
    }>
  >([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    // Fetch chapter data
    db.chapters.get(chapterId).then((c) => {
      if (!cancelled && c) {
        setChapter(c);
      }
    });

    // Fetch analyses to extract facts that might be forgotten
    db.analyses.where("chapterId").equals(chapterId).toArray().then((a) => {
      if (!cancelled) {
        // Build forgotten concepts from analysis facts that have types like concept or terminology
        const concepts: typeof forgotten = [];
        for (const analysis of a) {
          for (const fact of analysis.facts) {
            if (
              fact.type === "concept" ||
              fact.type === "terminology"
            ) {
              // Check if already in forgotten list
              const existing = forgotten.find(
                (f) => f.topic === fact.text
              );
              if (!existing) {
                concepts.push({
                  id: `${fact.id}-forgotten`,
                  topic: fact.text,
                  expectedAnswer: fact.text,
                  sourceRef: `p. ${fact.pageNumber}${
                    fact.sectionReference ? ` · ${fact.sectionReference}` : ""
                  }`,
                  timesPractised: 0,
                  lastPractised: null,
                  timesFailed: 0,
                  lastFailed: null,
                });
              }
            }
          }
        }
        if (!cancelled) {
          setForgotten(concepts);
        }
      }
    });

    return () => {
      cancelled = true;
    };
  }, [chapterId]);

  if (loading) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-6">
        <p className="text-sm text-slate-600">Loading forgotten concepts…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
        <p>Error loading forgotten concepts: {error}</p>
      </div>
    );
  }

  if (!chapter || forgotten.length === 0) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-6">
        <p className="text-sm text-slate-600">
          No forgotten concepts yet. Keep practising with recall mode to identify
          concepts that need revision.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-800 bg-slate-900 p-6">
        <h2 className="text-lg font-semibold text-slate-100">
          Forgotten Concepts
        </h2>
        <p className="text-sm text-slate-400">
          Concepts you struggled to recall from {chapter?.title || ""}.
        </p>
      </div>

      {forgotten.map((item) => (
        <div
          key={item.id}
          className="rounded-xl border border-emerald-200 bg-emerald-50 p-5"
        >
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded bg-emerald-500 flex items-center justify-center text-sm text-emerald-100">
              {item.topic.length > 3 ? item.topic[0].toUpperCase() : "?"}
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-medium text-emerald-800">{item.topic}</p>
              <p className="text-[10px] text-slate-500">
                Expected: {item.expectedAnswer}
              </p>
              <p className="text-[10px] text-slate-500">
                Source: {item.sourceRef}
              </p>
            </div>
          </div>

          <div className="mt-3 pt-3 border-t border-emerald-100">
            <p className="text-xs text-slate-400">
              Practised: {item.timesPractised}
            </p>
            <p className="text-[10px] text-slate-500">
              Last: {item.lastPractised || "never"}
            </p>
            <p className="text-xs text-slate-400">Failed: {item.timesFailed}</p>
            <p className="text-[10px] text-slate-500">
              Last failed: {item.lastFailed || "never"}
            </p>
          </div>
        </div>
      ))}

      <div className="pt-4 border-t border-slate-700">
        <p className="text-xs text-slate-500">
          Practise these concepts using the recall mode in the diagram editor.
        </p>
        <Link
          href={`/chapters/${chapterId}/diagram`}
          className="mt-3 inline-flex items-center gap-2 rounded-xl border border-emerald-600 bg-emerald-50 px-4 py-2 text-sm font-medium text-emerald-400 hover:bg-emerald-100">
          <span>Practise these concepts</span>
          <svg
            className="h-4 w-4"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden="true"
          >
            <path d="M5 12h14M12 5l7 7-7 7" />
          </svg>
        </Link>
      </div>
    </div>
  );
}