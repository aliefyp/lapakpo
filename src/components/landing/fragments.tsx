import { QrCode } from "lucide-react";

/**
 * Potongan tampilan produk untuk landing, dibangun dengan HTML (bukan tangkapan layar) dan data
 * contoh yang konsisten satu sama lain: PO "Akhir Pekan" dengan dimsum, kaos berukuran, dan
 * camilan jastip. Semua berlabel contoh; akarnya diberi `data-ui`.
 */

const card = "bg-ground w-full max-w-[26rem] rounded-3xl p-5 text-ink";
const sample = "text-ink-soft mt-4 text-sm";

export function PoFragment() {
  return (
    <div data-ui className={card}>
      <p className="text-lg font-bold">PO Akhir Pekan</p>
      <dl className="mt-3 space-y-1 text-sm">
        <div className="flex justify-between gap-4">
          <dt className="text-ink-soft">Tanggal kirim</dt>
          <dd className="font-semibold">Sab, 22 Nov</dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-ink-soft">Batas tutup</dt>
          <dd className="font-semibold">Kam, 20 Nov 20.00 WIB</dd>
        </div>
      </dl>
      <ul className="mt-4 space-y-2">
        {[
          ["Dimsum Ori (isi 6)", "Rp 25.000", "Kuota 20"],
          ["Kaos Zodiak (S–XL)", "Rp 85.000", "Kuota per ukuran"],
          ["Camilan Tokyo 200 g", "Rp 60.000", "Kuota 8"],
        ].map(([name, price, quota]) => (
          <li
            key={name}
            className="bg-field flex items-center justify-between gap-3 rounded-2xl px-4 py-3"
          >
            <span className="font-semibold">{name}</span>
            <span className="text-right text-sm tabular-nums">
              {price}
              <span className="text-ink-soft block">{quota}</span>
            </span>
          </li>
        ))}
      </ul>
      <p className={sample}>Contoh tampilan</p>
    </div>
  );
}

export function LinkFragment() {
  return (
    <div data-ui className={card}>
      <p className="text-ink-soft text-sm">Link toko Anda</p>
      <div className="bg-field mt-2 flex items-center justify-between gap-3 rounded-full py-2 pr-2 pl-4">
        <span className="truncate font-semibold">lapakpo.com/lapak-contoh</span>
        <span className="bg-sidebar text-sidebar-ink shrink-0 rounded-full px-4 py-2 text-sm font-semibold">
          Salin
        </span>
      </div>
      <p className="mt-5 text-sm font-semibold">Di bio Instagram</p>
      <p className="bg-tile-3 mt-1 rounded-2xl px-4 py-3 text-sm">
        Lapak Contoh · PO tiap akhir pekan
        <span className="block font-semibold">lapakpo.com/lapak-contoh</span>
      </p>
      <p className="mt-4 text-sm font-semibold">Di chat WhatsApp</p>
      <p className="bg-brand-soft mt-1 rounded-2xl rounded-tl-sm px-4 py-3 text-sm">
        PO akhir pekan sudah dibuka, pesan lewat link ini ya.
      </p>
      <p className={sample}>Contoh tampilan</p>
    </div>
  );
}

export function OrderFragment() {
  return (
    <div data-ui className={card}>
      <p className="text-lg font-bold">Pesanan baru</p>
      <div className="bg-field mt-3 rounded-2xl px-4 py-3">
        <p className="font-semibold">Contoh Rina</p>
        <p className="text-ink-soft text-sm">Ambil sendiri · Sab, 22 Nov</p>
        <p className="mt-2 flex justify-between gap-3 text-sm tabular-nums">
          <span>2 × Dimsum Ori (isi 6)</span>
          <span className="font-semibold">Rp 50.000</span>
        </p>
        <p className="mt-1 flex justify-between gap-3 text-sm tabular-nums">
          <span>1 × Kaos Zodiak M</span>
          <span className="font-semibold">Rp 85.000</span>
        </p>
      </div>
      <p className="mt-5 flex justify-between text-sm">
        <span className="font-semibold">Dimsum Ori (isi 6)</span>
        <span className="tabular-nums">Sisa 18 dari 20</span>
      </p>
      <div
        role="img"
        aria-label="Kuota terpakai 2 dari 20"
        className="bg-field mt-2 h-3 overflow-hidden rounded-full"
      >
        <div className="bg-brand h-full w-[10%] rounded-full" />
      </div>
      <p className={sample}>Contoh tampilan</p>
    </div>
  );
}

export function RecapFragment() {
  return (
    <div data-ui className={card}>
      <p className="text-lg font-bold">Rekap produksi</p>
      <p className="text-ink-soft text-sm">
        PO Akhir Pekan · kirim Sab, 22 Nov
      </p>
      <ul className="mt-3 space-y-2 text-sm tabular-nums">
        {[
          ["Dimsum Ori (isi 6)", "× 2"],
          ["Kaos Zodiak M", "× 1"],
        ].map(([name, qty]) => (
          <li
            key={name}
            className="bg-field flex justify-between rounded-2xl px-4 py-3"
          >
            <span className="font-semibold">{name}</span>
            <span>{qty}</span>
          </li>
        ))}
      </ul>
      <p className="bg-sidebar text-sidebar-ink mt-4 rounded-full px-5 py-3 text-center text-sm font-semibold">
        Salin ke WhatsApp
      </p>
      <p className={sample}>Contoh tampilan</p>
    </div>
  );
}

export function ChooseFragment() {
  return (
    <div data-ui className={card}>
      <p className="text-lg font-bold">PO Akhir Pekan</p>
      <p className="text-ink-soft text-sm">
        Kirim Sab, 22 Nov · tutup Kam, 20.00
      </p>
      <ul className="mt-3 space-y-2">
        {[
          ["Dimsum Ori (isi 6)", "Rp 25.000", 2],
          ["Kaos Zodiak M", "Rp 85.000", 1],
          ["Camilan Tokyo 200 g", "Rp 60.000", 0],
        ].map(([name, price, qty]) => (
          <li
            key={name}
            className="bg-field flex items-center justify-between gap-3 rounded-2xl px-4 py-2.5"
          >
            <span className="min-w-0 text-sm">
              <span className="block truncate font-semibold">{name}</span>
              <span className="text-ink-soft tabular-nums">{price}</span>
            </span>
            <span className="bg-ground flex shrink-0 items-center gap-3 rounded-full px-3 py-1.5 text-sm font-bold tabular-nums">
              <span aria-hidden className="text-ink-soft">
                −
              </span>
              {qty}
              <span aria-hidden>+</span>
            </span>
          </li>
        ))}
      </ul>
      <p className="bg-sidebar text-sidebar-ink mt-4 flex justify-between rounded-full px-5 py-3 text-sm font-semibold tabular-nums">
        <span>Kirim ke WhatsApp</span>
        <span>Rp 135.000</span>
      </p>
      <p className={sample}>Contoh tampilan</p>
    </div>
  );
}

export function WhatsAppFragment() {
  return (
    <div data-ui className={card}>
      <p className="text-lg font-bold">Chat dengan Lapak Contoh</p>
      <div className="bg-brand-soft mt-3 ml-6 rounded-2xl rounded-tr-sm px-4 py-3 text-sm leading-relaxed">
        <p className="font-semibold">Halo, saya mau pesan PO Akhir Pekan:</p>
        <p className="tabular-nums">2 × Dimsum Ori (isi 6)</p>
        <p className="tabular-nums">1 × Kaos Zodiak M</p>
        <p className="mt-1 font-semibold tabular-nums">Total Rp 135.000</p>
        <p className="text-ink-soft mt-1">Rina · ambil sendiri · Sab, 22 Nov</p>
      </div>
      <p className="bg-field mt-2 mr-10 rounded-2xl rounded-tl-sm px-4 py-3 text-sm">
        Siap kak, pesanan diterima.
      </p>
      <p className={sample}>Contoh tampilan</p>
    </div>
  );
}

export function PayFragment() {
  return (
    <div data-ui className={card}>
      <p className="text-lg font-bold">Contoh Rina</p>
      <p className="text-ink-soft text-sm">Ambil sendiri · Sab, 22 Nov</p>
      <p className="mt-3 flex justify-between text-sm tabular-nums">
        <span>Total pesanan</span>
        <span className="font-bold">Rp 135.000</span>
      </p>
      <div className="bg-field mt-3 flex items-center gap-3 rounded-2xl px-4 py-3">
        <QrCode aria-hidden className="size-8 shrink-0" />
        <p className="text-sm">
          <span className="font-semibold">Info bayar toko</span>
          <span className="text-ink-soft block">Transfer atau QRIS</span>
        </p>
      </div>
      <p className="mt-3 flex items-center justify-between text-sm">
        <span className="bg-pill-positive text-pill-positive-ink rounded-full px-3 py-1 font-bold">
          Lunas
        </span>
        <span className="text-ink-soft">ditandai oleh Anda</span>
      </p>
      <p className={sample}>Contoh tampilan</p>
    </div>
  );
}
