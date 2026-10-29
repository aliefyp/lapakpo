"use client";

import { createContext, useContext } from "react";
import { customerChatText, type ChatContext } from "@/lib/domain/kitchen";
import type { DashboardOrder } from "@/lib/owner";
import { waLink } from "@/lib/domain/whatsapp";

const Context = createContext<ChatContext>({});

/** Info toko dan PO yang dipakai pesan awal tombol Chat di seluruh kartu dan tabel pesanan. */
export function ChatProvider({
  value,
  children,
}: {
  value: ChatContext;
  children: React.ReactNode;
}) {
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

/** Link WhatsApp ke pemesan dengan pesan awal sesuai status pesanannya. */
export function useChatHref() {
  const ctx = useContext(Context);
  return (order: DashboardOrder) =>
    waLink(order.customer_wa, customerChatText(order, ctx));
}
