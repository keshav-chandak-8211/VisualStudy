export default function RecallPage() {
  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm font-medium text-emerald-800">Recall Practice</p>
        <h1 className="mt-2 font-serif text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
          Practice for reconstruction
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-700 sm:text-base">
          Recall practice will help you rebuild diagrams and key relationships from memory, using the same visual structure
          you studied.
        </p>
      </div>

      <div className="rounded-2xl border border-slate-600 bg-slate-950 p-6">
        <p className="text-sm font-medium text-slate-200 mb-2">Status</p>
        <p className="text-sm text-slate-400">
          Recall practice is available for chapters you&apos;ve imported and analyzed. Select a chapter below to begin practicing.
        </p>
        <div className="mt-4">
          <p className="text-xs text-slate-500">Import a chapter PDF using the Visual page to get started.</p>
        </div>
      </div>
    </div>
  );
}
