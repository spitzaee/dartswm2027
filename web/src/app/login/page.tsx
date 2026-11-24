"use client";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!isSupabaseConfigured) { window.location.href = "/"; return; }
    setState("sending");
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
    });
    if (error) { setError(error.message); setState("error"); } else setState("sent");
  }

  return (
    <div className="shell flex flex-col justify-center px-6">
      <div className="mb-8 flex flex-col items-center gap-3 text-center">
        <img src="/icon.svg" alt="" width={84} height={84} className="rounded-3xl" />
        <h1 className="text-3xl font-extrabold">DartsWM<span className="text-green">2027</span></h1>
        <p className="text-muted">Das Tippspiel für die Kollegenrunde</p>
      </div>

      {state === "sent" ? (
        <div className="card text-center">
          <div className="mb-2 text-3xl">📬</div>
          <b>Check dein Postfach!</b>
          <p className="mt-1 text-sm text-muted">Wir haben dir einen Login-Link an <b className="text-white">{email}</b> geschickt.</p>
        </div>
      ) : (
        <form onSubmit={submit} className="card flex flex-col gap-3">
          <label className="text-sm font-bold text-muted" htmlFor="email">E-Mail-Adresse</label>
          <input id="email" type="email" required className="input" placeholder="du@firma.de"
            value={email} onChange={(e) => setEmail(e.target.value)} />
          <button className="btn" disabled={state === "sending"}>
            {state === "sending" ? "Sende Link…" : "Login-Link schicken"}
          </button>
          {state === "error" && <p className="text-sm text-red">{error}</p>}
          <p className="text-center text-xs text-dim">Kein Passwort nötig – du bekommst einen Link per E-Mail.</p>
        </form>
      )}
    </div>
  );
}
