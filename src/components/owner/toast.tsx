"use client";

import {
  createContext,
  useCallback,
  useContext,
  useRef,
  useState,
} from "react";
import { CircleAlert, CircleCheck, X } from "lucide-react";

type Toast = {
  id: number;
  message: string;
  tone: "done" | "error";
  action?: { label: string; run: () => void };
};

type Show = (toast: Omit<Toast, "id">) => void;

const ToastContext = createContext<Show>(() => {});

/** Pesan singkat di bawah layar setelah owner bertindak, dengan satu aksi (Urungkan, Coba lagi). */
export function useToast() {
  return useContext(ToastContext);
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toast, setToast] = useState<Toast | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const counter = useRef(0);

  const show = useCallback<Show>((next) => {
    clearTimeout(timer.current);
    counter.current += 1;
    setToast({ ...next, id: counter.current });
    timer.current = setTimeout(() => setToast(null), 7000);
  }, []);

  return (
    <ToastContext.Provider value={show}>
      {children}
      <div
        aria-live="polite"
        data-toast-host
        className="pointer-events-none fixed inset-x-4 bottom-[calc(9rem+env(safe-area-inset-bottom))] z-40 flex justify-center sm:bottom-[calc(5rem+env(safe-area-inset-bottom))] lg:inset-x-auto lg:right-6 lg:bottom-6"
      >
        {toast && (
          <div
            key={toast.id}
            className="bg-ink text-ground shadow-float pointer-events-auto flex w-full max-w-md items-center gap-3 rounded-2xl py-2 pr-2 pl-4 text-sm motion-safe:animate-[toast-in_200ms_cubic-bezier(0.16,1,0.3,1)]"
          >
            {toast.tone === "error" ? (
              <CircleAlert
                aria-hidden
                className="text-pill-negative size-4 shrink-0"
              />
            ) : (
              <CircleCheck aria-hidden className="text-brand size-4 shrink-0" />
            )}
            <span className="min-w-0 flex-1 py-1.5">{toast.message}</span>
            {toast.action && (
              <button
                type="button"
                onClick={() => {
                  setToast(null);
                  toast.action?.run();
                }}
                className="text-brand hover:bg-sidebar-hover h-10 shrink-0 rounded-full px-3 font-semibold"
              >
                {toast.action.label}
              </button>
            )}
            <button
              type="button"
              aria-label="Tutup pesan"
              onClick={() => setToast(null)}
              className="text-sidebar-soft hover:bg-sidebar-hover grid size-10 shrink-0 place-items-center rounded-full"
            >
              <X aria-hidden className="size-4" />
            </button>
          </div>
        )}
      </div>
    </ToastContext.Provider>
  );
}
