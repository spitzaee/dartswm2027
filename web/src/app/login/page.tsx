"use client";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";

type Step = "email" | "code";

export default function LoginPage() {
  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function requestCode(e: React.FormEvent) {
    e.preventDefault();
    if (!isSupabaseConfigured) { window.location.href = "/"; return; }
    setBusy(true); setError("");
    const { error } = await createClient().auth.signInWithOtp({
      email: email.trim(),
      options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
    });
    setBusy(false);
    if (error) {
      setError(/rate limit/i.test(error.message)
        ? "Zu viele Anfragen – bitte kurz warten und nochmal versuchen."
        : error.message);
      return;
    }
    setStep("code");
  }

  async function verifyCode(e: React.FormEvent) {
    e.preventDefault();
    const token = code.replace(/\D/g, "");
    if (token.length < 6) return setError("Bitte den vollständigen Code eingeben.");
    setBusy(true); setError("");
    const { error } = await createClient().auth.verifyOtp({ email: email.trim(), token, type: "email" });
    if (error) {
      setBusy(false);
      setError(/expired|invalid/i.test(error.message)
        ? "Code ist falsch oder abgelaufen. Prüfe die neueste Mail oder fordere einen neuen an."
        : error.message);
      return;
    }
    window.location.href = "/"; // komplett neu laden, damit die Sitzung überall greift
  }

  return (
    <div className="shell flex flex-col justify-center px-6">
      <div className="mb-8 flex flex-col items-center gap-3 text-center">
        <img src="/icon.svg" alt="" width={84} height={84} className="rounded-3xl" />
        <h1 className="text-3xl font-extrabold">DartsWM<span className="text-green">2027</span></h1>
        <p className="text-muted">Passau – Wien – Tirol</p>
      </div>

      {step === "email" ? (
        <form onSubmit={requestCode} className="card flex flex-col gap-3">
          <label className="text-sm font-bold text-muted" htmlFor="email">E-Mail-Adresse</label>
          <input id="email" type="email" required autoComplete="email" className="input" placeholder="du@beispiel.at"
            value={email} onChange={(e) => setEmail(e.target.value)} />
          <button className="btn" disabled={busy}>{busy ? "Sende…" : "Login-Code schicken"}</button>
          {error && <p className="text-sm text-red">{error}</p>}
          <p className="text-center text-xs text-dim">Kein Passwort nötig – du bekommst einen Code per E-Mail.</p>
        </form>
      ) : (
        <form onSubmit={verifyCode} className="card flex flex-col gap-3">
          <div className="text-center">
            <div className="mb-1 text-3xl">📬</div>
            <b>Check dein Postfach!</b>
            <p className="mt-1 text-sm text-muted">Wir haben dir einen Code an <b className="text-white">{email}</b> geschickt.</p>
          </div>
          <label className="text-sm font-bold text-muted" htmlFor="code">Code aus der E-Mail</label>
          <input id="code" inputMode="numeric" autoComplete="one-time-code" maxLength={10} autoFocus
            className="input text-center text-2xl font-extrabold tracking-[0.4em] tabular-nums" placeholder="••••••"
            value={code} onChange={(e) => setCode(e.target.value)} />
          <button className="btn" disabled={busy}>{busy ? "Prüfe…" : "Einloggen"}</button>
          {error && <p className="text-sm text-red">{error}</p>}
          <p className="text-center text-xs text-dim">Alternativ kannst du auch auf den Link in der Mail tippen.</p>
          <div className="flex justify-between text-xs">
            <button type="button" className="text-muted underline" onClick={() => { setStep("email"); setCode(""); setError(""); }}>
              Andere E-Mail
            </button>
            <button type="button" className="text-muted underline" disabled={busy}
              onClick={(e) => requestCode(e as unknown as React.FormEvent)}>
              Code nochmal senden
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
