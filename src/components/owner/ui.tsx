/** Kelas dan komponen kecil yang dipakai bersama di dashboard owner. */
import { LoaderCircle, type LucideIcon } from "lucide-react";

/** Satu aksi utama per layar: pil navy. */
export const primaryButton =
  "inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-full bg-accent px-5 text-sm font-semibold text-accent-ink transition-[background-color,transform] hover:bg-accent/90 active:scale-[0.98] disabled:opacity-60";

/** Aksi sekunder: pil putih bergaris tipis, teks tinta. */
export const secondaryButton =
  "inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-full border border-control bg-ground px-4 text-sm font-semibold text-ink transition-[background-color,transform] hover:bg-field active:scale-[0.98] disabled:opacity-60";

/** Aksi teks tenang: Ubah, Kembalikan, Kembali. */
export const textAction =
  "inline-flex h-11 items-center gap-1.5 rounded-full px-3 text-sm font-medium text-ink-soft transition-colors hover:bg-active hover:text-ink";

/** Aksi teks yang menyembunyikan atau menghapus: Nonaktifkan. Merah supaya beda dari aksi tenang. */
export const dangerAction =
  "inline-flex h-11 items-center gap-1.5 rounded-full px-3 text-sm font-medium text-danger transition-colors hover:bg-pill-negative";

/** Wadah kerja: kartu putih membulat tanpa garis di atas kanvas abu. */
export const card = "rounded-2xl bg-ground";

const TILES = ["bg-tile-1", "bg-tile-2", "bg-tile-3", "bg-tile-4"] as const;

/** Petak ikon pastel; `index` menggilir warnanya supaya baris berdekatan tidak sama. */
export function Tile({
  index = 0,
  neutral = false,
  children,
  className = "size-10",
}: {
  index?: number;
  /** Abu-abu netral, tanpa warna pastel (dipakai empty state). */
  neutral?: boolean;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span
      aria-hidden
      className={`text-ink inline-flex shrink-0 items-center justify-center rounded-xl ${neutral ? "bg-field" : TILES[index % TILES.length]} ${className}`}
    >
      {children}
    </span>
  );
}

const PILL = {
  positive: "bg-pill-positive text-pill-positive-ink",
  negative: "bg-pill-negative text-pill-negative-ink",
  warning: "bg-pill-warning text-pill-warning-ink",
  neutral: "bg-pill-neutral text-pill-neutral-ink",
} as const;

export function Pill({
  tone,
  children,
}: {
  tone: keyof typeof PILL;
  children: React.ReactNode;
}) {
  return (
    <span
      className={`inline-flex h-6 flex-none items-center rounded-full px-2.5 text-xs font-medium whitespace-nowrap ${PILL[tone]}`}
    >
      {children}
    </span>
  );
}

/** Putaran kecil untuk tombol yang sedang menyimpan; diam bila pengguna mematikan gerak. */
export function Spinner({ className = "size-4" }: { className?: string }) {
  return (
    <LoaderCircle
      aria-hidden
      className={`${className} shrink-0 motion-safe:animate-spin`}
    />
  );
}

/** Isi tombol saat menyimpan: putaran dan kata kerjanya. */
export function Saving({ children = "Menyimpan…" }: { children?: string }) {
  return (
    <span className="inline-flex items-center gap-2">
      <Spinner />
      {children}
    </span>
  );
}

/**
 * Daftar atau bagian yang kosong: satu kalimat apa yang akan tampil di sini, mengapa belum ada,
 * dan satu langkah pertama bila ada. Satu-satunya bentuk empty state di dashboard owner.
 * - bawaan: bagian utama halaman, kotak bergaris putus-putus;
 * - `compact`: bagian kecil di dalam halaman (hasil saringan, kolom samping), satu baris;
 * - `plain`: di dalam kartu yang sudah ada, tanpa kotak sendiri (tidak ada kartu di dalam kartu).
 */
export function EmptyState({
  icon: Icon,
  title,
  children,
  action,
  compact = false,
  plain = false,
  level = 2,
}: {
  icon: LucideIcon;
  title: string;
  children?: React.ReactNode;
  action?: React.ReactNode;
  compact?: boolean;
  plain?: boolean;
  /** Tingkat judul menurut letaknya di halaman. */
  level?: 2 | 3;
  /** Diabaikan: petak ikon kini selalu netral. Dipertahankan agar pemanggil lama tetap valid. */
  tone?: number;
}) {
  const Heading = level === 3 ? "h3" : "h2";
  const small = compact || plain;
  const box = plain
    ? "items-start py-3"
    : compact
      ? "border-control bg-ground items-start rounded-2xl border border-dashed p-4"
      : "border-control bg-ground flex-col items-start rounded-2xl border border-dashed p-6 sm:flex-row sm:p-7";
  return (
    <section aria-label={title} className={`flex gap-4 ${box}`}>
      <Tile neutral className={small ? "size-10" : "size-12"}>
        <Icon className="size-5" strokeWidth={1.75} />
      </Tile>
      <div className={`min-w-0 flex-1 ${small ? "pt-0.5" : ""}`}>
        <Heading
          className={
            small ? "text-sm font-semibold" : "text-base font-semibold"
          }
        >
          {title}
        </Heading>
        {children && (
          <div
            className={`text-ink-soft max-w-[60ch] ${small ? "mt-0.5 text-[0.8125rem]" : "mt-1 text-sm"}`}
          >
            {children}
          </div>
        )}
        {action && (
          <div className={`flex flex-wrap gap-2 ${small ? "mt-3" : "mt-4"}`}>
            {action}
          </div>
        )}
      </div>
    </section>
  );
}

/** Gaya pemilih titik lokasi di dashboard. */
export const ownerPicker = {
  primary: primaryButton,
  secondary: secondaryButton,
  text: textAction,
  sheet: "rounded-t-3xl bg-ground sm:rounded-3xl",
  input:
    "rounded-xl border border-control bg-ground text-ink transition-shadow focus-within:border-ink focus-within:ring-3 focus-within:ring-ink/10",
};

/** Penanda fitur paket Pro: navy dengan teks lime, senada dengan logo, supaya terlihat jelas. */
export function ProBadge({ className = "" }: { className?: string }) {
  return (
    <span
      className={`bg-ink text-brand inline-flex h-5 flex-none items-center rounded-full px-2 text-[0.6875rem] leading-none font-bold tracking-wide ${className}`}
    >
      PRO
    </span>
  );
}
