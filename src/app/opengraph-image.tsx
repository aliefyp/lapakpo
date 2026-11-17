import { ImageResponse } from "next/og";

export const alt = "Lapak PO: pre-order rapi, tanpa rekap chat";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** Gambar pratinjau saat tautan dibagikan: navy dengan judul dan blok lime, searah beranda. */
export default function OpengraphImage() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        background: "#1f2030",
        color: "#ffffff",
        padding: 72,
        fontFamily: "sans-serif",
      }}
    >
      <div style={{ display: "flex", fontSize: 44, fontWeight: 800 }}>
        lapak
        <span style={{ color: "#d4ef6a" }}>po</span>
      </div>
      <div style={{ display: "flex", flexDirection: "column" }}>
        <div style={{ fontSize: 96, fontWeight: 800, lineHeight: 1.05 }}>
          Pre-order rapi,
        </div>
        <div
          style={{
            display: "flex",
            marginTop: 8,
            alignSelf: "flex-start",
            background: "#d4ef6a",
            color: "#1f2030",
            fontSize: 96,
            fontWeight: 800,
            lineHeight: 1.05,
            padding: "0 24px",
            borderRadius: 24,
          }}
        >
          tanpa rekap chat.
        </div>
      </div>
      <div style={{ fontSize: 32, color: "#a4a5b8" }}>
        Satu link toko untuk PO makanan, baju, jastip, dan lainnya
      </div>
    </div>,
    size,
  );
}
