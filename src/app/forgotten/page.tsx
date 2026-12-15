"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { db, type Chapter, type RecallAttempt } from "@/lib/db";

type ForgottenItem = {
  chapter: Chapter;
  attempt: RecallAttempt;
  failures: number;
};

export default function ForgottenConceptsPage() {
  const [items, setItems] = useState<ForgottenItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    Promise.all([db.chapters.toArray(), db.recallAttempts.toArray()])
      .then(([chapters, attempts]) => {
        if (cancelled) return;
        const chapterById = new Map(chapters.map((chapter) => [chapter.id, chapter]));
        const failures = attempts.filter((attempt) => !attempt.correct);
        const grouped = new Map<string, RecallAttempt[]>();
        for (const attempt of failures) {
          const list = grouped.get(attempt.factId) ?? [];
          list.push(attempt);
          grouped.set(attempt.factId, list);
        }
        const result: ForgottenItem[] = [];
        for (const [factId, records] of grouped) {
          const latest = records.sort((a, b) => b.attemptedAt.getTime() - a.attemptedAt.getTime())[0];
          const chapter = chapterById.get(latest.chapterId);
          if (chapter) result.push({ chapter, attempt: latest, failures: records.length });
        }
        setItems(result.sort((a, b) => b.attempt.attemptedAt.getTime() - a.attempt.attemptedAt.getTime()));
      })
      .catch(() => setError("Could not load your recall history from local storage."))
      .finally(() => setLoading(false));
    return () => { cancelled = true; };
  }, []);

  if (loading) return <p className="text-sm text-slate-600">Loading concepts to revisit…</p>;

  return (
    <div className="space-y-6">
      <header>
        <p className="text-sm font-medium text-emerald-700">Revision</p>
        <h1 className="mt-2 font-serif text-3xl font-semibold tracking-tight text-slate-900">Concepts to revisit</h1>
        <p className="mt-3 max-w-2xl text-sm text-slate-700">This page is built from actual incorrect recall attempts saved in this browser. It does not label every chapter fact as forgotten.</p>
      </header>
      {error && <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</p>}
      {!error && items.length === 0 && (
        <section className="rounded-2xl border border-slate-200 bg-white p-6">
          <p className="font-semibold text-slate-900">Nothing to revisit yet</p>
          <p className="mt-2 text-sm text-slate-600">When a recall answer is incorrect, it will appear here with its chapter and source reference.</p>
          <Link href="/recall" className="mt-4 inline-flex rounded-xl bg-emerald-700 px-4 py-2 text-sm font-semibold text-white">Start recall practice</Link>
        </section>
      )}
      <div className="space-y-3">
        {items.map(({ chapter, attempt, failures }) => (
          <article key={attempt.factId} className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-amber-700">{attempt.factType} · page {attempt.pageNumber}</p>
                <h2 className="mt-2 font-medium text-slate-900">{attempt.factText}</h2>
                <p className="mt-2 text-xs text-slate-500">{chapter.title} · {failures} incorrect attempt{failures === 1 ? "" : "s"}</p>
              </div>
              <Link href={`/chapters/${chapter.id}`} className="text-sm font-semibold text-emerald-700 underline">Open chapter</Link>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
