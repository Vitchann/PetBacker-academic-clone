import type { Metadata } from "next";
import { ChevronRight, CircleHelp, Heart, PawPrint, Settings, Store, UserRound, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { requirePageUser } from "@/backend/auth";
import { getAccount } from "@/backend/services/account";
import { LogoutButton } from "@/frontend/components/logout-button";
import { Avatar, Card, PageHeader } from "@/frontend/components/ui";

export const metadata: Metadata = { title: "Profile" };

type Item = { icon: LucideIcon; label: string; href: string };

export default async function ProfilePage() {
  const user = await requirePageUser("/profile");
  const account = await getAccount(user);
  const backer: Item[] = account.isBacker
    ? [
        { icon: Store, label: "Your listings", href: "/listings" },
        { icon: UserRound, label: "Your public profile", href: `/backers/${user.id}` },
      ]
    : [{ icon: Store, label: "Become a Backer", href: "/listings/new" }];
  const groups: { title: string; items: Item[] }[] = [
    { title: "Pet Owner", items: [{ icon: PawPrint, label: "My Pets", href: "/pets" }, { icon: Heart, label: "My Favorites", href: "/favorites" }] },
    { title: "Backer", items: backer },
    { title: "Account", items: [{ icon: Settings, label: "Account settings", href: "/profile/settings" }, { icon: CircleHelp, label: "Help Center", href: "/support" }] },
  ];
  return (
    <div className="shell max-w-3xl py-7 md:py-10">
      <PageHeader title="Profile" action={<LogoutButton />} />
      <Card className="mb-7 flex items-center gap-4 p-5">
        <Avatar name={account.displayName} className="!size-16 !text-xl" />
        <div className="min-w-0">
          <p className="truncate text-xl font-bold">{account.displayName}</p>
          <p className="truncate text-muted">{account.email}</p>
        </div>
      </Card>
      {groups.map((g) => (
        <section key={g.title} className="mb-7">
          <h2 className="mb-2 text-lg">{g.title}</h2>
          <Card className="divide-y divide-line overflow-hidden">
            {g.items.map((i) => (
              <Link key={i.href} href={i.href} className="flex min-h-15 items-center gap-4 px-5 hover:bg-lavender/60">
                <i.icon className="size-5 text-brand" aria-hidden />
                <span className="flex-1 font-semibold">{i.label}</span>
                <ChevronRight className="size-5 text-muted" aria-hidden />
              </Link>
            ))}
          </Card>
        </section>
      ))}
    </div>
  );
}
