import { useId } from "react";

/**
 * Tepi bergelombang kanopi lapak: setengah lingkaran berderet, motif satu-satunya di halaman ini.
 * Warna mengikuti `currentColor`. `down` menggantung di bawah tepi (gelombang menonjol keluar),
 * `up` naik dari tepi (gelombang memotong ke dalam permukaan di atasnya).
 */
export function Scallop({
  direction = "down",
  radius = 18,
  className = "",
}: {
  direction?: "down" | "up";
  radius?: number;
  className?: string;
}) {
  const id = useId();
  const d = 2 * radius;
  const sweep = direction === "down" ? 0 : 1;
  return (
    <svg
      aria-hidden
      width="100%"
      height={radius}
      className={`block ${className}`}
      fill="currentColor"
    >
      <defs>
        <pattern
          id={id}
          width={d}
          height={radius}
          patternUnits="userSpaceOnUse"
        >
          <path
            d={
              direction === "down"
                ? `M0 0 A${radius} ${radius} 0 0 ${sweep} ${d} 0 Z`
                : `M0 ${radius} A${radius} ${radius} 0 0 ${sweep} ${d} ${radius} Z`
            }
          />
        </pattern>
      </defs>
      <rect width="100%" height={radius} fill={`url(#${id})`} />
    </svg>
  );
}
