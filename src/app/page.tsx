"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { db, type Chapter } from "@/lib/db";
import { ChapterList, type ChapterListItem } from "@/components/chapter-list";
import { PrimaryButton } from "@/components/primary-button";
import Link from "next/link";

export default function HomePage() {
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Fetch all chapters from IndexedDB
    db.chapters
      .orderBy("createdAt")
      .reverse()
      .toArray()
      .then((rows) => {
        setChapters(rows);
        setLoading(false);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : "Failed to load chapters");
        setLoading(false);
      });
  }, []);

  if (loading) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-6">
        <p className="text-sm text-slate-600">Loading your chapter library…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
        <p>Error loading chapter library: {error}</p>
      </div>
    );
  }

  // Chapters are already sorted by createdAt reverse from the DB query

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <div className="border-b border-slate-700/50 bg-slate-950/80 p-4">
        <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-400">
          CBSE Class 10 Science • Local-first learning workspace
        </div>

        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <h1 className="font-serif text-4xl font-semibold tracking-tight text-slate-100 sm:text-5xl">
              VisualStudy
            </h1>
            <p className="mt-4 text-base leading-relaxed text-slate-200 sm:text-lg">
              VisualStudy turns textbook content into distinctive visual learning experiences you can mentally reconstruct and recall. It is designed to preserve exact terms, important details, and the relationships between ideas.
            </p>
          </div>

          <div className="flex flex-col lg:flex-row lg:items-center gap-2">
            <Link
              href="/chapters"
              className="rounded-xl border border-emerald-600 bg-emerald-50 px-4 py-2 text-sm font-medium text-emerald-400 hover:bg-emerald-100">
              Import Chapter
            </Link>
            {chapters.length > 0 && (
              <Link
                href="/chapters"
                className="rounded-xl border border-slate-700 bg-slate-800 px-3 py-1.5 text-sm font-medium text-slate-200 hover:bg-slate-700">
                {chapters.length} chapter{chapters.length !== 1 ? "s" : ""}
              </Link>
            )}
          </div>
        </div>
      </div>

      <section className="grid gap-4 lg:grid-cols-3 pt-6">
        {/* Stats section */}
        <div className="lg:col-span-2">
          <div className="rounded-2xl border border-slate-600 bg-slate-950 p-6">
            <p className="text-sm font-medium uppercase tracking-wider text-slate-400 mb-2">Your chapters</p>
            {chapters.length === 0 ? (
              <p className="text-sm text-slate-400">
                No chapters imported yet.{" "}
                <Link
                  href="/chapters"
                  className="font-medium text-emerald-400 hover:text-emerald-300">
                  Import your first chapter
                </Link>
              </p>
            ) : (
              <div className="grid grid-cols-2 gap-4 my-4">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wider text-slate-400">Total</p>
                  <p className="text-2xl font-semibold text-emerald-400">{chapters.length}</p>
                </div>
                <div>
                  <p className="text-xs font-medium uppercase tracking-wider text-slate-400">Newest</p>
                  <p className="text-2xl font-semibold text-slate-200">{chapters[0]?.title || ""}</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      <div className="pt-6">
        <div className="rounded-2xl border border-slate-600 bg-slate-950 p-5">
          <h3 className="text-sm font-medium uppercase tracking-wider text-slate-400 mb-3">Quick access</h3>
          <nav className="space-y-2">
            <Link
              href="/chapters"
              className="flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-sm font-medium text-slate-200 hover:bg-slate-700">
              <svg
                className="h-4 w-4 text-slate-400"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                aria-hidden="true"
              >
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <polyline points="14 2 14 8 20 8" />
                <line x1="16" y1="13" x2="8" y2="13" />
                <line x1="16" y1="17" x2="8" y2="17" />
                <polyline points="10 9 9 9 8 9" />
              </svg>
              Chapters
            </Link>
            <Link
              href="/visual"
              className="flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-sm font-medium text-slate-200 hover:bg-slate-700">
              <svg
                className="h-4 w-4 text-slate-400"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                aria-hidden="true"
              >
                <path d="M12 19l9 9l9-9m0-18l9 9l9-9" />
              </svg>
              Visual
            </Link>
            <Link
              href="/recall"
              className="flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-sm font-medium text-slate-200 hover:bg-slate-700">
              <svg
                className="h-4 w-4 text-slate-400"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                aria-hidden="true"
              >
                <circle cx="12" cy="12" r="10" />
                <path d="M8 14l2-7 7-2-7-2m2-3h8m0-8v8" />
              </svg>
              Recall
            </Link>
            <Link
              href="/settings"
              className="flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-sm font-medium text-slate-200 hover:bg-slate-700">
              <svg
                className="h-4 w-4 text-slate-400"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                aria-hidden="true"
              >
                <circle cx="12" cy="12" r="10" />
                <path d="M9 18v6m-5-3h10m-7 4h14a2 2 0 0 1 2 2v-6a2 2 0 0 1-2-2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2m8-4h.01M15 3a2 2 0 0 1 2 2v9m0-3a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 1-2 2m8-4h.01" />
              </svg>
              Settings
            </Link>
          </nav>
        </div>
      </div>
    </div>
  );
}