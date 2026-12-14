"use client";

import { saveMenuLayout } from "@/app/dashboard/menu/actions";
import {
  DragHandle,
  announcements,
  screenReaderInstructions,
  useDragSensors,
} from "@/components/owner/drag";
import { useToast } from "@/components/owner/toast";
import { card } from "@/components/owner/ui";
import {
  DndContext,
  DragOverlay,
  closestCorners,
  pointerWithin,
  useDroppable,
  type CollisionDetection,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import Link from "next/link";
import { useState } from "react";

/** Kunci kelompok "Tanpa kategori" di papan. */
const NONE = "none";

type Group = { id: string; name: string; href: string | null };
type Item = {
  id: string;
  categoryId: string | null;
  name: string;
  node: React.ReactNode;
};
type Layout = Record<string, string[]>;

const cardClass = `${card} hover:bg-gray-50 flex items-center gap-1 p-3 pl-2 transition-colors sm:gap-2`;

/**
 * Daftar menu per kategori. Kartu digeser lewat pegangannya: di dalam kategori untuk mengubah
 * urutan, atau ke kategori lain (termasuk yang masih kosong) untuk memindahkannya.
 */
/**
 * Yang di bawah penunjuk menang. Kartu yang diseret lebih besar dari kategori kosong, jadi
 * closestCorners saja bisa memilih kategori kosong di sebelahnya. Papan ketik tak punya
 * penunjuk, maka jatuh ke closestCorners.
 */
const collision: CollisionDetection = (args) => {
  const hits = pointerWithin(args);
  return hits.length > 0 ? hits : closestCorners(args);
};

export function MenuBoard({
  groups,
  items,
}: {
  groups: Group[];
  items: Item[];
}) {
  const toast = useToast();
  const sensors = useDragSensors();
  const containers = [...groups.map((g) => g.id), NONE];
  const known = new Set(groups.map((g) => g.id));
  const fromServer = (): Layout => {
    const layout: Layout = Object.fromEntries(containers.map((c) => [c, []]));
    for (const item of items)
      layout[
        item.categoryId && known.has(item.categoryId) ? item.categoryId : NONE
      ].push(item.id);
    return layout;
  };
  const signature = JSON.stringify(fromServer());
  const [layout, setLayout] = useState<Layout>(fromServer);
  const [seen, setSeen] = useState(signature);
  const [activeId, setActiveId] = useState<string | null>(null);
  // Data dari server berubah (setelah simpan atau menu baru): ikuti.
  if (seen !== signature) {
    setSeen(signature);
    setLayout(fromServer());
  }
  const byId = new Map(items.map((i) => [i.id, i]));
  const hasCategories = groups.length > 0;

  const containerOf = (id: string, from: Layout = layout) =>
    id in from ? id : Object.keys(from).find((c) => from[c].includes(id));

  function onDragStart({ active }: DragStartEvent) {
    setActiveId(String(active.id));
  }

  /** Lintas kelompok: pindahkan kartu ke kelompok yang sedang dilewati selagi digeser. */
  function onDragOver({ active, over }: DragOverEvent) {
    if (!over) return;
    const activeKey = String(active.id);
    const from = containerOf(activeKey);
    const to = containerOf(String(over.id));
    if (!from || !to || from === to) return;
    setLayout((prev) => {
      const target = prev[to];
      const overIndex = target.indexOf(String(over.id));
      const index = overIndex >= 0 ? overIndex : target.length;
      return {
        ...prev,
        [from]: prev[from].filter((id) => id !== activeKey),
        [to]: [...target.slice(0, index), activeKey, ...target.slice(index)],
      };
    });
  }

  async function onDragEnd({ active, over }: DragEndEvent) {
    setActiveId(null);
    const activeKey = String(active.id);
    let next = layout;
    const container = containerOf(activeKey);
    if (over && container) {
      const overKey = String(over.id);
      const oldIndex = layout[container].indexOf(activeKey);
      const newIndex = layout[container].indexOf(overKey);
      if (newIndex >= 0 && oldIndex !== newIndex)
        next = {
          ...layout,
          [container]: arrayMove(layout[container], oldIndex, newIndex),
        };
    }
    setLayout(next);
    if (JSON.stringify(next) === seen) return;
    const result = await saveMenuLayout(
      containers.map((c) => ({
        categoryId: c === NONE ? null : c,
        productIds: next[c],
      })),
    );
    if (!result.ok) setLayout(JSON.parse(seen) as Layout);
    toast({ message: result.message, tone: result.ok ? "done" : "error" });
  }

  const label = (id: string | number) =>
    byId.get(String(id))?.name ??
    groups.find((g) => g.id === id)?.name ??
    (id === NONE ? "Tanpa kategori" : "");
  const active = activeId ? byId.get(activeId) : null;

  return (
    <DndContext
      id="menu-papan"
      sensors={sensors}
      collisionDetection={collision}
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDragEnd={onDragEnd}
      onDragCancel={() => {
        setActiveId(null);
        setLayout(JSON.parse(seen) as Layout);
      }}
      accessibility={{
        announcements: announcements(label),
        screenReaderInstructions,
      }}
    >
      <div className="flex flex-col gap-6">
        {containers.map((c) => {
          const group = groups.find((g) => g.id === c);
          // Tanpa kategori sama sekali: daftar biasa tanpa judul.
          if (c === NONE && !hasCategories)
            return <Section key={c} id={c} ids={layout[c]} byId={byId} />;
          // "Tanpa kategori" yang kosong tidak perlu tampil kecuali sedang ada yang diseret.
          if (c === NONE && layout[c].length === 0 && !activeId) return null;
          return (
            <Section
              key={c}
              id={c}
              ids={layout[c]}
              byId={byId}
              title={group?.name ?? "Tanpa kategori"}
              href={group?.href ?? null}
            />
          );
        })}
      </div>
      <DragOverlay>
        {active ? (
          <div className={`${cardClass} shadow-float cursor-grabbing`}>
            <span className="size-11 shrink-0" />
            <div className="flex min-w-0 flex-1 items-center gap-3 sm:gap-4">
              {active.node}
            </div>
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}

function Section({
  id,
  ids,
  byId,
  title,
  href,
}: {
  id: string;
  ids: string[];
  byId: Map<string, Item>;
  title?: string;
  href?: string | null;
}) {
  const { setNodeRef, isOver } = useDroppable({ id });
  return (
    <section aria-label={title}>
      {title && (
        <h2 className="mb-2 flex items-baseline gap-2 text-sm font-semibold">
          {href ? (
            <Link href={href} className="hover:underline">
              {title}
            </Link>
          ) : (
            title
          )}
          <span className="text-ink-soft font-normal tabular-nums">
            {ids.length}
          </span>
        </h2>
      )}
      <SortableContext items={ids} strategy={verticalListSortingStrategy}>
        <ul
          ref={setNodeRef}
          className={`grid grid-cols-1 gap-3 rounded-2xl ${ids.length === 0 ? "min-h-16" : ""} ${isOver && ids.length === 0 ? "bg-ink/5" : ""}`}
        >
          {ids.length === 0 && (
            <li className="text-ink-soft border-control grid place-items-center rounded-2xl border border-dashed p-4 text-sm">
              Geser menu ke sini
            </li>
          )}
          {ids.map((itemId) => {
            const item = byId.get(itemId);
            return item ? <Card key={itemId} item={item} /> : null;
          })}
        </ul>
      </SortableContext>
    </section>
  );
}

function Card({ item }: { item: Item }) {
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
      className={`${cardClass} ${isDragging ? "opacity-40" : ""}`}
    >
      <DragHandle
        label={item.name}
        ref={setActivatorNodeRef}
        {...attributes}
        {...listeners}
      />
      <div className="flex min-w-0 flex-1 items-center gap-3 sm:gap-4">
        {item.node}
      </div>
    </li>
  );
}
