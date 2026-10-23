export const BITBAKI_URL = "https://bitbaki.com";

export function Attribution() {
  return (
    <footer className="px-4 py-6 text-center text-xs text-neutral-500">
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
