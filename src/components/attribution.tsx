export const BITBAKI_URL = "https://bitbaki.com";

export function Attribution() {
  return (
    <footer className="text-ink-soft px-4 py-6 text-center text-xs">
      Dibuat dengan Larisin oleh{" "}
      <a
        href={BITBAKI_URL}
        target="_blank"
        rel="noopener"
        className="underline underline-offset-2"
      >
        bitbaki.com
      </a>
    </footer>
  );
}
