import { EmptyState } from "@/components/empty-state";
import { ChapterList, type ChapterListItem } from "@/components/chapter-list";
import { PrimaryButton } from "@/components/primary-button";

const recentChapters: ChapterListItem[] = [];

export default function HomePage() {
  return (
    <div className="space-y-8">
      <header className="space-y-4">
        <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-900">
          CBSE Class 10 Science • Local-first learning workspace
        </div>

        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <h1 className="font-serif text-4xl font-semibold tracking-tight text-slate-900 sm:text-5xl">
              VisualStudy
            </h1>
            <p className="mt-4 text-base leading-relaxed text-slate-700 sm:text-lg">
              VisualStudy turns textbook content into distinctive visual learning experiences you can mentally reconstruct and
              recall. It is designed to preserve exact terms, important details, and the relationships between ideas.
            </p>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <PrimaryButton disabled aria-disabled="true" title="Available in a later milestone">
              Import Chapter
            </PrimaryButton>
          </div>
        </div>
      </header>

      <section className="grid gap-4 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-sm font-semibold text-slate-900">Built for recall</p>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Focused on visual compositions that are easy to remember, not just summaries.
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-sm font-semibold text-slate-900">Respects the textbook</p>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Keeps exact terminology and small but testable details visible and clear.
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-sm font-semibold text-slate-900">Made for structure</p>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Emphasizes relationships, layout, symbols, and colour so ideas connect.
          </p>
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Recently opened chapters</h2>
            <p className="mt-1 text-sm text-slate-600">Your recent chapters will appear here once importing is available.</p>
          </div>
        </div>

        {recentChapters.length === 0 ? <EmptyState /> : <ChapterList items={recentChapters} />}
      </section>
    </div>
  );
}
