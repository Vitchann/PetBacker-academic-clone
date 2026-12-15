"use client";

import clsx from "clsx";
import { BriefcaseBusiness, ClipboardList, MessageCircle, PawPrint, Search, UserRound } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogoutButton } from "./logout-button";
import { LinkButton } from "./ui";

const NAV = [
  { href: "/", label: "Explore", icon: Search, match: ["/services", "/backers"] },
  { href: "/requests", label: "Requests", icon: ClipboardList, match: ["/requests", "/quotations"] },
  { href: "/jobs", label: "Jobs", icon: BriefcaseBusiness, match: ["/jobs"] },
  { href: "/messages", label: "Messages", icon: MessageCircle, match: ["/messages"], desktopOnly: true },
  { href: "/profile", label: "Profile", icon: UserRound, match: ["/profile", "/pets", "/favorites", "/listings", "/support"] },
];

const isActive = (path: string, item: (typeof NAV)[number]) => (item.href === "/" && path === "/") || item.match.some((m) => path === m || path.startsWith(`${m}/`));

function Brand() {
  return (
    <Link href="/" className="flex items-center gap-2.5" aria-label="PetBacker academic prototype, home">
      <span className="grid size-9 place-items-center rounded-full bg-brand text-white">
        <PawPrint className="size-5" aria-hidden />
      </span>
      <span className="leading-none">
        <span className="block text-xl font-extrabold tracking-tight text-brand">PetBacker</span>
        <span className="mt-0.5 block text-[11px] font-medium text-muted">Academic prototype</span>
      </span>
    </Link>
  );
}

export function SiteHeader({ signedIn }: { signedIn: boolean }) {
  const path = usePathname();
  return (
    <>
      <p className="bg-ink px-4 py-1.5 text-center text-xs text-white sm:text-[13px]">Student project for an Object-Oriented Analysis and Design (Phân tích thiết kế hệ thống thông tin) course. Not the official PetBacker service, and no real bookings or payments.</p>
      <header className="sticky top-0 z-30 border-b border-line bg-white">
        <div className="shell flex h-16 items-center justify-between gap-4 lg:h-[72px]">
          <Brand />
          <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive(path, item) ? "page" : undefined}
                className={clsx("rounded-lg px-3 py-2.5 text-[15px] font-semibold hover:bg-lavender lg:px-4", isActive(path, item) ? "text-brand" : "text-ink")}
              >
                {item.label}
              </Link>
            ))}
          </nav>
          {signedIn ? (
            <div className="flex items-center gap-2">
              <LinkButton href="/requests/new" size="sm" className="hidden sm:inline-flex md:hidden lg:inline-flex">
                Make a request
              </LinkButton>
              <Link href="/messages" aria-label="Messages" className="grid size-11 place-items-center rounded-full text-brand hover:bg-lavender md:hidden">
                <MessageCircle className="size-6" aria-hidden />
              </Link>
              {/* On phones the button is on the Profile tab. */}
              <LogoutButton size="sm" className="max-md:hidden" compact />
            </div>
          ) : (
            <div className="flex items-center gap-1 sm:gap-2">
              <LinkButton href="/login" variant="quiet" size="sm">
                Log in
              </LinkButton>
              <LinkButton href="/register" size="sm">
                Sign up
              </LinkButton>
            </div>
          )}
        </div>
      </header>
    </>
  );
}

export function BottomNav() {
  const path = usePathname();
  return (
    <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white pb-[env(safe-area-inset-bottom)] md:hidden">
      <ul className="grid grid-cols-4">
        {NAV.filter((i) => !i.desktopOnly).map((item) => {
          const active = isActive(path, item);
          return (
            <li key={item.href}>
              <Link href={item.href} aria-current={active ? "page" : undefined} className={clsx("flex h-16 flex-col items-center justify-center gap-1 text-xs font-semibold", active ? "text-brand" : "text-muted")}>
                <item.icon className="size-6" strokeWidth={active ? 2.4 : 1.8} aria-hidden />
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-16 border-t border-line bg-white pb-24 md:pb-0">
      <div className="shell grid gap-8 py-10 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr]">
        <div className="max-w-sm">
          <Brand />
          <p className="mt-4 text-sm text-muted">
            Built from a student analysis of a pet care marketplace. People, pets, listings and reviews are fictional. Photos are public domain (
            <a href="/demo/credits.txt" className="underline">
              credits
            </a>
            ).
          </p>
        </div>
        <FooterColumn title="Pet Owners" links={[["Find a service", "/services"], ["Make a request", "/requests/new"], ["My pets", "/pets"], ["My favorites", "/favorites"]]} />
        <FooterColumn title="Backers" links={[["Create a listing", "/listings/new"], ["Your listings", "/listings"], ["Jobs", "/jobs"]]} />
        <FooterColumn title="Help" links={[["Help Center", "/support"], ["Account settings", "/profile/settings"]]} />
      </div>
    </footer>
  );
}

function FooterColumn({ title, links }: { title: string; links: [string, string][] }) {
  return (
    <div>
      <h2 className="text-sm">{title}</h2>
      <ul className="mt-3 space-y-1">
        {links.map(([label, href]) => (
          <li key={href}>
            <Link href={href} className="inline-block py-1 text-[15px] text-muted hover:text-brand hover:underline">
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
