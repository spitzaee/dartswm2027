"use client";
import { X } from "lucide-react";
import { useEffect, useState } from "react";

type Shown = { src: string; title: string; sub?: string; credit?: string; creditUrl?: string };

/**
 * Vergrößerte Ansicht für Profilbilder und Spielerfotos.
 * Jedes Element mit data-zoom-src wird beim Antippen groß angezeigt –
 * außer es liegt in einem Button/Link (dort hat der Klick eine andere Aufgabe).
 */
export function ImageLightbox() {
  const [shown, setShown] = useState<Shown | null>(null);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const el = (e.target as HTMLElement | null)?.closest<HTMLElement>("[data-zoom-src]");
      if (!el || el.closest("button, a, label")) return;
      e.preventDefault();
      e.stopPropagation();
      setShown({ src: el.dataset.zoomSrc!, title: el.dataset.zoomTitle ?? "", sub: el.dataset.zoomSub || undefined,
        credit: el.dataset.zoomCredit || undefined, creditUrl: el.dataset.zoomCreditUrl || undefined });
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  useEffect(() => {
    if (!shown) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setShown(null);
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = ""; };
  }, [shown]);

  if (!shown) return null;
  return (
    <div className="fixed inset-0 z-[60] flex flex-col items-center justify-center gap-4 overlay p-6 backdrop-blur-md"
      onClick={() => setShown(null)} role="dialog" aria-label={shown.title}>
      <button className="overlay-2 absolute top-4 right-4 hover:opacity-80" aria-label="Schließen"><X size={24} strokeWidth={1.5} /></button>
      <img src={shown.src} alt={shown.title}
        className="max-h-[70dvh] max-w-full rounded-[20px] object-contain" />
      <div className="text-center">
        <span className="block text-xl font-medium">{shown.title}</span>
        {shown.sub && <div className="overlay-2 mt-1 text-sm">{shown.sub}</div>}
      </div>
      {shown.credit && (
        <a href={shown.creditUrl} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()}
          className="overlay-2 max-w-[90%] text-center text-[11px] underline">Foto: {shown.credit}</a>
      )}
      <span className="overlay-2 text-xs">Tippen zum Schließen</span>
    </div>
  );
}
