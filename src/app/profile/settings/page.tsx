import type { Metadata } from "next";
import { requirePageUser } from "@/backend/auth";
import { getAccount } from "@/backend/services/account";
import { PasswordForm, ProfileForm } from "@/frontend/components/account";
import { Card, PageHeader } from "@/frontend/components/ui";

export const metadata: Metadata = { title: "Account settings" };

export default async function SettingsPage() {
  const account = await getAccount(await requirePageUser("/profile/settings"));
  return (
    <div className="shell max-w-3xl space-y-6 py-7 md:py-10">
      <PageHeader title="Account settings" back={{ href: "/profile", label: "Profile" }} />
      <Card className="p-5 sm:p-7">
        <h2 className="mb-5 text-xl">Your information</h2>
        <ProfileForm account={account} />
      </Card>
      <Card className="p-5 sm:p-7">
        <h2 className="mb-5 text-xl">Change password</h2>
        <PasswordForm />
      </Card>
    </div>
  );
}
