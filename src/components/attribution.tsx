export const BITBAKI_URL = "https://bitbaki.com";
export const LAPAKPO_URL = "https://lapakpo.com";

const LINK_CLASS = "underline underline-offset-2";

export function Attribution({
  tone = "light",
  bare = false,
}: {
  tone?: "light" | "dark";
  /** Tanpa bungkus footer dan padding: dipakai di dalam footer lain. */
  bare?: boolean;
}) {
  const content = (
    <>
      Dibuat dengan{" "}
      <a
        href={LAPAKPO_URL}
        target="_blank"
        rel="noopener"
        className={LINK_CLASS}
      >
        Lapak PO
      </a>{" "}
      oleh{" "}
      <a
        href={BITBAKI_URL}
        target="_blank"
        rel="noopener"
        className={LINK_CLASS}
      >
        bitbaki.com
      </a>
    </>
  );
  if (bare) return <p>{content}</p>;
  return (
    <footer
      className={`px-4 py-6 text-center text-[0.8125rem] ${tone === "dark" ? "text-sidebar-soft" : "text-ink-soft"}`}
    >
      {content}
    </footer>
  );
}
