/**
 * Potongan tampilan produk untuk landing, dibangun dengan HTML (bukan tangkapan layar) dan data
 * contoh yang konsisten satu sama lain. Semua berlabel contoh; akarnya diberi `data-ui`.
 */

const card = "bg-ground w-full max-w-[26rem] rounded-3xl p-5 text-ink";
const sample = "text-ink-soft mt-4 text-sm";

export function PoFragment() {
  return (
    <div data-ui className={card}>
      <p className="text-lg font-bold">PO Risoles &amp; Bolu</p>
      <dl className="mt-3 space-y-1 text-sm">
        <div className="flex justify-between gap-4">
          <dt className="text-ink-soft">Tanggal kirim</dt>
          <dd className="font-semibold">Rab, 18 Nov</dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-ink-soft">Batas tutup</dt>
          <dd className="font-semibold">Sel, 17 Nov 14.16 WIB</dd>
        </div>
      </dl>
      <ul className="mt-4 space-y-2">
        {[
          ["Risoles Mayo (isi 10)", "Rp 45.000", "Kuota 10"],
          ["Bolu Pandan", "Rp 70.000", "Kuota 8"],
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
        <span className="truncate font-semibold">lapakpo.com/dapur-demo</span>
        <span className="bg-sidebar text-sidebar-ink shrink-0 rounded-full px-4 py-2 text-sm font-semibold">
          Salin
        </span>
      </div>
      <p className="mt-5 text-sm font-semibold">Di bio Instagram</p>
      <p className="bg-tile-3 mt-1 rounded-2xl px-4 py-3 text-sm">
        Dapur Demo · PO tiap minggu
        <span className="block font-semibold">lapakpo.com/dapur-demo</span>
      </p>
      <p className="mt-4 text-sm font-semibold">Di chat WhatsApp</p>
      <p className="bg-brand-soft mt-1 rounded-2xl rounded-tl-sm px-4 py-3 text-sm">
        PO minggu ini sudah dibuka, pesan di sini ya.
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
        <p className="text-ink-soft text-sm">Ambil sendiri · Rab, 18 Nov</p>
        <p className="mt-2 flex justify-between text-sm tabular-nums">
          <span>2 × Risoles Mayo (isi 10)</span>
          <span className="font-semibold">Rp 90.000</span>
        </p>
      </div>
      <p className="mt-5 flex justify-between text-sm">
        <span className="font-semibold">Risoles Mayo (isi 10)</span>
        <span className="tabular-nums">Sisa 8 dari 10</span>
      </p>
      <div
        role="img"
        aria-label="Kuota terpakai 2 dari 10"
        className="bg-field mt-2 h-3 overflow-hidden rounded-full"
      >
        <div className="bg-brand h-full w-1/5 rounded-full" />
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
        PO Risoles &amp; Bolu · kirim Rab, 18 Nov
      </p>
      <ul className="mt-3 space-y-2 text-sm tabular-nums">
        <li className="bg-field flex justify-between rounded-2xl px-4 py-3">
          <span className="font-semibold">Risoles Mayo (isi 10)</span>
          <span>2 porsi</span>
        </li>
        <li className="bg-field flex justify-between rounded-2xl px-4 py-3">
          <span className="font-semibold">Bolu Pandan</span>
          <span>1 porsi</span>
        </li>
      </ul>
      <p className="bg-sidebar text-sidebar-ink mt-4 rounded-full px-5 py-3 text-center text-sm font-semibold">
        Salin ke WhatsApp
      </p>
      <p className={sample}>Contoh tampilan</p>
    </div>
  );
}
