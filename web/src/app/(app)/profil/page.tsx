import Link from "next/link";
import { redirect } from "next/navigation";
import { ProfileForm } from "@/components/ProfileForm";
import { getCurrentUser } from "@/lib/data";

export default async function ProfilPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  return (
    <>
      <h2 className="mx-1 mt-1.5 mb-3.5 text-[22px] font-extrabold">Dein Profil</h2>
      <ProfileForm userId={user.id} name={user.name} avatarUrl={user.avatar_url} />
      {user.isAdmin && (
        <Link href="/admin" className="card mt-3 flex items-center justify-between font-bold">
          <span>🛠️ Admin-Bereich</span><span className="text-muted">Spieler, Spiele & Ergebnisse →</span>
        </Link>
      )}
    </>
  );
}
