"use client";

import { useEffect, useRef, useState } from "react";
import { LoaderCircle, LocateFixed, MapPin, X } from "lucide-react";
import {
  DEFAULT_CENTER,
  pointMapsUrl,
  type Point,
} from "@/lib/domain/location";

const API_KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;

/** Kelas tombol dan lembar: pemesan memakai gaya tema toko, owner memakai gaya dashboard. */
export type PickerClasses = {
  primary: string;
  secondary: string;
  text: string;
  sheet: string;
  /** Bingkai kolom cari tempat, mengikuti gaya input tema. */
  input: string;
};

/**
 * Titik lokasi opsional untuk sebuah alamat. Nilainya dikirim lewat input tersembunyi
 * `<prefix>_lat` dan `<prefix>_lng` (kosong bila tidak ada titik).
 *
 * Dengan API key Google Maps: lembar peta dengan pin tetap di tengah (peta yang digeser, seperti
 * aplikasi ojek), pencarian tempat, dan tombol lokasi saya; titik baru tersimpan setelah
 * "Pakai titik ini". Tanpa API key (lokal, tes): hanya lokasi perangkat.
 */
export function LocationPicker({
  prefix,
  initial,
  center,
  label,
  hint,
  classes,
}: {
  prefix: string;
  initial: Point | null;
  /** Pusat awal peta bila belum ada titik, mis. lokasi toko. */
  center?: Point | null;
  label: string;
  hint?: string;
  classes: PickerClasses;
}) {
  const [point, setPoint] = useState<Point | null>(initial);
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [opened, setOpened] = useState(false);

  async function locateDevice() {
    setError(null);
    setLocating(true);
    try {
      setPoint(await devicePoint());
    } catch (e) {
      setError(geoMessage(e));
    } finally {
      setLocating(false);
    }
  }

  function open() {
    setError(null);
    if (!API_KEY) {
      void locateDevice();
      return;
    }
    setOpened(true);
    dialog.current?.showModal();
  }

  const id = `${prefix}-point`;
  return (
    <div role="group" aria-labelledby={`${id}-label`}>
      <p id={`${id}-label`} className="font-semibold">
        {label}
      </p>
      {hint && <p className="text-ink-soft mt-0.5 text-sm">{hint}</p>}
      <input type="hidden" name={`${prefix}_lat`} value={point?.lat ?? ""} />
      <input type="hidden" name={`${prefix}_lng`} value={point?.lng ?? ""} />

      {point ? (
        <div className="mt-2 flex flex-wrap items-center gap-x-1 gap-y-2">
          <p className="me-auto inline-flex min-w-0 items-center gap-1.5 text-sm font-medium">
            <MapPin aria-hidden className="text-accent size-4 shrink-0" />
            <span>Titik lokasi tersimpan</span>
            <a
              href={pointMapsUrl(point)}
              target="_blank"
              rel="noopener"
              className="text-ink-soft underline"
            >
              Lihat
            </a>
          </p>
          <button type="button" onClick={open} className={classes.text}>
            {locating ? "Mencari…" : "Ubah"}
          </button>
          <button
            type="button"
            onClick={() => setPoint(null)}
            className={classes.text}
          >
            Hapus
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={open}
          disabled={locating}
          className={`${classes.secondary} mt-2`}
        >
          {locating ? (
            <LoaderCircle aria-hidden className="size-4 animate-spin" />
          ) : API_KEY ? (
            <MapPin aria-hidden className="size-4" />
          ) : (
            <LocateFixed aria-hidden className="size-4" />
          )}
          {locating
            ? "Mencari lokasi…"
            : API_KEY
              ? "Tandai di peta"
              : "Pakai lokasi saya sekarang"}
        </button>
      )}
      {error && (
        <p role="alert" className="text-danger mt-1.5 text-sm font-medium">
          {error}
        </p>
      )}

      {API_KEY && (
        <dialog
          ref={dialog}
          aria-label={label}
          onClick={(e) => {
            if (e.target === e.currentTarget) dialog.current?.close();
          }}
          className={`${classes.sheet} text-ink m-0 mt-auto w-full max-w-none p-0 backdrop:bg-black/45 sm:m-auto sm:max-w-lg`}
        >
          {opened && (
            <MapSheet
              apiKey={API_KEY}
              start={point ?? center ?? null}
              classes={classes}
              onPick={(p) => {
                setPoint(p);
                dialog.current?.close();
              }}
              onClose={() => dialog.current?.close()}
            />
          )}
        </dialog>
      )}
    </div>
  );
}

function MapSheet({
  apiKey,
  start,
  classes,
  onPick,
  onClose,
}: {
  apiKey: string;
  start: Point | null;
  classes: PickerClasses;
  onPick: (p: Point) => void;
  onClose: () => void;
}) {
  const mapEl = useRef<HTMLDivElement>(null);
  const searchEl = useRef<HTMLDivElement>(null);
  const map = useRef<google.maps.Map | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        await loadMaps(apiKey);
        const { Map } = (await google.maps.importLibrary(
          "maps",
        )) as google.maps.MapsLibrary;
        if (cancelled || !mapEl.current) return;
        const m = new Map(mapEl.current, {
          center: start ?? DEFAULT_CENTER,
          zoom: start ? 17 : 12,
          disableDefaultUI: true,
          zoomControl: true,
          clickableIcons: false,
          gestureHandling: "greedy",
        });
        map.current = m;
        setState("ready");

        const places = (await google.maps.importLibrary(
          "places",
        )) as google.maps.PlacesLibrary;
        if (cancelled || !searchEl.current) return;
        const search = new places.PlaceAutocompleteElement({
          includedRegionCodes: ["id"],
        });
        search.setAttribute(
          "placeholder",
          "Cari jalan, perumahan, atau tempat",
        );
        // Tanpa ini Google mengikuti mode gelap perangkat; bingkai dan warna datang dari tema.
        Object.assign(search.style, {
          width: "100%",
          colorScheme: "light",
          backgroundColor: "transparent",
          color: "var(--ink)",
          border: "0",
          borderRadius: "0",
          fontFamily: "inherit",
        });
        search.addEventListener("gmp-select", async (event) => {
          const prediction = (
            event as unknown as {
              placePrediction: google.maps.places.PlacePrediction;
            }
          ).placePrediction;
          const place = prediction.toPlace();
          await place.fetchFields({ fields: ["location", "viewport"] });
          if (place.viewport) m.fitBounds(place.viewport);
          else if (place.location) {
            m.setCenter(place.location);
            m.setZoom(17);
          }
        });
        searchEl.current.replaceChildren(search);
      } catch {
        if (!cancelled) setState("failed");
      }
    })();
    return () => {
      cancelled = true;
    };
    // Peta dibuat sekali per lembar; titik awal hanya dipakai saat pertama dibuka.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [apiKey]);

  async function locate() {
    setError(null);
    setLocating(true);
    try {
      const p = await devicePoint();
      if (map.current) {
        map.current.setCenter(p);
        map.current.setZoom(18);
      } else {
        onPick(p);
      }
    } catch (e) {
      setError(geoMessage(e));
    } finally {
      setLocating(false);
    }
  }

  function pick() {
    const c = map.current?.getCenter();
    if (!c) return;
    onPick({
      lat: Math.round(c.lat() * 1e6) / 1e6,
      lng: Math.round(c.lng() * 1e6) / 1e6,
    });
  }

  return (
    <div className="flex max-h-[100dvh] flex-col px-5 pt-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <h2 className="text-xl font-bold">Tandai lokasi</h2>
          <p className="text-ink-soft mt-0.5 text-sm">
            Geser peta sampai pin tepat di lokasi.
          </p>
        </div>
        <button
          type="button"
          aria-label="Tutup"
          onClick={onClose}
          className="text-ink-soft hover:text-ink -mt-1 -mr-2 grid size-11 shrink-0 place-items-center"
        >
          <X aria-hidden className="size-5" />
        </button>
      </div>

      {state !== "failed" && (
        <div
          ref={searchEl}
          className={`${classes.input} map-search mt-3 min-h-12 overflow-hidden`}
        />
      )}

      <div className="relative mt-3 h-[min(55dvh,24rem)] overflow-hidden rounded-xl bg-black/5">
        <div ref={mapEl} className="absolute inset-0" />
        {state === "loading" && (
          <p className="text-ink-soft absolute inset-0 grid place-items-center text-sm">
            <span className="inline-flex items-center gap-2">
              <LoaderCircle aria-hidden className="size-4 animate-spin" />
              Memuat peta…
            </span>
          </p>
        )}
        {state === "failed" && (
          <p className="text-ink-soft absolute inset-0 grid place-items-center px-6 text-center text-sm">
            Peta tidak bisa dimuat. Pakai lokasi perangkat saja.
          </p>
        )}
        {state === "ready" && (
          <>
            {/* Ujung pin tepat di tengah peta. */}
            <svg
              aria-hidden
              viewBox="0 0 24 32"
              className="pointer-events-none absolute top-1/2 left-1/2 h-10 w-[1.875rem] -translate-x-1/2 -translate-y-full drop-shadow-md"
            >
              <path
                d="M12 0C5.4 0 0 5.3 0 11.9 0 20.8 12 32 12 32s12-11.2 12-20.1C24 5.3 18.6 0 12 0z"
                fill="#e5484d"
              />
              <circle cx="12" cy="12" r="4.5" fill="#fff" />
            </svg>
            <span
              aria-hidden
              className="pointer-events-none absolute top-1/2 left-1/2 size-1.5 -translate-1/2 rounded-full bg-black/40"
            />
          </>
        )}
      </div>

      {error && (
        <p role="alert" className="text-danger mt-2 text-sm font-medium">
          {error}
        </p>
      )}

      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={locate}
          disabled={locating}
          className={classes.secondary}
        >
          {locating ? (
            <LoaderCircle aria-hidden className="size-4 animate-spin" />
          ) : (
            <LocateFixed aria-hidden className="size-4" />
          )}
          Lokasi saya
        </button>
        <button
          type="button"
          onClick={pick}
          disabled={state !== "ready"}
          className={`${classes.primary} flex-1`}
        >
          Pakai titik ini
        </button>
      </div>
    </div>
  );
}

let loader: Promise<void> | null = null;

/** Muat Maps JavaScript API sekali per halaman (pemuat dinamis dengan importLibrary). */
function loadMaps(key: string): Promise<void> {
  if (typeof window === "undefined") return Promise.reject(new Error("ssr"));
  if ((window as { google?: typeof google }).google?.maps?.importLibrary)
    return Promise.resolve();
  loader ??= new Promise<void>((resolve, reject) => {
    const callback = "__larisinMapsReady";
    (window as unknown as Record<string, () => void>)[callback] = () =>
      resolve();
    const script = document.createElement("script");
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(key)}&v=weekly&loading=async&language=id&region=ID&callback=${callback}`;
    script.async = true;
    script.onerror = () => {
      loader = null;
      script.remove();
      reject(new Error("maps"));
    };
    document.head.append(script);
  });
  return loader;
}

function devicePoint(): Promise<Point> {
  return new Promise((resolve, reject) => {
    if (!("geolocation" in navigator)) {
      reject(new Error("unsupported"));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) =>
        resolve({
          lat: Math.round(pos.coords.latitude * 1e6) / 1e6,
          lng: Math.round(pos.coords.longitude * 1e6) / 1e6,
        }),
      reject,
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 },
    );
  });
}

function geoMessage(e: unknown): string {
  const code = (e as { code?: number } | null)?.code;
  if (code === 1)
    return "Izin lokasi ditolak. Izinkan akses lokasi di browser, lalu coba lagi.";
  if (code === 3) return "Lokasi tidak ketemu tepat waktu. Coba lagi.";
  if (e instanceof Error && e.message === "unsupported")
    return "Browser ini tidak bisa membaca lokasi.";
  return "Lokasi tidak bisa dibaca. Coba lagi.";
}
