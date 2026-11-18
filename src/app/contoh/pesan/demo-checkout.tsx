"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import {
  SAMPLE_ORDERS,
  deliveryList,
  productionRecap,
} from "@/components/landing/sample-orders";
import { SignupLink } from "@/components/landing/signup-link";
import { resolveLines } from "@/lib/cart/lines";
import { useCart } from "@/lib/cart/store";
import { formatRupiah } from "@/lib/domain/format";
import { orderMessage } from "@/lib/domain/whatsapp";
import type { MenuItem } from "@/lib/storefront";
import { DEMO_PO_ID } from "../data";

const input = "t-input block h-12 w-full px-3 text-base";
const noSubscribe = () => () => {};

/**
 * Lanjutan toko contoh: form, pesan WhatsApp, lalu rekap yang dilihat pemilik toko. Semuanya terjadi
 * di browser ini; tidak ada yang disimpan atau dikirim.
 */
export function DemoCheckout({
  items,
  storeName,
  poTitle,
  deliveryDate,
}: {
  items: MenuItem[];
  storeName: string;
  poTitle: string;
  deliveryDate: string;
}) {
  const hydrated = useSyncExternalStore(
    noSubscribe,
    () => true,
    () => false,
  );
  const cart = useCart(DEMO_PO_ID);
  const lines = resolveLines(cart, items);
  const [name, setName] = useState("Contoh Rina");
  const [delivery, setDelivery] = useState(false);
  const [address, setAddress] = useState("Jl. Contoh No. 1");
  const [placed, setPlaced] = useState(false);
  const result = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (placed) result.current?.focus();
  }, [placed]);

  if (!hydrated) return null;

  if (lines.length === 0)
    return (
      <section className="t-panel mx-4 mt-2 p-5">
        <h1 className="t-heading text-2xl">Belum ada produk dipilih</h1>
        <p className="text-ink-soft mt-2">
          Pilih produk dulu di toko contoh, lalu lanjut ke sini.
        </p>
        <Link
          href="/contoh"
          className="t-btn mt-4 inline-flex h-12 items-center px-5"
        >
          Kembali ke toko contoh
        </Link>
      </section>
    );

  const customer = name.trim() || "Contoh Rina";
  const orderLines = lines.map((line) => ({
    name: line.item.name,
    qty: line.qty,
    price: line.item.price,
  }));
  const subtotal = orderLines.reduce((sum, l) => sum + l.price * l.qty, 0);
  const place = address.trim() || "Jl. Contoh No. 1";
  const orders = [
    ...SAMPLE_ORDERS,
    {
      name: customer,
      items: orderLines.map((l) => [l.name, l.qty] as const),
      address: delivery ? place : undefined,
    },
  ];
  const message = orderMessage({
    storeName,
    poTitle,
    code: "CONTOH",
    customerName: customer,
    customerWa: "6281200000000",
    deliveryDate,
    fulfillment: delivery ? "delivery" : "pickup",
    address: delivery ? place : null,
    items: orderLines,
    subtotal,
    shipping: "free",
    orderUrl: "lapakpo.com/contoh",
  }).replaceAll("*", "");

  if (!placed)
    return (
      <form
        className="flex flex-col gap-5 px-4 pt-2 pb-6"
        onSubmit={(event) => {
          event.preventDefault();
          setPlaced(true);
        }}
      >
        <div>
          <h1 className="t-heading text-3xl">Data pemesan</h1>
          <p className="text-ink-soft mt-2">
            Ini contoh. Tidak ada pesanan atau pesan yang dikirim.
          </p>
        </div>
        <ul className="t-panel space-y-1 p-4 tabular-nums">
          {orderLines.map((line) => (
            <li key={line.name} className="flex justify-between gap-3">
              <span>
                {line.name} × {line.qty}
              </span>
              <span>{formatRupiah(line.price * line.qty)}</span>
            </li>
          ))}
          <li className="flex justify-between gap-3 pt-1 font-bold">
            <span>Subtotal</span>
            <span>{formatRupiah(subtotal)}</span>
          </li>
        </ul>
        <div>
          <label htmlFor="nama" className="mb-1.5 block font-semibold">
            Nama
          </label>
          <input
            id="nama"
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={40}
            className={input}
          />
        </div>
        <div>
          <label htmlFor="wa" className="mb-1.5 block font-semibold">
            Nomor WhatsApp
          </label>
          <input id="wa" value="0812 0000 0000" readOnly className={input} />
        </div>
        <fieldset>
          <legend className="mb-2 font-semibold">Cara terima</legend>
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                ["Ambil sendiri", false],
                ["Diantar", true],
              ] as const
            ).map(([label, value]) => (
              <label
                key={label}
                className="t-choice flex h-12 cursor-pointer items-center justify-center"
              >
                <input
                  type="radio"
                  name="terima"
                  checked={delivery === value}
                  onChange={() => setDelivery(value)}
                  className="sr-only"
                />
                {label}
              </label>
            ))}
          </div>
        </fieldset>
        {delivery && (
          <div>
            <label htmlFor="alamat" className="mb-1.5 block font-semibold">
              Alamat
            </label>
            <input
              id="alamat"
              value={address}
              onChange={(event) => setAddress(event.target.value)}
              maxLength={60}
              className={input}
            />
          </div>
        )}
        <button type="submit" className="t-btn h-12 w-full text-lg">
          Pesan
        </button>
      </form>
    );

  return (
    <div className="flex flex-col gap-8 px-4 pt-2 pb-6">
      <div>
        <h1
          ref={result}
          tabIndex={-1}
          className="t-heading text-3xl outline-none"
        >
          Pesanan tercatat
        </h1>
        <p className="text-ink-soft mt-2">
          Kuota sudah berkurang. Di toko sungguhan, pemesan lalu mengetuk satu
          tombol untuk mengirim ringkasan ini ke WhatsApp-mu.
        </p>
      </div>

      <section aria-labelledby="pesan-wa">
        <h2 id="pesan-wa" className="t-heading text-2xl">
          Pesan di WhatsApp
        </h2>
        <p className="t-panel mt-3 p-4 text-sm leading-relaxed break-words whitespace-pre-line">
          {message}
        </p>
      </section>

      <section aria-labelledby="sisi-owner">
        <h2 id="sisi-owner" className="t-heading text-2xl">
          Yang kamu lihat sebagai pemilik toko
        </h2>
        <p className="text-ink-soft mt-2">
          Pesananmu ikut dihitung bersama {SAMPLE_ORDERS.length} pesanan contoh.
        </p>
        <h3 className="t-title mt-5 text-lg">Rekap produksi</h3>
        <ul className="t-panel mt-2 p-4">
          {productionRecap(orders).map((row) => (
            <li
              key={row.name}
              className="flex items-baseline justify-between gap-3 py-1"
            >
              <span>{row.name}</span>
              <span className="t-price text-2xl">× {row.qty}</span>
            </li>
          ))}
        </ul>
        <h3 className="t-title mt-5 text-lg">Daftar antar</h3>
        <ul className="t-panel mt-2 p-4">
          {deliveryList(orders).map((row) => (
            <li
              key={row.name}
              className="flex flex-wrap justify-between gap-x-3 py-1"
            >
              <span className="font-semibold">{row.name}</span>
              <span>{row.address}</span>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="bikin-toko-judul" className="t-panel p-5">
        <h2 id="bikin-toko-judul" className="t-heading text-2xl">
          Mau rekap seperti ini?
        </h2>
        <SignupLink
          from="contoh"
          className="t-btn mt-4 inline-flex min-h-12 items-center gap-2 px-5 py-2"
        >
          Daftar gratis dengan Google
          <ArrowRight aria-hidden className="size-5" />
        </SignupLink>
        <Link
          href="/contoh"
          className="text-ink-soft mt-2 flex min-h-11 items-center text-sm font-semibold underline underline-offset-2"
        >
          Kembali ke toko contoh
        </Link>
      </section>
    </div>
  );
}
