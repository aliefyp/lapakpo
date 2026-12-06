import { jakartaVariable } from "@/app/fonts-jakarta";
import { Attribution } from "@/components/attribution";
import { LapakPoMark, LapakPoWordmark } from "@/components/brand-mark";

/** Halaman depan sementara: kabar bahwa Lapak PO segera hadir, tanpa janji fitur atau angka. */
export default function ComingSoon() {
  return (
    <div
      className={`${jakartaVariable} bg-frame text-ink flex min-h-dvh flex-col`}
    >
      <main className="flex flex-1 items-center justify-center px-4 py-12">
        <section
          aria-labelledby="segera-hadir"
          className="w-full max-w-md rounded-3xl bg-[#1f2030] p-7 text-white shadow-[0_24px_60px_-28px_rgb(31_32_48/0.55)] sm:p-10"
        >
          <div className="flex items-center gap-2.5">
            <LapakPoMark className="size-8 text-[#d4ef6a]" />
            <LapakPoWordmark className="h-5 text-white" />
          </div>

          <p className="mt-10 inline-flex items-center rounded-full bg-[#d4ef6a] px-3 py-1 text-sm font-semibold text-[#1f2030]">
            Segera hadir
          </p>

          <h1
            id="segera-hadir"
            className="mt-5 text-4xl leading-[1.05] font-extrabold tracking-tight text-balance"
          >
            Pre-order rapi untuk UMKM homemade.
          </h1>

          <p className="mt-5 text-base leading-relaxed text-[#c4c5d4]">
            Satu link toko untuk semua PO. Pesanan tercatat di satu tempat, dan
            rekap produksi serta daftar antar tersusun sendiri. Kami sedang
            menyiapkannya.
          </p>
        </section>
      </main>
      <Attribution />
    </div>
  );
}
