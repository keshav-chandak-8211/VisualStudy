"use client";

import { useEffect, useState, useRef } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { db, type Chapter, type Analysis, type Diagram, type Page } from "@/lib/db";
import { computeChapterOverview } from "@/lib/db";

export default function ChapterOverviewPage() {
  const params = useParams<{ id: string }>();
  const chapterId = params.id ?? "";

  const [chapter, setChapter] = useState<Chapter | null>(null);
  const [analyses, setAnalyses] = useState<Analysis[]>([]);
  const [diagrams, setDiagrams] = useState<Diagram[]>([]);
  const [pages, setPages] = useState<Page[]>([]);
  const [overview, setOverview] = useState<{
    topicCount: number;
    definitionCount: number;
    factCount: number;
    diagramCount: number;
    recalledTopics: string[];
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const overviewRef = useRef<{
    topicCount: number;
    definitionCount: number;
    factCount: number;
    diagramCount: number;
    recalledTopics: string[];
  } | null>(null);

  useEffect(() => {
    // Fetch chapter data
    db.chapters.get(chapterId).then((c) => {
      if (c) {
        setChapter(c);
      }
    });

    // Fetch analyses for this chapter
    db.analyses.where("chapterId").equals(chapterId).toArray().then((a) => {
      setAnalyses(a);
    });

    // Fetch diagrams for this chapter
    db.diagrams.where("chapterId").equals(chapterId).toArray().then((d) => {
      setDiagrams(d);
    });

    // Fetch all pages for this chapter
    db.pages.where("chapterId").equals(chapterId).toArray().then((p) => {
      setPages(p);
    });
  }, [chapterId]);

  // Compute overview outside effect to avoid setState-in-effect
  useEffect(() => {
    if (chapter && analyses.length > 0 && diagrams.length >= 0 && pages.length > 0) {
      const result = computeChapterOverview(chapterId, analyses, diagrams, pages);
      overviewRef.current = result;
      setOverview(overviewRef.current);
    }
  }, [chapterId]);

  if (loading) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-6">
        <p className="text-sm text-slate-600">Loading chapter overview…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
        <p>Error loading chapter overview: {error}</p>
      </div>
    );
  }

  if (!chapter || !overview) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-6">
        <p className="text-sm text-slate-600">
          No chapter overview available. Import a chapter and run AI analysis.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-800 bg-slate-900 p-6">
        <h2 className="text-lg font-semibold text-slate-100">
          {chapter.title} — Overview
        </h2>
        <p className="text-sm text-slate-400">
          {chapter.subject || ""} · {chapter.totalPages} pages
        </p>
      </div>

      {/* Statistics cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500 mb-1">
            Topics
          </p>
          <p className="text-3xl font-semibold text-emerald-400">{overview.topicCount}</p>
        </div>
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500 mb-1">
            Definitions
          </p>
          <p className="text-3xl font-semibold text-emerald-400">{overview.definitionCount}</p>
        </div>
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500 mb-1">
            Facts
          </p>
          <p className="text-3xl font-semibold text-emerald-400">{overview.factCount}</p>
        </div>
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500 mb-1">
            Diagrams
          </p>
          <p className="text-3xl font-semibold text-emerald-400">{overview.diagramCount}</p>
        </div>
      </div>

      {/* Recall progress section */}
      {overview.recalledTopics.length > 0 && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-6">
          <h3 className="text-sm font-medium text-emerald-800 mb-3">
            Recently Practised Topics
          </h3>
          <ul className="space-y-2 text-sm text-slate-300">
            {overview.recalledTopics.map((topic) => (
              <li key={topic} className="leading-relaxed">
                <span className="font-medium">{topic}</span>
                <span className="text-[10px] text-slate-500">· needs revision</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Actions */}
      <div className="pt-4 border-t border-slate-700">
        <div className="flex gap-2">
          <Link
            href="/chapters"
            className="flex-1 rounded-xl border border-slate-700 bg-slate-800 px-4 py-2 text-sm font-medium text-slate-200 hover:bg-slate-700">
            Back to chapters
          </Link>
          {chapter?.diagramCount && (
            <Link
              href={`/chapters/${chapter.id}/diagram`}
              className="flex-1 rounded-xl border border-emerald-600 bg-emerald-50 px-4 py-2 text-sm font-medium text-emerald-400 hover:bg-emerald-100">
              Open diagram editor
            </Link>
          )}
        </div>
        <p className="mt-2 text-xs text-slate-500">
          All data stored locally in browser IndexedDB. Nothing is uploaded.
        </p>
      </div>
    </div>
  );
}