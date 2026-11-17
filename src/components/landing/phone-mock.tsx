import Image from "next/image";

const ITEMS = [
  {
    src: "/landing/dimsum.jpg",
    fit: "object-[85%_88%]",
    name: "Dimsum Ori",
    price: "Rp 25.000",
  },
  {
    src: "/landing/kaos.jpg",
    fit: "object-[30%_50%]",
    name: "Kaos Zodiak",
    price: "mulai Rp 85.000",
  },
  {
    src: "/landing/toples-tokyo.jpg",
    fit: "object-[50%_40%]",
    name: "Camilan Tokyo",
    price: "Rp 60.000",
  },
] as const;

/** Halaman pemesan versi ringkas di dalam bingkai ponsel; hero memotong bagian bawahnya. */
export function PhoneMock() {
  return (
    <div
      data-ui
      role="img"
      aria-label="Contoh tampilan halaman pemesan: PO Akhir Pekan dengan dimsum, kaos, dan camilan Tokyo"
      className="bg-sidebar h-[30rem] w-[19rem] rounded-t-[2.75rem] p-2"
    >
      <div className="bg-ground text-ink h-full rounded-t-[2.25rem] px-4 pt-6">
        <div className="flex items-center gap-2">
          <span className="bg-brand text-brand-ink grid size-8 place-items-center rounded-full text-sm font-bold">
            L
          </span>
          <p className="text-sm font-bold">Lapak Contoh</p>
        </div>
        <p className="mt-4 text-xl leading-tight font-extrabold tracking-[-0.02em]">
          PO Akhir Pekan
        </p>
        <dl className="mt-2 grid grid-cols-2 gap-2 text-[0.8125rem]">
          <div className="bg-field rounded-xl px-3 py-2">
            <dt className="text-ink-soft">Kirim</dt>
            <dd className="font-semibold">Sab, 22 Nov</dd>
          </div>
          <div className="bg-field rounded-xl px-3 py-2">
            <dt className="text-ink-soft">Tutup</dt>
            <dd className="font-semibold">Kam, 20.00</dd>
          </div>
        </dl>
        <ul className="mt-3 space-y-2">
          {ITEMS.map((item) => (
            <li key={item.name} className="flex items-center gap-3">
              <span className="relative block size-12 shrink-0 overflow-hidden rounded-full">
                <Image
                  src={item.src}
                  alt=""
                  fill
                  sizes="48px"
                  className={`object-cover ${item.fit}`}
                />
              </span>
              <span className="min-w-0 flex-1 text-sm">
                <span className="block truncate font-semibold">
                  {item.name}
                </span>
                <span className="text-ink-soft block text-[0.8125rem]">
                  {item.price}
                </span>
              </span>
              <span className="bg-sidebar text-sidebar-ink rounded-full px-3 py-1.5 text-[0.8125rem] font-semibold">
                Tambah
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
