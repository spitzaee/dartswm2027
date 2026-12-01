"use client";
import { Mail } from "lucide-react";
import { useState } from "react";
import { LogoMark } from "@/components/Logo";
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
        <span className="text-accent"><LogoMark size={56} /></span>
        <h1 className="text-[28px] leading-tight font-medium">DartsWM <span className="text-muted">2027</span></h1>
        <p className="text-text-2">Passau – Wien – Tirol</p>
      </div>

      {step === "email" ? (
        <form onSubmit={requestCode} className="card flex flex-col gap-3">
          <label className="text-[13px] text-text-2" htmlFor="email">E-Mail-Adresse</label>
          <input id="email" type="email" required autoComplete="email" className="input" placeholder="du@beispiel.at"
            value={email} onChange={(e) => setEmail(e.target.value)} />
          <button className="btn" disabled={busy}>{busy ? "Sende…" : "Login-Code schicken"}</button>
          {error && <p className="text-sm text-neg">{error}</p>}
          <p className="meta text-center">Kein Passwort nötig – du bekommst einen Code per E-Mail</p>
        </form>
      ) : (
        <form onSubmit={verifyCode} className="card flex flex-col gap-3">
          <div className="text-center">
            <Mail size={24} strokeWidth={1.5} className="mx-auto mb-2 text-accent" aria-hidden="true" />
            <span className="font-medium">Check dein Postfach!</span>
            <p className="mt-1 text-sm text-text-2">Wir haben dir einen Code an <span className="text-text">{email}</span> geschickt</p>
          </div>
          <label className="text-[13px] text-text-2" htmlFor="code">Code aus der E-Mail</label>
          <input id="code" inputMode="numeric" autoComplete="one-time-code" maxLength={10} autoFocus
            className="input num !h-12 text-center text-2xl tracking-[0.3em]" placeholder="······"
            value={code} onChange={(e) => setCode(e.target.value)} />
          <button className="btn" disabled={busy}>{busy ? "Prüfe…" : "Einloggen"}</button>
          {error && <p className="text-sm text-neg">{error}</p>}
          <p className="meta text-center">Alternativ kannst du auch auf den Link in der Mail tippen</p>
          <div className="flex justify-between text-xs">
            <button type="button" className="text-text-2 hover:text-text" onClick={() => { setStep("email"); setCode(""); setError(""); }}>
              Andere E-Mail
            </button>
            <button type="button" className="text-text-2 hover:text-text" disabled={busy}
              onClick={(e) => requestCode(e as unknown as React.FormEvent)}>
              Code nochmal senden
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
