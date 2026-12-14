import { PrimaryButton } from "@/components/primary-button";

export function EmptyState() {
  return (
    <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 sm:p-10">
      <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
        <div className="max-w-2xl">
          <p className="text-sm font-semibold text-emerald-800">No chapters yet</p>
          <h2 className="mt-2 text-xl font-semibold tracking-tight text-slate-900">
            Import your first chapter to start building visual recall.
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-600">
            VisualStudy will turn key ideas into clear, memorable visual compositions designed for reconstruction and recall.
            For now, this is the foundation: importing and visual generation come in later milestones.
          </p>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
            <PrimaryButton disabled aria-disabled="true" title="Available in a later milestone">
              Import Chapter
            </PrimaryButton>
            <p className="text-xs leading-relaxed text-slate-500">
              Importing is not available in Milestone 1.
            </p>
          </div>
        </div>

        <div className="w-full sm:w-[320px] shrink-0">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-5">
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">What you’ll get later</p>
            <ul className="mt-3 space-y-2 text-sm text-slate-700">
              <li className="flex gap-2">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-700" aria-hidden="true" />
                Distinctive layouts that are easy to reconstruct.
              </li>
              <li className="flex gap-2">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-700" aria-hidden="true" />
                Meaningful colour coding and symbols for relationships.
              </li>
              <li className="flex gap-2">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-700" aria-hidden="true" />
                Exact textbook terms with important details preserved.
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
