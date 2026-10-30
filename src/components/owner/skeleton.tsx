/**
 * Kerangka pemuatan dashboard. Bentuknya meniru halaman yang akan tampil supaya tata letak tidak
 * melompat; berdenyut pelan, dan diam bila pengguna mematikan gerak.
 */
function Bone({ className = "" }: { className?: string }) {
  return (
    <div
      className={`bg-line rounded-lg motion-safe:animate-pulse ${className}`}
    />
  );
}

function Busy({
  className = "",
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div role="status" aria-busy="true" className={className}>
      <span className="sr-only">Memuat…</span>
      <div aria-hidden>{children}</div>
    </div>
  );
}

/** Daftar kartu: petak ikon, dua baris teks, dan satu aksi di kanan. */
export function ListSkeleton({
  rows = 4,
  grid = false,
}: {
  rows?: number;
  grid?: boolean;
}) {
  return (
    <Busy>
      <ul
        className={grid ? "grid gap-3 lg:grid-cols-2" : "flex flex-col gap-3"}
      >
        {Array.from({ length: rows }, (_, i) => (
          <li
            key={i}
            className="bg-ground flex items-center gap-3 rounded-2xl p-4"
          >
            <Bone className="size-10 shrink-0 rounded-xl" />
            <div className="min-w-0 flex-1 space-y-2">
              <Bone className="h-4 w-2/5" />
              <Bone className="h-3.5 w-3/5" />
            </div>
            <Bone className="h-9 w-20 shrink-0 rounded-full" />
          </li>
        ))}
      </ul>
    </Busy>
  );
}

/** Form satu kolom: label, kolom isian, dan tombol simpan. */
export function FormSkeleton({ fields = 4 }: { fields?: number }) {
  return (
    <Busy>
      <div className="space-y-5">
        {Array.from({ length: fields }, (_, i) => (
          <div key={i}>
            <Bone className="mb-2 h-4 w-28" />
            <Bone className="h-12 w-full rounded-xl" />
          </div>
        ))}
        <Bone className="h-12 w-full rounded-full" />
      </div>
    </Busy>
  );
}

/** Papan pesanan satu PO: judul, ringkasan, tab, lalu baris pesanan. */
export function BoardSkeleton() {
  return (
    <Busy className="px-4 pt-7 lg:px-8">
      <Bone className="h-7 w-56" />
      <Bone className="mt-2.5 h-4 w-72 max-w-full" />
      <div className="mt-6 hidden gap-3 md:grid md:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="bg-ground rounded-2xl p-4">
            <Bone className="h-4 w-24" />
            <Bone className="mt-4 h-7 w-28" />
            <Bone className="mt-2 h-3.5 w-32" />
          </div>
        ))}
      </div>
      <div className="border-line mt-5 flex gap-6 border-b pb-3.5">
        {[0, 1, 2].map((i) => (
          <Bone key={i} className="h-5 w-24" />
        ))}
      </div>
      <ul className="mt-5 flex flex-col gap-2">
        {[0, 1, 2].map((i) => (
          <li
            key={i}
            className="bg-ground flex items-center gap-4 rounded-2xl p-4"
          >
            <div className="min-w-0 flex-1 space-y-2">
              <Bone className="h-4 w-32" />
              <Bone className="h-3.5 w-2/3" />
            </div>
            <Bone className="h-5 w-20" />
            <Bone className="h-8 w-24 rounded-full" />
          </li>
        ))}
      </ul>
    </Busy>
  );
}

/** Dashboard: dua kolom seperti halamannya (tindakan dan PO di kiri, agenda dan uang di kanan). */
export function OverviewSkeleton() {
  return (
    <Busy>
      <div className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_22rem] xl:items-start">
        <div className="flex flex-col gap-8">
          <div>
            <Bone className="mb-3 h-5 w-40" />
            <ul className="bg-ground divide-rule divide-y rounded-2xl">
              {[0, 1, 2].map((i) => (
                <li key={i} className="flex items-center gap-3 p-4">
                  <Bone className="size-10 shrink-0 rounded-xl" />
                  <div className="min-w-0 flex-1 space-y-2">
                    <Bone className="h-4 w-3/5" />
                    <Bone className="h-3.5 w-2/5" />
                  </div>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <Bone className="mb-3 h-5 w-48" />
            <div className="bg-ground space-y-3 rounded-2xl p-5">
              <Bone className="h-6 w-1/2" />
              <Bone className="h-4 w-2/3" />
              <Bone className="h-2 w-full rounded-full" />
              <Bone className="h-11 w-40 rounded-full" />
            </div>
          </div>
        </div>
        <div className="flex flex-col gap-8">
          <div>
            <Bone className="mb-3 h-5 w-32" />
            <Bone className="h-16 w-full rounded-2xl" />
          </div>
          <div>
            <Bone className="mb-3 h-5 w-44" />
            <div className="bg-ground space-y-3 rounded-2xl p-4">
              <Bone className="h-4 w-full" />
              <Bone className="h-4 w-full" />
              <Bone className="h-2 w-full rounded-full" />
            </div>
          </div>
        </div>
      </div>
    </Busy>
  );
}
