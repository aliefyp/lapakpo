/**
 * QRIS dinamis dari QRIS statis toko (docs/qris.md). QRIS adalah kode EMV QR berbentuk deretan
 * TLV: 2 digit tag, 2 digit panjang, lalu isi. Statis → dinamis berarti: tag 01 menjadi "12",
 * nominal ditaruh di tag 54, dan CRC16 di tag 63 dihitung ulang. Tag lain (merchant, NMID) tidak
 * disentuh, jadi uang tetap masuk ke rekening yang sama dengan QRIS aslinya.
 */

type Tlv = { tag: string; value: string };

/** CRC-16/CCITT-FALSE, 4 digit heksa huruf besar. */
export function crc16(text: string): string {
  let crc = 0xffff;
  for (let i = 0; i < text.length; i += 1) {
    crc ^= text.charCodeAt(i) << 8;
    for (let bit = 0; bit < 8; bit += 1)
      crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

/** Memecah TLV tingkat atas; null bila ada yang rusak atau tersisa. */
function parseTlv(text: string): Tlv[] | null {
  const out: Tlv[] = [];
  let i = 0;
  while (i < text.length) {
    const tag = text.slice(i, i + 2);
    const length = text.slice(i + 2, i + 4);
    if (!/^\d{2}$/.test(tag) || !/^\d{2}$/.test(length)) return null;
    const end = i + 4 + Number(length);
    if (end > text.length) return null;
    out.push({ tag, value: text.slice(i + 4, end) });
    i = end;
  }
  return out;
}

const encode = (tlvs: Tlv[]) =>
  tlvs
    .map((t) => `${t.tag}${String(t.value.length).padStart(2, "0")}${t.value}`)
    .join("");

export type QrisInfo = {
  /** "static" (tag 01 = 11) atau "dynamic" (12). */
  kind: "static" | "dynamic";
  merchant: string | null;
  /** NMID (nomor ID merchant nasional), bila ada di kode. */
  nmid: string | null;
};

/** Memeriksa bahwa teks ini QRIS yang utuh: format EMV, CRC benar, versi 01. */
export function parseQris(payload: string): QrisInfo | null {
  const text = payload.trim();
  if (text.length < 20 || text.length > 1000 || !text.startsWith("000201"))
    return null;
  if (
    text.slice(-8, -4) !== "6304" ||
    crc16(text.slice(0, -4)) !== text.slice(-4)
  )
    return null;
  const tlvs = parseTlv(text);
  if (!tlvs) return null;
  const get = (tag: string) => tlvs.find((t) => t.tag === tag)?.value;
  const method = get("01");
  if (method !== "11" && method !== "12") return null;
  // Harus ada merchant account (tag 26–51) dan mata uang rupiah (360).
  if (!tlvs.some((t) => t.tag >= "26" && t.tag <= "51")) return null;
  if (get("53") !== "360") return null;
  // NMID ada di sub-tag 02 pada tag merchant account (biasanya 51).
  let nmid: string | null = null;
  for (const t of [...tlvs].reverse()) {
    if (t.tag < "26" || t.tag > "51") continue;
    const id = parseTlv(t.value)?.find((s) => s.tag === "02")?.value;
    if (id && /^ID/i.test(id)) {
      nmid = id;
      break;
    }
  }
  return {
    kind: method === "11" ? "static" : "dynamic",
    merchant: get("59") ?? null,
    nmid,
  };
}

/** Nominal rupiah bulat, paling banyak 13 digit seperti batas tag 54. */
export function validAmount(amount: number): boolean {
  return Number.isInteger(amount) && amount >= 1 && amount <= 9_999_999_999_999;
}

/** QRIS dengan nominal terisi; null bila QRIS dasar atau nominalnya tidak sah. */
export function dynamicQris(payload: string, amount: number): string | null {
  if (!validAmount(amount) || !parseQris(payload)) return null;
  const tlvs = parseTlv(payload.trim())!.filter(
    (t) => t.tag !== "54" && t.tag !== "63",
  );
  for (const t of tlvs) if (t.tag === "01") t.value = "12";
  // Urutan tag menaik: nominal masuk sebelum tag pertama yang nomornya lebih besar dari 54.
  const at = tlvs.findIndex((t) => t.tag > "54");
  tlvs.splice(at === -1 ? tlvs.length : at, 0, {
    tag: "54",
    value: String(amount),
  });
  const body = `${encode(tlvs)}6304`;
  return `${body}${crc16(body)}`;
}

/** Nominal yang terpasang di QRIS (tag 54), untuk pengecekan. */
export function qrisAmount(payload: string): number | null {
  const value = parseTlv(payload)?.find((t) => t.tag === "54")?.value;
  return value ? Number(value) : null;
}
