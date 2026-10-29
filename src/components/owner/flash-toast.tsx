"use client";

import { useEffect } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { useToast } from "@/components/owner/toast";

const COOKIE = "larisin_flash";

/** Menampilkan pesan yang dititipkan aksi server (`flash`) setelah redirect, lalu menghapusnya. */
export function FlashToast() {
  const toast = useToast();
  const pathname = usePathname();
  const search = useSearchParams().toString();

  useEffect(() => {
    const raw = document.cookie
      .split("; ")
      .find((part) => part.startsWith(`${COOKIE}=`));
    if (!raw) return;
    document.cookie = `${COOKIE}=; path=/; max-age=0`;
    try {
      const flash = JSON.parse(
        decodeURIComponent(raw.slice(COOKIE.length + 1)),
      );
      if (typeof flash.message === "string")
        toast({
          message: flash.message,
          tone: flash.tone === "error" ? "error" : "done",
        });
    } catch {}
  }, [pathname, search, toast]);

  return null;
}
