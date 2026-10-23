"use client";

export const inputClass =
  "block h-12 w-full rounded-md border-2 border-line bg-ground px-3 text-base text-ink focus:border-accent focus:outline-none aria-invalid:border-danger";
export const sectionTitle =
  "text-xl font-extrabold uppercase [font-stretch:75%]";

export function Field({
  label,
  htmlFor,
  error,
  hint,
  children,
}: {
  label: string;
  htmlFor: string;
  error?: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label htmlFor={htmlFor} className="mb-1.5 block font-semibold">
        {label}
      </label>
      {children}
      {error ? (
        <p className="text-danger mt-1.5 text-sm font-semibold">{error}</p>
      ) : (
        hint && <p className="text-ink-soft mt-1.5 text-sm">{hint}</p>
      )}
    </div>
  );
}

/** Input rupiah: menampilkan pemisah ribuan, mengirim angka apa adanya (server membuang non-digit). */
export function MoneyInput({
  id,
  value,
  onChange,
  name = id,
}: {
  id: string;
  value: string;
  onChange: (v: string) => void;
  name?: string;
}) {
  const digits = value.replace(/\D/g, "");
  return (
    <div className="relative">
      <span
        aria-hidden
        className="text-ink-soft pointer-events-none absolute inset-y-0 left-3 flex items-center"
      >
        Rp
      </span>
      <input
        id={id}
        name={name}
        inputMode="numeric"
        value={digits ? Number(digits).toLocaleString("id-ID") : ""}
        onChange={(e) => onChange(e.target.value)}
        placeholder="0"
        className={`${inputClass} pl-10 tabular-nums`}
      />
    </div>
  );
}
