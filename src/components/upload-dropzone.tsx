"use client";

import { useState, type DragEvent } from "react";
import { db, type Chapter, blankStats } from "@/lib/db";
import { extractPdfPages } from "@/lib/pdf";
import { PrimaryButton } from "@/components/primary-button";

type Status = "idle" | "extracting" | "done" | "error";

interface UploadDropzoneProps {
  onChapterCreated: (chapter: Chapter) => void;
}

export function UploadDropzone({ onChapterCreated }: UploadDropzoneProps) {
  const [status, setStatus] = useState<Status>("idle");
  const [progress, setProgress] = useState(0);
  const [stats, setStats] = useState(blankStats());
  const [error, setError] = useState<string | null>(null);

  const handleDrop = async (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const files = Array.from(e.dataTransfer.files).filter(
      (f) => f.type === "application/pdf"
    );
    if (files.length === 0) return;
    await processFile(files[0]);
  };

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await processFile(file);
  };

  const processFile = async (file: File) => {
    setStatus("extracting");
    setProgress(0);
    setError(null);

    try {
      const result = await extractPdfPages(file);

      const chapter: Chapter = {
        id: crypto.randomUUID(),
        title: file.name.replace(/\.pdf$/i, ""),
        subject: "CBSE Class 10 Science",
        fileName: file.name,
        fileSize: file.size,
        totalPages: result.totalPages,
        status: "extracted",
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      await db.chapters.add(chapter);

      await db.pages.bulkAdd(
        result.pages.map((p) => ({
          ...p,
          chapterId: chapter.id,
          id: crypto.randomUUID(),
          createdAt: new Date(),
        }))
      );

      setStats(result.stats);
      setStatus("done");
      onChapterCreated(chapter);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
      setStatus("error");
    }
  };

  const reset = () => {
    setStatus("idle");
    setProgress(0);
    setStats(blankStats());
    setError(null);
  };

  return (
    <div
      className="rounded-2xl border-2 border-dashed border-slate-300 bg-white p-8 sm:p-12 text-center hover:border-emerald-400/50 transition-colors"
      onDrop={handleDrop}
      onDragOver={handleDragOver}
      onDragEnter={(e) => e.preventDefault()}
      onDragLeave={(e) => e.preventDefault()}
    >
      {status === "idle" && (
        <>
          <div
            className="inline-flex items-center justify-center rounded-full border border-slate-200 bg-slate-50 p-4 mb-4"
            aria-hidden="true"
          >
            <svg className="h-8 w-8 text-slate-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="17 8 12 3 7 8" />
              <line x1="12" y1="3" x2="12" y2="15" />
            </svg>
          </div>
          <p className="mb-2 text-sm font-semibold text-slate-900">Import a chapter PDF</p>
          <p className="mb-6 text-sm text-slate-600">
            Drag and drop a CBSE Science textbook chapter here, or click to browse.
            Extraction happens entirely in your browser — no files are uploaded anywhere.
          </p>
          <label className="block cursor-pointer">
            <input
              type="file"
              accept=".pdf"
              className="sr-only"
              onChange={handleFileSelect}
            />
            <PrimaryButton>Choose PDF</PrimaryButton>
          </label>
          <p className="mt-4 text-xs text-slate-500">
            PDF only • Drag & drop supported
          </p>
        </>
      )}
      {status === "extracting" && (
        <div className="flex flex-col items-center gap-4">
          <div className="w-full max-w-xs rounded-full bg-slate-200 h-2">
            <div
              className="h-2 rounded-full bg-emerald-600"
              style={{ width: `${Math.min(progress, 100)}%` }}
            />
          </div>
          <p className="text-sm text-slate-600">Extracting pages…</p>
        </div>
      )}
      {status === "done" && (
        <div className="flex flex-col items-center gap-3 text-emerald-800">
          <svg className="h-8 w-8 text-emerald-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="20 6 9 17 4 12" />
          </svg>
          <p className="text-sm font-semibold">Chapter imported</p>
          <div className="text-xs text-slate-500 space-y-1">
            <p>{stats.totalPages} page{stats.totalPages !== 1 ? "s" : ""}</p>
            <p>{stats.extractedPages} extracted</p>
            {stats.scannedPages > 0 && (
              <p>{stats.scannedPages} scanned (image-only)</p>
            )}
            <p>{stats.totalWords} word{stats.totalWords !== 1 ? "s" : ""}</p>
          </div>
          <button
            type="button"
            onClick={reset}
            className="text-xs font-medium text-slate-500 hover:text-slate-700 underline"
          >
            Import another
          </button>
        </div>
      )}
      {status === "error" && (
        <div className="flex flex-col items-center gap-3 text-red-700">
          <svg className="h-8 w-8 text-red-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="8" x2="12" y2="12" />
            <line x1="12" y1="16" x2="12.01" y2="16" />
          </svg>
          <p className="text-sm font-semibold">{error}</p>
          <button type="button" onClick={reset} className="text-xs font-medium text-slate-500 hover:text-slate-700 underline">
            Try again
          </button>
        </div>
      )}
    </div>
  );
}
