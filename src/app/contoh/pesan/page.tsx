import { Suspense } from "react";
import { connection } from "next/server";
import type { Metadata } from "next";
import { StoreSkeleton } from "@/components/store/skeleton";
import { StoreShell } from "@/components/store/store-shell";
import { DEMO_ITEMS, DEMO_STORE, demoPreOrder } from "../data";
import { DemoCheckout } from "./demo-checkout";

export const metadata: Metadata = {
  title: "Contoh pesanan · Lapak PO",
  description:
    "Lihat perjalanan pesanan dari pemesan sampai rekap pemilik toko.",
};

export default function DemoOrderPage() {
  return (
    <Suspense fallback={<StoreSkeleton />}>
      <DemoOrder />
    </Suspense>
  );
}

async function DemoOrder() {
  await connection();
  const po = demoPreOrder();
  return (
    <StoreShell store={DEMO_STORE} showChat={false}>
      <DemoCheckout
        items={DEMO_ITEMS}
        storeName={DEMO_STORE.name}
        poTitle={po.title.replace(/^PO /, "")}
        deliveryDate={po.delivery_date}
      />
    </StoreShell>
  );
}
