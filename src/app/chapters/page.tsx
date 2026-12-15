"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { db, type Chapter } from "@/lib/db";
import { UploadDropzone } from "@/components/upload-dropzone";

export default function ChaptersPage() {
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    db.chapters
      .orderBy("createdAt")
      .reverse()
      .toArray()
      .then((rows) => setChapters(rows))
      .finally(() => setLoading(false));
  }, []);

  const handleChapterCreated = (chapter: Chapter) => {
    setChapters((prev) => [chapter, ...prev]);
  };

  if (loading) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-6">
        <p className="text-sm text-slate-600">Loading your chapter library…</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm font-medium text-emerald-800">My Chapters</p>
        <h1 className="mt-2 font-serif text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
          Your chapter library
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-700 sm:text-base">
          Import CBSE Science textbook chapters. Each chapter is extracted page by page
          and stored locally in your browser so you can return to it later.
        </p>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6">
        <UploadDropzone onChapterCreated={handleChapterCreated} />
      </div>

      <div>
        <h2 className="text-lg font-semibold text-slate-900">Imported chapters</h2>
        {chapters.length === 0 ? (
          <div className="mt-4 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center">
            <p className="text-sm text-slate-600">No chapters imported yet.</p>
          </div>
        ) : (
          <ul className="mt-4 divide-y divide-slate-200">
            {chapters.map((chapter) => (
              <li key={chapter.id} className="px-4 py-4">
                <Link href={`/chapters/${chapter.id}`}>
                  <div className="flex items-center gap-4">
                    <div className="shrink-0 rounded-lg border border-slate-200 bg-slate-50 p-3">
                    <svg className="h-6 w-6 text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                      <polyline points="14 2 14 8 20 8" />
                      <line x1="16" y1="13" x2="8" y2="13" />
                      <line x1="16" y1="17" x2="8" y2="17" />
                      <polyline points="10 9 9 9 8 9" />
                    </svg>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-slate-900 truncate">
                      {chapter.title}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      {chapter.fileName} • {chapter.totalPages} page{
                        chapter.totalPages !== 1 ? "s" : ""
                      }
                    </p>
                  </div>
                  <span className="text-xs font-medium text-emerald-700 bg-emerald-50 px-2 py-1 rounded">
                    {chapter.status}
                  </span>
                </div>
              </Link>
              </li>
            ))}
          </ul>
        )}
      </div>

      {chapters.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="text-lg font-semibold text-slate-900">Extraction summary</h2>
          <p className="mt-2 text-sm text-slate-600">
            All chapters are stored locally in your browser (IndexedDB). Nothing is uploaded to a server.
          </p>
        </div>
      )}
    </div>
  );
}
