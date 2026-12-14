export default function SettingsPage() {
  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm font-medium text-emerald-800">Settings</p>
        <h1 className="mt-2 font-serif text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
          Preferences
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-700 sm:text-base">
          Settings will let you adjust how VisualStudy presents and organizes your visual learning workspace.
        </p>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6">
        <p className="text-sm font-semibold text-slate-900">Not available in Milestone 1</p>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          Configuration options will be added in future milestones.
        </p>
      </div>
    </div>
  );
}
