export const ORDER_STATUS_LABEL = {
  baru: "Baru",
  dikonfirmasi: "Dikonfirmasi",
  diproses: "Diproses",
  siap: "Siap",
  dikirim: "Dikirim",
  selesai: "Selesai",
  batal: "Batal",
} as const;

export const PAYMENT_STATUS_LABEL = {
  belum_bayar: "Belum bayar",
  dp: "DP",
  lunas: "Lunas",
} as const;

export const PAYMENT_METHOD_LABEL = {
  transfer: "Transfer",
  qris: "QRIS",
  cod: "COD",
  tunai: "Tunai",
} as const;

export type OrderStatus = keyof typeof ORDER_STATUS_LABEL;
export type PaymentStatusKey = keyof typeof PAYMENT_STATUS_LABEL;
