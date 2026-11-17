/**
 * Bentuk geometris ceria untuk hiasan (datar, satu warna lewat `currentColor`): lingkaran, setengah
 * lingkaran, cincin, bunga bergelombang, dan kilau empat sudut. Semuanya dekoratif (`aria-hidden`).
 */
type Props = { className?: string };

const base = { "aria-hidden": true, fill: "currentColor" } as const;

export function Disc({ className = "" }: Props) {
  return (
    <svg {...base} viewBox="0 0 100 100" className={className}>
      <circle cx="50" cy="50" r="50" />
    </svg>
  );
}

export function HalfDisc({ className = "" }: Props) {
  return (
    <svg {...base} viewBox="0 0 100 50" className={className}>
      <path d="M0 50a50 50 0 0 1 100 0z" />
    </svg>
  );
}

export function Ring({ className = "" }: Props) {
  return (
    <svg {...base} viewBox="0 0 100 100" className={className}>
      <path
        fillRule="evenodd"
        d="M50 0a50 50 0 1 0 0 100A50 50 0 0 0 50 0zm0 28a22 22 0 1 1 0 44 22 22 0 0 1 0-44z"
      />
    </svg>
  );
}

const BLOB = (() => {
  const lobes = 10;
  const pts: string[] = [];
  for (let i = 0; i <= 120; i++) {
    const a = (i / 120) * Math.PI * 2;
    const r = 42 + 8 * Math.cos(lobes * a);
    pts.push(
      `${(50 + r * Math.cos(a)).toFixed(2)} ${(50 + r * Math.sin(a)).toFixed(2)}`,
    );
  }
  return `M${pts.join("L")}Z`;
})();

export function Blob({ className = "" }: Props) {
  return (
    <svg {...base} viewBox="0 0 100 100" className={className}>
      <path d={BLOB} />
    </svg>
  );
}

export function Sparkle({ className = "" }: Props) {
  return (
    <svg {...base} viewBox="0 0 24 24" className={className}>
      <path d="M12 0c1 8 4 11 12 12-8 1-11 4-12 12-1-8-4-11-12-12 8-1 11-4 12-12z" />
    </svg>
  );
}
