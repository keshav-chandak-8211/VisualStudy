"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { db, type Chapter, type Analysis, type Diagram, type Page, computeChapterOverview } from "@/lib/db";

type ChapterOverview = {
  chapter: Chapter;
  stats: ReturnType<typeof computeChapterOverview>;
};

export default function ChapterOverviewPage() {
  const [items, setItems] = useState<ChapterOverview[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      db.chapters.orderBy("createdAt").reverse().toArray(),
      db.analyses.toArray(),
      db.diagrams.toArray(),
      db.pages.toArray(),
    ])
      .then(([chapters, analyses, diagrams, pages]: [Chapter[], Analysis[], Diagram[], Page[]]) => {
        if (cancelled) return;
        const rows = chapters.map((chapter) => ({
          chapter,
          stats: computeChapterOverview(
            chapter.id,
            analyses.filter((analysis) => analysis.chapterId === chapter.id),
            diagrams.filter((diagram) => diagram.chapterId === chapter.id),
            pages.filter((page) => page.chapterId === chapter.id)
          ),
        }));
        setItems(rows);
      })
      .catch((cause) => {
        if (!cancelled) setError(cause instanceof Error ? cause.message : "Could not load chapter overview.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, []);

  if (loading) return <p className="text-sm text-slate-600">Loading chapter overview…</p>;

  return (
    <div className="space-y-6">
      <header>
        <p className="text-sm font-medium text-emerald-700">Overview</p>
        <h1 className="mt-2 font-serif text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">Your learning dashboard</h1>
        <p className="mt-3 max-w-2xl text-sm text-slate-700">A summary of imported chapters, extracted facts and saved diagrams.</p>
      </header>
      {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</p>}
      {!error && items.length === 0 && (
        <section className="rounded-2xl border border-slate-200 bg-white p-6">
          <p className="font-semibold text-slate-900">No chapters imported yet</p>
          <p className="mt-2 text-sm text-slate-600">Import a textbook PDF to see its learning statistics here.</p>
          <Link href="/chapters" className="mt-4 inline-flex rounded-xl bg-emerald-700 px-4 py-2 text-sm font-semibold text-white">Import a chapter</Link>
        </section>
      )}
      <div className="grid gap-4 md:grid-cols-2">
        {items.map(({ chapter, stats }) => (
          <article key={chapter.id} className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-semibold text-slate-900">{chapter.title}</h2>
                <p className="mt-1 text-xs text-slate-500">{chapter.subject} · {chapter.totalPages} pages</p>
              </div>
              <span className="rounded-full bg-emerald-50 px-2 py-1 text-xs font-medium text-emerald-800">{chapter.status}</span>
            </div>
            <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
              <div><p className="text-xs text-slate-500">Topics</p><p className="text-2xl font-semibold text-slate-900">{stats.topicCount}</p></div>
              <div><p className="text-xs text-slate-500">Definitions</p><p className="text-2xl font-semibold text-slate-900">{stats.definitionCount}</p></div>
              <div><p className="text-xs text-slate-500">Facts</p><p className="text-2xl font-semibold text-slate-900">{stats.factCount}</p></div>
              <div><p className="text-xs text-slate-500">Diagrams</p><p className="text-2xl font-semibold text-slate-900">{stats.diagramCount}</p></div>
            </div>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link href={`/chapters/${chapter.id}`} className="text-sm font-semibold text-emerald-700 underline">Open chapter</Link>
              {stats.diagramCount > 0 && <Link href={`/chapters/${chapter.id}/diagram`} className="text-sm font-semibold text-emerald-700 underline">Open diagram</Link>}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
