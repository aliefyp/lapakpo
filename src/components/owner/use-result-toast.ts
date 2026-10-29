"use client";

import { useEffect } from "react";
import { useToast } from "@/components/owner/toast";

type FormResult = { error?: string; fields?: object; saved?: boolean };

/**
 * Form panjang menaruh galatnya di atas, di luar layar saat tombol simpan ditekan. Toast
 * memastikan hasilnya terlihat; `saved` dipakai form yang tetap di halaman setelah menyimpan.
 */
export function useResultToast(state: FormResult, savedMessage?: string) {
  const toast = useToast();
  useEffect(() => {
    if (state.error) toast({ message: state.error, tone: "error" });
    else if (state.fields && Object.keys(state.fields).length > 0)
      toast({
        message: "Ada isian yang belum benar. Periksa tanda merah di formulir.",
        tone: "error",
      });
    else if (state.saved && savedMessage)
      toast({ message: savedMessage, tone: "done" });
  }, [state, savedMessage, toast]);
}
