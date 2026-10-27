/**
 * Tanda Larisin: label harga miring dengan lubang tali, senyum, dan satu titik kilau. Satu warna
 * (currentColor); lubang dan senyum adalah potongan (evenodd), jadi warna latar tampil di sana.
 * Sumber: larisin-logo-export (larisin-mark-*.svg), viewBox 100.
 */
export function LarisinMark({ className = "size-6" }: { className?: string }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 100 100"
      className={className}
      fill="currentColor"
    >
      <g transform="rotate(-15 50 50)">
        <path
          fillRule="evenodd"
          d="M20.5 46 L34 30.5 Q36 28 39.5 28 L76 28 Q82 28 82 34 L82 66 Q82 72 76 72 L39.5 72 Q36 72 34 69.5 L20.5 54 Q17.5 50 20.5 46 Z M27.5 50 A4.5 4.5 0 1 0 36.5 50 A4.5 4.5 0 1 0 27.5 50 Z M48.34 50.51 L49.24 51.46 L50.15 52.34 L51.07 53.14 L52.00 53.87 L52.95 54.52 L53.92 55.10 L54.90 55.59 L55.89 56.00 L56.90 56.33 L57.93 56.56 L58.96 56.70 L60.00 56.75 L61.04 56.70 L62.07 56.56 L63.10 56.33 L64.11 56.00 L65.10 55.59 L66.08 55.10 L67.05 54.52 L68.00 53.87 L68.93 53.14 L69.85 52.34 L70.76 51.46 L71.66 50.51 A2.25 2.25 0 0 0 68.34 47.49 L67.57 48.29 L66.81 49.02 L66.07 49.67 L65.34 50.24 L64.62 50.73 L63.92 51.15 L63.23 51.50 L62.56 51.78 L61.90 51.99 L61.26 52.13 L60.63 52.22 L60.00 52.25 L59.37 52.22 L58.74 52.13 L58.10 51.99 L57.44 51.78 L56.77 51.50 L56.08 51.15 L55.38 50.73 L54.66 50.24 L53.93 49.67 L53.19 49.02 L52.43 48.29 L51.66 47.49 A2.25 2.25 0 0 0 48.34 50.51 Z"
        />
      </g>
      <circle cx="86" cy="15" r="4.5" />
    </svg>
  );
}
