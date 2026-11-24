"use client";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { signOut } from "@/app/actions";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { UserAvatar } from "./Avatar";

export function ProfileForm({ userId, name, avatarUrl }: { userId: string; name: string; avatarUrl: string | null }) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [displayName, setDisplayName] = useState(name);
  const [avatar, setAvatar] = useState(avatarUrl);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function uploadAvatar(file: File) {
    if (!isSupabaseConfigured) return setMsg({ ok: false, text: "Im Demo-Modus nicht verfügbar." });
    if (file.size > 5 * 1024 * 1024) return setMsg({ ok: false, text: "Bild ist größer als 5 MB." });
    setBusy(true);
    const supabase = createClient();
    const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
    const path = `${userId}/avatar-${Date.now()}.${ext}`;
    const { error } = await supabase.storage.from("avatars").upload(path, file, { contentType: file.type });
    if (error) { setBusy(false); return setMsg({ ok: false, text: `Upload fehlgeschlagen: ${error.message}` }); }
    const url = supabase.storage.from("avatars").getPublicUrl(path).data.publicUrl;
    const { error: e2 } = await supabase.from("profiles").update({ avatar_url: url }).eq("id", userId);
    setBusy(false);
    if (e2) return setMsg({ ok: false, text: e2.message });
    setAvatar(url);
    setMsg({ ok: true, text: "Profilbild gespeichert ✓" });
    router.refresh();
  }

  async function saveName(e: React.FormEvent) {
    e.preventDefault();
    const n = displayName.trim();
    if (n.length < 2 || n.length > 20) return setMsg({ ok: false, text: "Name: 2–20 Zeichen." });
    if (!isSupabaseConfigured) return setMsg({ ok: false, text: "Im Demo-Modus nicht verfügbar." });
    setBusy(true);
    const { error } = await createClient().from("profiles").update({ display_name: n }).eq("id", userId);
    setBusy(false);
    if (error) return setMsg({ ok: false, text: error.message });
    setMsg({ ok: true, text: "Name gespeichert ✓" });
    router.refresh();
  }

  return (
    <div className="card flex flex-col gap-4">
      <div className="flex items-center gap-4">
        <button type="button" onClick={() => fileRef.current?.click()} className="relative" aria-label="Profilbild ändern">
          <UserAvatar name={displayName || "?"} url={avatar} size={84} />
          <span className="absolute -right-1 -bottom-1 grid h-7 w-7 place-items-center rounded-full border border-line bg-card2 text-sm">📷</span>
        </button>
        <div className="text-sm text-muted">Tippe auf das Bild, um ein Profilbild hochzuladen (JPG, PNG, WebP · max. 5 MB).</div>
        <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif" hidden
          onChange={(e) => e.target.files?.[0] && uploadAvatar(e.target.files[0])} />
      </div>

      <form onSubmit={saveName} className="flex flex-col gap-2">
        <label htmlFor="name" className="text-sm font-bold text-muted">Anzeigename</label>
        <div className="flex gap-2">
          <input id="name" className="input" value={displayName} maxLength={20} onChange={(e) => setDisplayName(e.target.value)} />
          <button className="btn" disabled={busy}>Speichern</button>
        </div>
      </form>

      {msg && <p className={`text-sm font-bold ${msg.ok ? "text-green" : "text-red"}`}>{msg.text}</p>}

      <button type="button" className="mt-1 self-start text-sm text-muted underline"
        onClick={async () => { await signOut(); router.push("/login"); }}>
        Abmelden
      </button>
    </div>
  );
}
