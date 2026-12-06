"use client";

import { useState } from "react";
import { DndContext, closestCenter, type DragEndEvent } from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  verticalListSortingStrategy,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useToast } from "@/components/owner/toast";
import { card } from "@/components/owner/ui";
import {
  DragHandle,
  announcements,
  screenReaderInstructions,
  useDragSensors,
} from "@/components/owner/drag";
import { reorderCategories } from "@/app/dashboard/menu/actions";

type Item = { id: string; name: string; node: React.ReactNode };

/** Daftar kategori yang urutannya bisa digeser; urutan baru langsung disimpan. */
export function SortableCategories({ items }: { items: Item[] }) {
  const toast = useToast();
  const sensors = useDragSensors();
  const serverOrder = items.map((i) => i.id).join(",");
  const [order, setOrder] = useState(() => items.map((i) => i.id));
  const [seen, setSeen] = useState(serverOrder);
  // Data dari server berubah (mis. kategori baru): ikuti.
  if (seen !== serverOrder) {
    setSeen(serverOrder);
    setOrder(items.map((i) => i.id));
  }
  const byId = new Map(items.map((i) => [i.id, i]));
  const ids = order.filter((id) => byId.has(id));

  async function onDragEnd({ active, over }: DragEndEvent) {
    if (!over || active.id === over.id) return;
    const before = ids;
    const next = arrayMove(
      ids,
      ids.indexOf(String(active.id)),
      ids.indexOf(String(over.id)),
    );
    setOrder(next);
    const result = await reorderCategories(next);
    if (!result.ok) setOrder(before);
    toast({ message: result.message, tone: result.ok ? "done" : "error" });
  }

  return (
    <DndContext
      id="kategori-urutan"
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={onDragEnd}
      accessibility={{
        announcements: announcements((id) => byId.get(String(id))?.name ?? ""),
        screenReaderInstructions,
      }}
    >
      <SortableContext items={ids} strategy={verticalListSortingStrategy}>
        <ul className="grid gap-3">
          {ids.map((id) => (
            <Row key={id} item={byId.get(id)!} />
          ))}
        </ul>
      </SortableContext>
    </DndContext>
  );
}

function Row({ item }: { item: Item }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: item.id });
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={`${card} flex items-center gap-1 pl-2 transition-colors hover:bg-gray-50 ${isDragging ? "shadow-float relative z-10 opacity-90" : ""}`}
    >
      <DragHandle
        label={item.name}
        ref={setActivatorNodeRef}
        {...attributes}
        {...listeners}
      />
      <div className="min-w-0 flex-1">{item.node}</div>
    </li>
  );
}
