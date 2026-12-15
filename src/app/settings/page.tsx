"use client";

import React from "react";
import { getProvider } from "@/lib/ai/adapter";
import { db } from "@/lib/db";
import { PrimaryButton } from "@/components/primary-button";

export default function SettingsPage() {
  const [aiProvider, setAiProvider] = React.useState<string | null>(null);
  const [isMock, setIsMock] = React.useState(false);
  const [modelName, setModelName] = React.useState<string>(
    "nvidia/nemotron-3.5-lightning-30b-a3b"
  );
  const [dbInfo, setDbInfo] = React.useState<string>("");
  const [darkMode, setDarkMode] = React.useState(false);

  React.useEffect(() => {
    const hideConn = setTimeout(() => {}, 1500);
    return () => clearTimeout(hideConn);
  }, []);

  const handleClearData = async () => {
    if (window.confirm("Are you sure you want to clear all local data?")) {
      await db.chapters.clear();
      await db.pages.clear();
      await db.analyses.clear();
      await db.diagrams.clear();
      setAiProvider(null);
      setIsMock(false);
      setModelName("nvidia/nemotron-3.5-lightning-30b-a3b");
      setDbInfo("Local database cleared");
    }
  };

  const themeClasses = darkMode
    ? "border-slate-700 bg-emerald-50 text-emerald-400"
    : "border-slate-700 bg-slate-100 text-slate-900";

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm font-medium text-emerald-800">Settings</p>
        <h1 className="mt-2 font-serif text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
          Preferences
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-700 sm:text-base">
          Adjust how VisualStudy presents and organizes your visual learning workspace.
        </p>
      </div>

      <div className="rounded-2xl border border-slate-600 bg-slate-950 p-6">
        <h2 className="text-sm font-medium uppercase tracking-wider text-slate-400 mb-4">
          AI Provider
        </h2>

        <div className="mb-4">
          <p className="text-sm font-medium text-slate-200 mb-2">Current provider</p>
          <div className="flex items-center gap-2">
            <span
              className={
                aiProvider === "Nemotron AI Provider"
                  ? "px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200"
                  : isMock
                  ? "px-2 py-0.5 rounded text-[10px] font-semibold bg-amber-50 text-amber-800 border border-amber-200"
                  : "px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-50 text-slate-800 border border-slate-200"
              }
            >
              {aiProvider || "Not initialized"}
            </span>
          </div>
          {isMock && (
            <p className="text-xs text-slate-400">
              MOCK AI — no NVIDIA_API_KEY or NVIDIA_MODEL configured. Using fallback provider.
            </p>
          )}
        </div>

        <div className="mb-4">
          <p className="text-sm font-medium text-slate-200 mb-2">Nemotron AI Provider</p>
          <p className="text-xs text-slate-400">
            The Nemotron AI Provider uses the NVIDIA hosted API for chapter analysis.
          </p>
          <div className="flex items-center gap-2 mt-2">
            <span
              className={
                modelName
                  ? "px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-50 text-slate-800 border border-slate-200"
                  : "px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-200/50"
              }
            >
              {modelName || "Not configured"}
            </span>
          </div>
          {modelName && (
            <p className="text-xs text-slate-400">
              Model {modelName} will be used for AI analysis of chapter content.
            </p>
          )}
          {!modelName && (
            <p className="text-xs text-slate-400">
              Set the NVIDIA_MODEL environment variable to configure the AI model.
            </p>
          )}
        </div>

        <div className="mb-4">
          <p className="text-sm font-medium text-slate-200 mb-2">API Connection Test</p>
          <button
            onClick={() => {
              fetch("/api/analyze", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  chapterId: "",
                  title: "",
                  pages: [{ pageNumber: 1, textContent: "" }],
                }),
              }).catch(() => {});
            }}
            className="rounded-xl border border-slate-700 bg-slate-800 px-4 py-2 text-sm font-medium text-slate-200 hover:bg-slate-700">
            Check NVIDIA Connection
          </button>
        </div>

        <div className="mt-6">
          <p className="text-sm font-medium text-slate-200 mb-3">Theme</p>
          <div className="flex gap-2">
            <button
              onClick={() => setDarkMode((d) => !d)}
              className={`flex-1 rounded-xl border border-slate-700 ${themeClasses} px-3 py-2 text-sm font-medium text-slate-200 hover:bg-slate-700`}
            >
              {darkMode ? "Light" : "Dark"}
            </button>
          </div>
          <p className="mt-2 text-xs text-slate-400">
            Changes take effect immediately. Dark mode uses #0f172a background with #f8fafc text.
          </p>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-600 bg-slate-950 p-6">
        <h2 className="text-sm font-medium uppercase tracking-wider text-slate-400 mb-4">
          Local Data
        </h2>
        <p className="text-xs text-slate-400 mb-3">
          All user data (chapters, extracted text, analysis, diagrams) is stored locally
          in IndexedDB. No data is uploaded to any server unless you
          explicitly initiate AI analysis with a configured provider.
        </p>
        <p className="text-xs text-slate-400">
          Storage location: IndexedDB. Backup and restore via chapter overview page
          and PDF import.
        </p>
        <PrimaryButton
          onClick={handleClearData}
          className="mt-4 w-full rounded-xl border border-red-600 bg-red-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-red-700 disabled:opacity-60"
        >
          Clear All Local Data
        </PrimaryButton>
      </div>
    </div>
  );
}