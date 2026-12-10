import { CheckCircle2, CircleAlert, Info, TriangleAlert } from "lucide-react";

type Tone = "info" | "warning" | "danger" | "success";

const ICON = {
  info: Info,
  warning: TriangleAlert,
  danger: CircleAlert,
  success: CheckCircle2,
} as const;

// Dashboard owner: warna pil. Halaman pemesan: panel tema toko; hanya bahaya yang berwarna.
const OWNER: Record<Tone, string> = {
  info: "bg-pill-neutral text-pill-neutral-ink",
  warning: "bg-pill-warning text-pill-warning-ink",
  danger: "bg-pill-negative text-pill-negative-ink",
  success: "bg-pill-positive text-pill-positive-ink",
};
const STORE: Record<Tone, string> = {
  info: "t-panel",
  warning: "t-panel",
  danger: "t-panel-danger",
  success: "t-panel",
};

/**
 * Pemberitahuan penting untuk pengguna: hal yang harus dibaca sebelum melanjutkan, atau yang
 * mengubah apa yang bisa dilakukan. Pakai ini, bukan paragraf bergaya sendiri. Peringatan dan
 * bahaya dibacakan pembaca layar langsung (role alert); sisanya role status.
 */
export function Alert({
  tone = "info",
  surface = "owner",
  title,
  children,
  className = "",
}: {
  tone?: Tone;
  surface?: "owner" | "store";
  title?: string;
  children: React.ReactNode;
  className?: string;
}) {
  const Icon = ICON[tone];
  const urgent = tone === "warning" || tone === "danger";
  return (
    <div
      role={urgent ? "alert" : "status"}
      className={`flex items-start gap-2.5 p-3 text-sm ${surface === "store" ? STORE[tone] : `rounded-xl ${OWNER[tone]}`} print:bg-transparent! ${className}`}
    >
      <Icon
        aria-hidden
        className={`mt-0.5 size-4 shrink-0 ${surface === "store" && tone === "danger" ? "text-danger" : ""}`}
      />
      <div className="min-w-0">
        {title && <p className="font-semibold">{title}</p>}
        <div className={title ? "mt-0.5" : ""}>{children}</div>
      </div>
    </div>
  );
}
