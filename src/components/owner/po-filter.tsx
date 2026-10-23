"use client";

import { useRouter } from "next/navigation";

export function PoFilter({
  options,
  value,
  baseHref,
}: {
  options: { id: string; title: string }[];
  value: string;
  baseHref: string;
}) {
  const router = useRouter();
  return (
    <label className="flex items-center gap-2">
      <span className="text-ink-soft text-sm font-semibold">PO</span>
      <select
        value={value}
        onChange={(event) => {
          const url = new URL(baseHref, window.location.origin);
          if (event.target.value)
            url.searchParams.set("po", event.target.value);
          router.replace(`${url.pathname}${url.search}`, { scroll: false });
        }}
        className="border-line bg-ground h-11 min-w-0 flex-1 rounded-md border-2 px-2 font-semibold"
      >
        <option value="">Semua PO</option>
        {options.map((po) => (
          <option key={po.id} value={po.id}>
            {po.title}
          </option>
        ))}
      </select>
    </label>
  );
}
