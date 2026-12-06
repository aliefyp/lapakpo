"use client";

import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { inputClass } from "@/components/owner/fields";

/**
 * Kolom kata sandi dengan tombol mata untuk menampilkan atau menyembunyikan isinya. Tombolnya
 * sebesar 44 px agar mudah ditekan di HP, dan tidak ikut terkirim saat formulir disubmit.
 */
export function PasswordInput({
  id,
  name,
  autoComplete,
  required,
  invalid,
}: {
  id: string;
  name: string;
  autoComplete: string;
  required?: boolean;
  invalid?: boolean;
}) {
  const [visible, setVisible] = useState(false);
  const label = visible ? "Sembunyikan sandi" : "Tampilkan sandi";
  return (
    <div className="relative">
      <input
        id={id}
        name={name}
        type={visible ? "text" : "password"}
        autoComplete={autoComplete}
        required={required}
        aria-invalid={invalid || undefined}
        className={`${inputClass} pr-12`}
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={label}
        aria-controls={id}
        aria-pressed={visible}
        className="text-ink-soft hover:text-ink focus-visible:outline-ink absolute inset-y-0 right-0 grid w-12 place-items-center rounded-r-xl focus-visible:outline-2 focus-visible:outline-offset-[-2px]"
      >
        {visible ? (
          <EyeOff aria-hidden className="size-5" />
        ) : (
          <Eye aria-hidden className="size-5" />
        )}
      </button>
    </div>
  );
}
