export const BITBAKI_URL = "https://bitbaki.com";
export const LAPAKPO_URL = "https://lapakpo.com";

const LINK_CLASS = "inline-block py-2 underline underline-offset-2";

export function Attribution() {
  return (
    <footer className="text-ink-soft px-4 py-6 text-center text-xs">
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
    </footer>
  );
}
