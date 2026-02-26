const ShimmerUI = ({ rows = 3, showHeader = true }) => {
  return (
    <div className="space-y-4 animate-pulse">
      {showHeader && (
        <div className="flex items-center justify-between">
          <div className="h-7 w-48 rounded bg-slate-800" />
          <div className="h-7 w-24 rounded-full bg-slate-800" />
        </div>
      )}

      {Array.from({ length: rows }).map((_, index) => (
        <div
          key={index}
          className="rounded-xl border border-slate-700 bg-slate-900/80 p-4 shadow-sm"
        >
          <div className="mb-3 flex items-center justify-between gap-3">
            <div className="h-4 w-52 rounded bg-slate-800" />
            <div className="h-6 w-24 rounded-full bg-slate-800" />
          </div>
          <div className="mb-3 h-3 w-36 rounded bg-slate-800" />
          <div className="space-y-2">
            <div className="h-12 w-full rounded-lg bg-slate-800/90" />
            <div className="h-12 w-full rounded-lg bg-slate-800/90" />
          </div>
        </div>
      ))}
    </div>
  );
};

export default ShimmerUI;
