export function StoreSkeleton() {
  return (
    <div
      className="mx-auto w-full max-w-lg animate-pulse"
      aria-busy="true"
      aria-label="Memuat"
    >
      <div className="flex items-center gap-3 px-4 py-3">
        <div className="size-10 rounded-md bg-black/10" />
        <div className="h-5 w-40 rounded bg-black/10" />
      </div>
      <div className="h-36 bg-black/10" />
      {[0, 1, 2].map((i) => (
        <div key={i} className="mx-4 flex gap-3 border-b border-black/5 py-4">
          <div className="flex-1 space-y-2">
            <div className="h-5 w-2/3 rounded bg-black/10" />
            <div className="h-4 w-1/2 rounded bg-black/10" />
          </div>
          <div className="h-11 w-24 rounded-md bg-black/10" />
        </div>
      ))}
    </div>
  );
}
