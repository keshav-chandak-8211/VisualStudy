export type ChapterListItem = {
  id: string;
  title: string;
  subject: string;
  updatedAt: string;
};

type ChapterListProps = {
  items: ChapterListItem[];
};

export function ChapterList({ items }: ChapterListProps) {
  if (items.length === 0) return null;

  return (
    <div className="rounded-2xl border border-slate-200 bg-white">
      <div className="flex items-center justify-between gap-4 border-b border-slate-200 px-5 py-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Recently opened</h2>
          <p className="mt-1 text-sm text-slate-600">Pick up where you left off.</p>
        </div>
        <span className="text-xs font-medium text-slate-500">{items.length} shown</span>
      </div>

      <ul className="divide-y divide-slate-200">
        {items.map((item) => (
          <li key={item.id} className="px-5 py-4">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-slate-900">{item.title}</p>
                <p className="mt-1 text-sm text-slate-600">{item.subject}</p>
              </div>
              <div className="shrink-0 text-sm text-slate-500">Opened {item.updatedAt}</div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
