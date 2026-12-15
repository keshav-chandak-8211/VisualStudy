"use client";

import { useEffect, useState } from "react";
import { db } from "@/lib/db";
import { useTheme } from "@/components/theme-provider";

type AIStatus = {
  provider: string;
  isMock: boolean;
  configured: boolean;
  model: string;
};

export default function SettingsPage() {
  const { theme, setTheme } = useTheme();
  const [aiStatus, setAiStatus] = useState<AIStatus | null>(null);
  const [connectionMessage, setConnectionMessage] = useState("");
  const [testingConnection, setTestingConnection] = useState(false);
  const [chapterCount, setChapterCount] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/ai-status", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("Unable to read AI configuration");
        return (await response.json()) as AIStatus;
      })
      .then((status) => { if (!cancelled) setAiStatus(status); })
      .catch(() => {
        if (!cancelled) setConnectionMessage("Could not reach the AI status endpoint. This app needs a server-capable host.");
      });
    db.chapters.count().then((count) => { if (!cancelled) setChapterCount(count); })
      .catch(() => { if (!cancelled) setChapterCount(null); });
    return () => { cancelled = true; };
  }, []);

  const testConnection = async () => {
    setTestingConnection(true);
    setConnectionMessage("");
    try {
      const response = await fetch("/api/ai-status", { method: "POST" });
      const result = (await response.json()) as { success?: boolean; message?: string };
      setConnectionMessage(result.message ?? (response.ok ? "Connection successful." : "Connection failed."));
    } catch {
      setConnectionMessage("Connection test failed. Check that the app server is running.");
    } finally {
      setTestingConnection(false);
    }
  };

  const clearData = async () => {
    if (!window.confirm("This permanently deletes all chapters, extracted pages, analyses, diagrams and recall history stored in this browser. Continue?")) return;
    await db.delete();
    await db.open();
    setChapterCount(0);
    setConnectionMessage("All local VisualStudy data has been cleared.");
  };

  return (
    <div className="space-y-6">
      <header>
        <p className="text-sm font-medium text-emerald-700">Settings</p>
        <h1 className="mt-2 font-serif text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">Preferences</h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-700 sm:text-base">
          Configure the learning workspace, check the AI server connection, and manage local data.
        </p>
      </header>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-5">
        <div>
          <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500">AI provider</h2>
          <p className="mt-2 text-sm text-slate-700">Provider: <strong>{aiStatus?.provider ?? "Checking…"}</strong></p>
          <p className="mt-1 text-sm text-slate-600">
            {aiStatus ? (aiStatus.isMock ? "Mock mode — real AI is not configured." : "A real AI provider is configured on the server.") : "Checking server configuration…"}
          </p>
          <p className="mt-1 text-xs text-slate-500">Model: {aiStatus?.model ?? "Not available"}</p>
          <button type="button" onClick={testConnection} disabled={testingConnection || !aiStatus || aiStatus.isMock}
            className="mt-3 rounded-xl bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-50">
            {testingConnection ? "Testing…" : "Test AI connection"}
          </button>
          {connectionMessage && <p role="status" className="mt-3 text-sm text-slate-700">{connectionMessage}</p>}
        </div>

        <div className="border-t border-slate-200 pt-5">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500">Appearance</h2>
          <p className="mt-2 text-sm text-slate-600">Choose a theme. Your preference is saved in this browser.</p>
          <div className="mt-3 flex gap-2">
            <button type="button" aria-pressed={theme === "light"} onClick={() => setTheme("light")}
              className={`rounded-xl border px-4 py-2 text-sm font-medium ${theme === "light" ? "border-emerald-600 bg-emerald-50 text-emerald-800" : "border-slate-300 bg-white text-slate-700"}`}>Light</button>
            <button type="button" aria-pressed={theme === "dark"} onClick={() => setTheme("dark")}
              className={`rounded-xl border px-4 py-2 text-sm font-medium ${theme === "dark" ? "border-emerald-500 bg-slate-800 text-emerald-300" : "border-slate-300 bg-white text-slate-700"}`}>Dark</button>
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500">Local data</h2>
        <p className="mt-2 text-sm text-slate-600">Your chapters, extracted text, analysis, diagrams and recall history are stored in this browser&apos;s IndexedDB. AI analysis sends chapter text to the configured provider only when you request it.</p>
        <p className="mt-2 text-sm text-slate-700">Imported chapters: {chapterCount ?? "Loading…"}</p>
        <button type="button" onClick={clearData} className="mt-4 rounded-xl border border-red-300 bg-red-50 px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-100">Clear all local data</button>
      </section>
    </div>
  );
}
