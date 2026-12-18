"use client";
import { useSyncExternalStore } from "react";

// Eine gemeinsame Sekunden-Uhr für alle Countdowns
let current: number | null = null;
const listeners = new Set<() => void>();
let timer: ReturnType<typeof setInterval> | undefined;

function subscribe(cb: () => void) {
  listeners.add(cb);
  if (!timer) {
    timer = setInterval(() => {
      current = Date.now();
      listeners.forEach((l) => l());
    }, 1000);
  }
  return () => {
    listeners.delete(cb);
    if (!listeners.size) { clearInterval(timer); timer = undefined; }
  };
}
const getSnapshot = () => (current ??= Date.now());
const getServerSnapshot = () => null;

/** Aktuelle Zeit, sekündlich aktualisiert. Auf dem Server/beim Hydrieren null (vermeidet Hydration-Fehler). */
export function useNow(): number | null {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

export function formatCountdown(ms: number) {
  if (ms <= 0) return "0:00";
  const s = Math.floor(ms / 1000), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60;
  return h ? `${h}:${String(m).padStart(2, "0")}:${String(x).padStart(2, "0")} h` : `${m}:${String(x).padStart(2, "0")} min`;
}

export const formatTime = (iso: string) =>
  new Date(iso).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Vienna" });
