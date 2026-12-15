"use client";

// This route depends on URL parameters and client-side IndexedDB data, so it
// is rendered on demand rather than statically prerendered at build time.
export const dynamic = "force-dynamic";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { db, type Chapter, type Page, computeStats } from "@/lib/db";
import { AIAnalysis } from "@/components/ai-analysis";

export default function ChapterReaderPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const chapterId = params.id ?? "";

  const [chapter, setChapter] = useState<Chapter | null>(null);
  const [pages, setPages] = useState<Page[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(false);

  useEffect(() => {
    let cancelled = false;
    db.chapters
      .get(chapterId)
      .then((c) => {
        if (!cancelled) setChapter(c ?? null);
      });
    db.pages
      .where("chapterId")
      .equals(chapterId)
      .sortBy("pageNumber")
      .then((p) => {
        if (!cancelled) setPages(p);
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [chapterId]);

  const handleDelete = async () => {
    if (!chapter) return;
    if (!window.confirm(`Delete "${chapter.title}" and all its pages?`)) return;
    setDeleting(true);
    try {
      await db.pages.where("chapterId").equals(chapterId).delete();
      await db.chapters.delete(chapterId);
      router.push("/chapters");
    } catch (err) {
      setDeleting(false);
      window.alert(
        err instanceof Error ? err.message : "Failed to delete chapter"
      );
    }
  };

  const stats = computeStats(
    pages.map((p) => ({ ...p, chapterId: chapter?.id ?? "", id: crypto.randomUUID(), createdAt: new Date() }))
  );

  if (loading) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-6">
        <p className="text-sm text-slate-600">Loading chapter…</p>
      </div>
    );
  }

  if (!chapter || pages.length === 0) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-6">
        <Link
          href="/chapters"
          className="text-sm font-medium text-emerald-700 hover:underline"
        >
          ← Back to chapter library
        </Link>
        <p className="mt-4 text-sm text-slate-600">Chapter not found.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <Link
            href="/chapters"
            className="text-sm font-medium text-emerald-700 hover:underline"
          >
            ← Back to chapter library
          </Link>
          <h1 className="mt-2 font-serif text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
            {chapter.title}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {chapter.fileName} • {chapter.totalPages} page{
              chapter.totalPages !== 1 ? "s" : ""
            } • {chapter.subject}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href={`/chapters/${chapter.id}/diagram`}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50"
          >
            Open diagram editor
          </Link>
          <button
            type="button"
            disabled={deleting}
            onClick={() => setDeleteConfirm(true)}
            className={[
              "inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-sm",
              "hover:bg-slate-50 disabled:opacity-60 disabled:cursor-not-allowed",
            ].join(" ")}
          >
            Delete chapter
          </button>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-3">
          Extraction statistics
        </p>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
          <div>
            <p className="text-slate-500">Total pages</p>
            <p className="font-semibold text-slate-900">{stats.totalPages}</p>
          </div>
          <div>
            <p className="text-slate-500">Extracted</p>
            <p className="font-semibold text-emerald-700">{stats.extractedPages}</p>
          </div>
          <div>
            <p className="text-slate-500">Scanned</p>
            <p className="font-semibold text-amber-700">{stats.scannedPages}</p>
          </div>
          <div>
            <p className="text-slate-500">Words</p>
            <p className="font-semibold text-slate-900">{stats.totalWords}</p>
          </div>
        </div>
        {stats.scannedPages > 0 && (
          <p className="mt-3 text-xs text-amber-700">
            Scanned pages contain no extractable text (image-only). OCR is not
            available in this milestone; text must be added in a later milestone.
          </p>
        )}
      </div>

      <AIAnalysis
        chapterId={chapter.id}
        title={chapter.title}
        pages={pages.map((p) => ({
          pageNumber: p.pageNumber,
          textContent: p.textContent,
        }))}
      />

      <div className="rounded-xl border border-slate-200 bg-white">
        <div className="border-b border-slate-200 px-5 py-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-900">Chapter text</h2>
          <span className="text-xs font-medium text-slate-500">
            Pages {pages[0].pageNumber}–{pages[pages.length - 1].pageNumber}
          </span>
        </div>
        <div className="divide-y divide-slate-200">
          {pages.map((page) => (
            <div key={page.id} className="px-5 py-4">
              <div className="flex items-center gap-3 mb-2">
                <span className="shrink-0 rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                  Page {page.pageNumber}
                </span>
                {page.isScanned ? (
                  <span className="text-xs font-medium text-amber-700">
                    Scanned — no extractable text
                  </span>
                ) : (
                  <span className="text-xs font-medium text-emerald-700">
                    Extracted
                  </span>
                )}
                <span className="text-xs text-slate-400">
                  {page.wordCount} word{page.wordCount !== 1 ? "s" : ""}
                </span>
              </div>
              <div
                className="whitespace-pre-wrap break-words text-sm leading-relaxed text-slate-700"
                aria-label={`Page ${page.pageNumber} extracted text`}
              >
                {page.textExtracted && page.textContent
                  ? page.textContent
                  : page.extractionError
                    ? `Extraction error: ${page.extractionError}`
                    : "No text available on this page."}
              </div>
            </div>
          ))}
        </div>
      </div>

      {deleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="fixed inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setDeleteConfirm(false)} />
          <div className="relative bg-white rounded-2xl shadow-lg p-6 max-w-sm w-full mx-4">
            <h3 className="font-semibold text-slate-900">Delete chapter?</h3>
            <p className="mt-1 text-sm text-slate-600">
              &quot;{chapter.title}&quot; and all its extracted pages will be removed. This
              cannot be undone.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteConfirm(false)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDelete}
                disabled={deleting}
                className="rounded-xl bg-red-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-red-700 disabled:opacity-60"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
