"use client";

import { useEffect } from "react";
import {
  FIRST_TOUCH_COOKIE,
  FIRST_TOUCH_MAX_AGE,
  readFirstTouch,
} from "@/lib/domain/first-touch";

/** Mengingat asal kunjungan pertama. Beranda tetap statis, jadi ini dikerjakan di browser. */
export function FirstTouchCapture() {
  useEffect(() => {
    if (document.cookie.includes(`${FIRST_TOUCH_COOKIE}=`)) return;
    const touch = readFirstTouch(
      location.search,
      document.referrer,
      location.hostname,
    );
    if (!touch) return;
    const secure = location.protocol === "https:" ? "; Secure" : "";
    const value = encodeURIComponent(JSON.stringify(touch));
    document.cookie = `${FIRST_TOUCH_COOKIE}=${value}; Path=/; Max-Age=${FIRST_TOUCH_MAX_AGE}; SameSite=Lax${secure}`;
  }, []);
  return null;
}
