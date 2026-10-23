export function StoreSkeleton() {
  return (
    <div
      className="mx-auto w-full max-w-lg animate-pulse"
      aria-busy="true"
      aria-label="Memuat"
    >
      <div className="flex items-center gap-3 px-4 py-3">
        <div className="bg-ink/10 size-10 rounded-md" />
        <div className="bg-ink/10 h-5 w-40 rounded" />
      </div>
      <div className="bg-ink/10 h-36" />
      {[0, 1, 2].map((i) => (
        <div key={i} className="border-line mx-4 flex gap-3 border-b py-4">
          <div className="flex-1 space-y-2">
            <div className="bg-ink/10 h-5 w-2/3 rounded" />
            <div className="bg-ink/10 h-4 w-1/2 rounded" />
          </div>
          <div className="bg-ink/10 h-11 w-24 rounded-md" />
        </div>
      ))}
    </div>
  );
}
