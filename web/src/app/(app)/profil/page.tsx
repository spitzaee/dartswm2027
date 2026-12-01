import { ChevronRight, Wrench } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ProfileForm } from "@/components/ProfileForm";
import { getCurrentUser } from "@/lib/data";

export default async function ProfilPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  return (
    <div className="mx-auto max-w-[560px]">
      <h1 className="page-title">Dein Profil</h1>
      <ProfileForm userId={user.id} name={user.name} avatarUrl={user.avatar_url} />
      {user.isAdmin && (
        <Link href="/admin" className="card mt-3 flex items-center gap-3 transition-colors hover:border-line-strong">
          <Wrench size={18} strokeWidth={1.5} className="text-muted" aria-hidden="true" />
          <span className="flex-1"><span className="block font-medium">Admin-Bereich</span><span className="meta">Spieler, Spiele und Ergebnisse</span></span>
          <ChevronRight size={16} strokeWidth={1.5} className="text-muted" aria-hidden="true" />
        </Link>
      )}
    </div>
  );
}
