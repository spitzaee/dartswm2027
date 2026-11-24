import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { UserAvatar } from "@/components/Avatar";
import { BottomNav } from "@/components/BottomNav";
import { getCurrentUser } from "@/lib/data";
import { isSupabaseConfigured } from "@/lib/supabase/config";

function Logo() {
  return (
    <div className="flex items-center gap-2.5 text-lg font-extrabold">
      <img src="/icon.svg" alt="" width={30} height={30} className="rounded-lg" />
      DartsWM<span className="text-green">2027</span>
    </div>
  );
}

/** Avatar oben rechts – leitet ohne Login zur Anmeldung (zusätzlich zum Proxy) */
async function Me() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return (
    <Link href="/profil" aria-label="Dein Profil">
      <UserAvatar name={user.name} url={user.avatar_url} size={38} />
    </Link>
  );
}

function Skeleton() {
  return (
    <div className="space-y-3">
      <div className="h-7 w-48 animate-pulse rounded-lg bg-card" />
      <div className="h-24 animate-pulse rounded-2xl bg-card" />
      <div className="h-48 animate-pulse rounded-2xl bg-card" />
    </div>
  );
}

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="shell">
      <header className="sticky top-0 z-20 flex items-center justify-between bg-gradient-to-b from-bg from-70% to-transparent px-5 pt-[18px] pb-2">
        <Logo />
        <Suspense fallback={<div className="h-[38px] w-[38px] rounded-full bg-card" />}>
          <Me />
        </Suspense>
      </header>
      {!isSupabaseConfigured && (
        <div className="mx-4 mb-2 rounded-xl border border-gold/40 bg-gold/10 px-3 py-2 text-xs text-gold">
          Demo-Modus: noch keine Supabase-Zugangsdaten – es werden Beispieldaten angezeigt.
        </div>
      )}
      <main className="px-4 pt-1.5 pb-4">
        <Suspense fallback={<Skeleton />}>{children}</Suspense>
      </main>
      <BottomNav />
    </div>
  );
}
