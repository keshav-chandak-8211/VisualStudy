"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { db, type AIFact, type Chapter, type RecallAttempt } from "@/lib/db";

type Activity = "term" | "diagram" | "process" | "relationship";

const activities: Array<{ id: Activity; title: string; description: string }> = [
  { id: "term", title: "Term Recall", description: "Recall important terminology and definitions." },
  { id: "diagram", title: "Diagram Recall", description: "Reconstruct key facts from the chapter." },
  { id: "process", title: "Process Recall", description: "Recall facts and concepts involved in processes." },
  { id: "relationship", title: "Relationship Recall", description: "Recall how ideas and concepts are connected." },
];

function normalize(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim().replace(/\s+/g, " ");
}

export default function RecallPage() {
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [chapterId, setChapterId] = useState("");
  const [facts, setFacts] = useState<AIFact[]>([]);
  const [activity, setActivity] = useState<Activity>("diagram");
  const [question, setQuestion] = useState<AIFact | null>(null);
  const [answer, setAnswer] = useState("");
  const [revealed, setRevealed] = useState(false);
  const [attempts, setAttempts] = useState<RecallAttempt[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  useEffect(() => {
    db.chapters.orderBy("createdAt").reverse().toArray()
      .then((items) => {
        setChapters(items);
        if (items[0]) setChapterId(items[0].id);
      })
      .catch(() => setMessage("Could not load your chapter library."))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!chapterId) { setFacts([]); setAttempts([]); setQuestion(null); return; }
    let cancelled = false;
    Promise.all([
      db.analyses.where("chapterId").equals(chapterId).first(),
      db.recallAttempts.where("chapterId").equals(chapterId).toArray(),
    ]).then(([analysis, savedAttempts]) => {
      if (cancelled) return;
      setFacts(analysis?.facts ?? []);
      setAttempts(savedAttempts.sort((a, b) => b.attemptedAt.getTime() - a.attemptedAt.getTime()));
      setQuestion(null);
      setAnswer("");
      setRevealed(false);
    }).catch(() => setMessage("Could not load analysis or recall history."));
    return () => { cancelled = true; };
  }, [chapterId]);

  const pool = useMemo(() => facts.filter((fact) => {
    if (activity === "term") return fact.type === "terminology" || fact.type === "definition";
    if (activity === "process") return fact.type === "concept" || fact.type === "fact" || fact.type === "example";
    if (activity === "relationship") return fact.type === "relationship";
    return true;
  }), [facts, activity]);

  const nextQuestion = () => {
    if (!pool.length) return;
    const candidates = question && pool.length > 1 ? pool.filter((f) => f.id !== question.id) : pool;
    const next = candidates[Math.floor(Math.random() * candidates.length)];
    setQuestion(next);
    setAnswer("");
    setRevealed(false);
    setMessage("");
  };

  const submitAnswer = async () => {
    if (!question || !answer.trim()) return;
    const correct = normalize(answer) === normalize(question.text);
    const attempt: RecallAttempt = {
      id: crypto.randomUUID(),
      chapterId,
      factId: question.id,
      factText: question.text,
      factType: question.type,
      pageNumber: question.pageNumber,
      correct,
      attemptedAt: new Date(),
    };
    await db.recallAttempts.add(attempt);
    setAttempts((current) => [attempt, ...current]);
    setRevealed(true);
    setMessage(correct ? "Correct — exact match!" : "Not an exact match. Review the answer and source below.");
  };

  const correctCount = attempts.filter((item) => item.correct).length;

  if (loading) return <p className="text-sm text-slate-600">Loading recall practice…</p>;

  return (
    <div className="space-y-6">
      <header>
        <p className="text-sm font-medium text-emerald-700">Recall Practice</p>
        <h1 className="mt-2 font-serif text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">Rebuild what you learned</h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-700">Choose a chapter and recall its key information without looking at the original answer. Your attempts are saved locally.</p>
      </header>

      {chapters.length === 0 ? (
        <section className="rounded-2xl border border-slate-200 bg-white p-6">
          <p className="font-medium text-slate-900">No chapters yet</p>
          <p className="mt-2 text-sm text-slate-600">Import a PDF and run AI analysis before starting recall practice.</p>
          <Link className="mt-4 inline-flex rounded-xl bg-emerald-700 px-4 py-2 text-sm font-medium text-white" href="/chapters">Open chapter library</Link>
        </section>
      ) : (
        <>
          <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
            <label className="block text-sm font-medium text-slate-700" htmlFor="recall-chapter">Chapter</label>
            <select id="recall-chapter" value={chapterId} onChange={(event) => setChapterId(event.target.value)} className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900">
              {chapters.map((chapter) => <option key={chapter.id} value={chapter.id}>{chapter.title}</option>)}
            </select>
            <div className="grid gap-3 sm:grid-cols-2">
              {activities.map((item) => (
                <button key={item.id} type="button" onClick={() => { setActivity(item.id); setQuestion(null); setRevealed(false); setAnswer(""); }}
                  aria-pressed={activity === item.id}
                  className={`rounded-xl border p-4 text-left ${activity === item.id ? "border-emerald-600 bg-emerald-50 text-emerald-900" : "border-slate-200 bg-white text-slate-800"}`}>
                  <span className="block text-sm font-semibold">{item.title}</span>
                  <span className="mt-1 block text-xs opacity-80">{item.description}</span>
                </button>
              ))}
            </div>
          </section>

          {facts.length === 0 ? (
            <section className="rounded-2xl border border-amber-200 bg-amber-50 p-5">
              <p className="font-medium text-amber-900">This chapter has not been analyzed yet.</p>
              <p className="mt-1 text-sm text-amber-800">Open the chapter and select “Analyze chapter with AI” first.</p>
              <Link className="mt-3 inline-flex text-sm font-semibold text-emerald-800 underline" href={`/chapters/${chapterId}`}>Open chapter</Link>
            </section>
          ) : pool.length === 0 ? (
            <section className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">There are no facts for this activity type in the selected chapter. Try Diagram Recall or another activity.</section>
          ) : (
            <section className="rounded-2xl border border-slate-200 bg-white p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{activity.replace("-", " ")} · {pool.length} available prompts</p>
                <p className="text-xs text-slate-500">{correctCount} correct / {attempts.length} attempts</p>
              </div>
              {!question ? (
                <div className="py-8 text-center">
                  <p className="text-slate-700">Ready to test your memory?</p>
                  <button type="button" onClick={nextQuestion} className="mt-4 rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800">Start practice</button>
                </div>
              ) : (
                <div className="mt-5 space-y-4">
                  <div className="rounded-xl bg-slate-100 p-4">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{question.type} · page {question.pageNumber}</p>
                    <p className="mt-2 text-base font-medium text-slate-900">Recall the key information associated with this source and category. Write the complete textbook point as accurately as you can.</p>
                  </div>
                  <label className="block text-sm font-medium text-slate-700" htmlFor="recall-answer">Your answer</label>
                  <textarea id="recall-answer" value={answer} onChange={(event) => setAnswer(event.target.value)} rows={3} disabled={revealed} className="w-full rounded-xl border border-slate-300 bg-white p-3 text-sm text-slate-900" placeholder="Type what you remember…" />
                  {!revealed ? (
                    <button type="button" onClick={submitAnswer} disabled={!answer.trim()} className="rounded-xl bg-emerald-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">Check answer</button>
                  ) : (
                    <div className="space-y-3">
                      <p role="status" className="text-sm font-semibold text-slate-700">{message}</p>
                      <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
                        <p className="text-xs font-semibold uppercase text-emerald-800">Expected answer</p>
                        <p className="mt-2 text-sm leading-relaxed text-slate-900">{question.text}</p>
                        <p className="mt-2 text-xs text-slate-600">Source: page {question.pageNumber}{question.sectionReference ? ` · ${question.sectionReference}` : ""}</p>
                      </div>
                      <button type="button" onClick={nextQuestion} className="rounded-xl bg-emerald-700 px-4 py-2 text-sm font-semibold text-white">Next question</button>
                    </div>
                  )}
                </div>
              )}
            </section>
          )}
        </>
      )}
      {message && !question && <p role="status" className="text-sm text-amber-700">{message}</p>}
      <Link href="/forgotten" className="text-sm font-semibold text-emerald-700 underline">Review concepts I struggled with</Link>
    </div>
  );
}
