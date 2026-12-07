"use client";
import { Check, ImageUp, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import type { Player } from "@/lib/types";

type Item = { file: File; url: string; player: Player | null; status: "wait" | "up" | "ok" | "err"; msg?: string };

/** Dateiname/Spielername vergleichbar machen: Akzente, Groß-/Kleinschreibung, Leer- und Sonderzeichen egal */
function norm(s: string) {
  return s
    .replace(/ł/g, "l").replace(/Ł/g, "L").replace(/ø/g, "o").replace(/Ø/g, "O").replace(/ß/g, "ss").replace(/æ/g, "ae")
    .normalize("NFD").replace(/[̀-ͯ]/g, "")
    .toLowerCase().replace(/[^a-z]/g, "");
}

/** Bild verkleinern (längste Seite max. 600 px) und als JPEG ausgeben */
async function shrink(file: File): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, 600 / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bmp.width * scale);
  canvas.height = Math.round(bmp.height * scale);
  canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Bild konnte nicht umgewandelt werden"))), "image/jpeg", 0.88));
}

export function PhotoBulkUpload({ players }: { players: Player[] }) {
  const router = useRouter();
  const [items, setItems] = useState<Item[]>([]);
  const [busy, setBusy] = useState(false);

  const byName = new Map(players.map((p) => [norm(p.name), p]));

  function select(files: FileList | null) {
    items.forEach((i) => URL.revokeObjectURL(i.url));
    setItems([...(files ?? [])].map((file) => {
      const base = file.name.replace(/\.[^.]+$/, "");
      return { file, url: URL.createObjectURL(file), player: byName.get(norm(base)) ?? null, status: "wait" };
    }));
  }

  async function uploadAll() {
    if (!isSupabaseConfigured) return;
    setBusy(true);
    const supabase = createClient();
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      if (!it.player || it.status === "ok") continue;
      setItems((xs) => xs.map((x, j) => (j === i ? { ...x, status: "up" } : x)));
      try {
        const blob = await shrink(it.file);
        const path = `${it.player.id}-${Date.now()}.jpg`;
        const up = await supabase.storage.from("players").upload(path, blob, { contentType: "image/jpeg" });
        if (up.error) throw new Error(up.error.message);
        const url = supabase.storage.from("players").getPublicUrl(path).data.publicUrl;
        const { error } = await supabase.from("players").update({ photo_url: url, photo_credit: null, photo_source: null }).eq("id", it.player.id);
        if (error) throw new Error(error.message);
        setItems((xs) => xs.map((x, j) => (j === i ? { ...x, status: "ok" } : x)));
      } catch (e) {
        setItems((xs) => xs.map((x, j) => (j === i ? { ...x, status: "err", msg: (e as Error).message } : x)));
      }
    }
    setBusy(false);
    router.refresh();
  }

  const matched = items.filter((i) => i.player);
  const unmatched = items.filter((i) => !i.player);
  const done = items.filter((i) => i.status === "ok").length;

  return (
    <div className="card mb-4 flex flex-col gap-3 text-sm">
      <div>
        <span className="font-medium">Fotos hochladen</span>
        <p className="meta mt-1">Mehrere Bilder auf einmal wählen. Der Dateiname muss dem Spielernamen entsprechen, z. B. „Tom Bissell.jpg“. Ein neues Foto ersetzt ein vorhandenes.</p>
      </div>

      {!isSupabaseConfigured && <p className="meta">Im Demo-Modus ist das Hochladen deaktiviert.</p>}

      <label className="btn-2 cursor-pointer self-start">
        <ImageUp size={16} strokeWidth={1.5} aria-hidden="true" /> Bilder auswählen
        <input type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onChange={(e) => select(e.target.files)} />
      </label>

      {items.length > 0 && (
        <>
          <div className="meta">
            <span className="num">{matched.length}</span> zugeordnet
            {unmatched.length > 0 && <> · <span className="num text-neg">{unmatched.length}</span> nicht erkannt</>}
            {done > 0 && <> · <span className="num text-pos">{done}</span> hochgeladen</>}
          </div>
          <div className="grid grid-cols-1 gap-1 min-[600px]:grid-cols-2">
            {items.map((it, i) => (
              <div key={i} className={`flex items-center gap-3 rounded-[10px] border px-2 py-1.5 ${it.player ? "border-line" : "border-neg/50"}`}>
                <img src={it.url} alt="" className="h-10 w-10 rounded-md object-cover" />
                <div className="min-w-0 flex-1">
                  <span className="block truncate">{it.player ? it.player.name : "Kein Spieler gefunden"}</span>
                  <span className="meta block truncate">{it.file.name}{it.player?.photo_url && it.status === "wait" ? " · ersetzt vorhandenes Foto" : ""}{it.msg ? ` · ${it.msg}` : ""}</span>
                </div>
                {it.status === "up" && <span className="meta">lädt…</span>}
                {it.status === "ok" && <Check size={16} strokeWidth={1.5} className="text-pos" aria-label="hochgeladen" />}
                {it.status === "err" && <X size={16} strokeWidth={1.5} className="text-neg" aria-label="Fehler" />}
              </div>
            ))}
          </div>
          {unmatched.length > 0 && (
            <p className="meta">Nicht erkannte Bilder bitte umbenennen (genau wie der Spielername) und erneut auswählen.</p>
          )}
          <button className="btn self-start" disabled={busy || !isSupabaseConfigured || matched.every((m) => m.status === "ok")} onClick={uploadAll}>
            {busy ? "Lädt hoch…" : `${matched.filter((m) => m.status !== "ok").length} Fotos hochladen`}
          </button>
        </>
      )}
    </div>
  );
}
