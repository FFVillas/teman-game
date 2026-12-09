import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import EditProfileForm from "@/components/profile/EditProfileForm";
import { createClient } from "@/lib/supabase/server";
import {
  fetchOwnDateOfBirth,
  fetchOwnShowAge,
  fetchProfileById,
  profileFromRow,
} from "@/lib/profiles";
import { withNext } from "@/lib/auth-redirect";
import { fetchGameCatalog, fetchPlayerGameSetups } from "@/lib/games";
import { getDictionary } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getDictionary();
  return {
    title: t.meta.editProfileTitle,
    description: t.meta.editProfileDesc,
  };
}

export default async function EditProfilePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect(withNext("/login", "/profile/me/edit"));

  const row = await fetchProfileById(supabase, user.id);
  if (!row) notFound();

  const profile = profileFromRow(row, { isOwner: true });
  const [dateOfBirth, showAge, catalog] = await Promise.all([
    fetchOwnDateOfBirth(supabase, user.id),
    fetchOwnShowAge(supabase, user.id),
    fetchGameCatalog(supabase),
  ]);
  const gameSetups = await fetchPlayerGameSetups(supabase, user.id, catalog);

  return (
    <>
      <Navbar />
      <main className="flex flex-1 flex-col">
        <div className="mx-auto flex w-full max-w-[1000px] flex-col gap-4 px-6 py-10">
          <EditProfileForm
            profile={profile}
            row={row}
            userId={user.id}
            dateOfBirth={dateOfBirth}
            showAge={showAge}
            catalog={catalog}
            gameSetups={gameSetups}
          />
        </div>
      </main>
      <Footer />
    </>
  );
}
