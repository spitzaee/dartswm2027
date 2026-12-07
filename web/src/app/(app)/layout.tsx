import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { UserAvatar } from "@/components/Avatar";
import { BottomNav } from "@/components/BottomNav";
import { Logo } from "@/components/Logo";
import { getCurrentUser } from "@/lib/data";
import { isSupabaseConfigured } from "@/lib/supabase/config";

/** Profilbild oben rechts – leitet ohne Login zur Anmeldung (zusätzlich zum Proxy) */
async function Me() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return (
    <Link href="/profil" aria-label="Dein Profil">
      <UserAvatar name={user.name} url={user.avatar_url} size={36} />
    </Link>
  );
}

function Skeleton() {
  return (
    <div className="space-y-3">
      <div className="h-7 w-48 rounded-lg bg-card" />
      <div className="h-24 rounded-2xl bg-card" />
      <div className="h-48 rounded-2xl bg-card" />
    </div>
  );
}

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="shell">
      <header className="sticky top-0 z-20 flex h-[calc(64px+env(safe-area-inset-top))] items-center justify-between gap-4 border-b border-line bg-bg/90 px-4 pt-[env(safe-area-inset-top)] backdrop-blur-md">
        <Link href="/" aria-label="Startseite"><Logo /></Link>
        <BottomNav variant="top" />
        <Suspense fallback={<div className="h-9 w-9 rounded-full bg-card" />}>
          <Me />
        </Suspense>
      </header>
      {!isSupabaseConfigured && (
        <div className="mx-4 mt-3 rounded-xl border border-line bg-card px-3 py-2 text-xs text-text-2">
          Demo-Modus: Es werden Beispieldaten angezeigt.
        </div>
      )}
      <main className="px-4 pt-2 pb-4">
        <Suspense fallback={<Skeleton />}>{children}</Suspense>
      </main>
      <BottomNav />
    </div>
  );
}
