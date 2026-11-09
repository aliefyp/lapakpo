"use client";

import { useEffect, useId, useRef, useState } from "react";
import {
  searchCustomers,
  type CustomerSuggestion,
} from "@/app/dashboard/pelanggan/actions";
import { suggestionSearch } from "@/lib/domain/customers";
import { displayWa } from "@/lib/domain/whatsapp";

/** Jeda setelah ketikan terakhir sebelum mencari, supaya tidak mencari di tiap huruf. */
const DELAY = 200;

type Field = "name" | "wa";

/**
 * Saran pelanggan untuk dua kolom form pesanan (nama dan nomor WA) yang berbagi satu daftar.
 * Pola combobox: kolom yang aktif memegang daftar (`aria-controls`, `aria-activedescendant`),
 * panah atas/bawah memilih, Enter mengisi, Esc menutup. Hasil pencarian yang datang terlambat
 * (ketikan sudah berganti) dibuang. Daftar hanya muncul setelah pengguna mengetik, jadi isian
 * yang sudah terisi dari awal (mis. dari halaman Pelanggan) tidak memunculkannya.
 */
export function useCustomerSuggest(
  onPick: (customer: CustomerSuggestion) => void,
) {
  const listId = useId();
  const [field, setField] = useState<Field | null>(null);
  const [items, setItems] = useState<CustomerSuggestion[]>([]);
  const [active, setActive] = useState(-1);
  const [message, setMessage] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const request = useRef(0);

  useEffect(() => () => clearTimeout(timer.current), []);

  const close = () => {
    request.current += 1;
    clearTimeout(timer.current);
    setItems([]);
    setActive(-1);
  };

  /** Dipanggil dari `onChange` kolom yang bersangkutan. */
  const type = (which: Field, value: string) => {
    // Terlalu pendek: tidak dicari, dan daftar yang masih terbuka ditutup.
    if (!suggestionSearch(value)) {
      close();
      setMessage("");
      return;
    }
    clearTimeout(timer.current);
    const id = ++request.current;
    timer.current = setTimeout(async () => {
      const rows = await searchCustomers(value);
      if (id !== request.current) return;
      setField(which);
      setItems(rows);
      setActive(-1);
      setMessage(
        rows.length > 0
          ? `${rows.length} pelanggan cocok. Gunakan panah untuk memilih.`
          : "",
      );
    }, DELAY);
  };

  const pick = (customer: CustomerSuggestion) => {
    close();
    onPick(customer);
    setMessage(`Data ${customer.name} terisi. Isinya masih bisa diubah.`);
  };

  const inputProps = (which: Field) => {
    const open = field === which && items.length > 0;
    return {
      role: "combobox" as const,
      autoComplete: "off",
      "aria-autocomplete": "list" as const,
      "aria-expanded": open,
      "aria-controls": open ? listId : undefined,
      "aria-activedescendant":
        open && active >= 0 ? `${listId}-${active}` : undefined,
      onBlur: close,
      onKeyDown: (event: React.KeyboardEvent) => {
        if (!open) return;
        if (event.key === "ArrowDown") {
          event.preventDefault();
          setActive((i) => (i + 1) % items.length);
        } else if (event.key === "ArrowUp") {
          event.preventDefault();
          setActive((i) => (i <= 0 ? items.length - 1 : i - 1));
        } else if (event.key === "Enter" && active >= 0) {
          // Memilih saran, bukan mengirim formulir.
          event.preventDefault();
          pick(items[active]);
        } else if (event.key === "Escape") {
          event.preventDefault();
          close();
        }
      },
    };
  };

  const list = (which: Field) =>
    field === which && items.length > 0 ? (
      <SuggestionList
        id={listId}
        items={items}
        active={active}
        onPick={pick}
        onHover={setActive}
      />
    ) : null;

  /** Pengumuman untuk pembaca layar; pasang sekali di formulir. */
  const status = (
    <p role="status" className="sr-only">
      {message}
    </p>
  );

  return { type, inputProps, list, status };
}

function SuggestionList({
  id,
  items,
  active,
  onPick,
  onHover,
}: {
  id: string;
  items: CustomerSuggestion[];
  active: number;
  onPick: (customer: CustomerSuggestion) => void;
  onHover: (index: number) => void;
}) {
  return (
    <ul
      id={id}
      role="listbox"
      aria-label="Pelanggan yang cocok"
      className="border-line bg-ground shadow-lift absolute inset-x-0 top-full z-20 mt-1 overflow-hidden rounded-xl border"
    >
      {items.map((c, index) => (
        <li
          key={c.id}
          id={`${id}-${index}`}
          role="option"
          aria-selected={index === active}
          // Mouse-down tidak boleh memindahkan fokus, kalau tidak kolom tertutup sebelum klik.
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => onPick(c)}
          onMouseEnter={() => onHover(index)}
          className={`flex min-h-12 cursor-pointer items-center gap-3 px-3 py-2 ${
            index === active ? "bg-field" : ""
          }`}
        >
          <span className="min-w-0 flex-1">
            <span className="block truncate font-semibold">{c.name}</span>
            <span className="text-ink-soft block text-sm tabular-nums">
              {displayWa(c.wa)}
            </span>
          </span>
          <span className="text-ink-soft shrink-0 text-[0.8125rem]">
            {c.orders} pesanan
          </span>
        </li>
      ))}
    </ul>
  );
}
