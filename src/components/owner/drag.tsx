"use client";

import { GripVertical } from "lucide-react";
import {
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type Announcements,
} from "@dnd-kit/core";
import { sortableKeyboardCoordinates } from "@dnd-kit/sortable";

/**
 * Sensor seret: mouse setelah bergeser sedikit, layar sentuh setelah ditahan sebentar (supaya
 * menggulir tetap bisa), dan papan ketik (Spasi untuk mengangkat, panah untuk memindah).
 */
export function useDragSensors() {
  return useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 180, tolerance: 8 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );
}

/** Pengumuman pembaca layar dalam bahasa Indonesia. */
export function announcements(
  label: (id: string | number) => string,
): Announcements {
  return {
    onDragStart: ({ active }) => `Mengangkat ${label(active.id)}.`,
    onDragOver: ({ active, over }) =>
      over ? `${label(active.id)} di atas ${label(over.id)}.` : undefined,
    onDragEnd: ({ active, over }) =>
      over
        ? `${label(active.id)} dilepas di dekat ${label(over.id)}.`
        : `${label(active.id)} dilepas.`,
    onDragCancel: ({ active }) => `Pemindahan ${label(active.id)} dibatalkan.`,
  };
}

export const screenReaderInstructions = {
  draggable:
    "Tekan Spasi untuk mengangkat, panah untuk memindah, Spasi lagi untuk melepas, Esc untuk batal.",
};

/** Pegangan seret; hanya pegangan ini yang menangkap sentuhan, sisa kartu tetap bisa digulir. */
export function DragHandle({
  label,
  ...props
}: { label: string } & React.ComponentProps<"button">) {
  return (
    <button
      type="button"
      aria-label={`Geser ${label}`}
      {...props}
      className="text-ink-soft hover:bg-active hover:text-ink -ml-1 grid size-11 shrink-0 cursor-grab touch-none place-items-center rounded-full active:cursor-grabbing"
    >
      <GripVertical aria-hidden className="size-5" />
    </button>
  );
}
