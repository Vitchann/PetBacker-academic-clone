"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { CATEGORIES } from "@/shared/constants";
import { CATEGORY_ICONS } from "@/frontend/lib/category-icons";
import { HeroSearch } from "./discovery";
import { Button, Notice } from "./ui";

export function HomeDiscovery() {
  const [filters, setFilters] = useState<Record<string, string>>({});
  return (
    <>
      <div className="relative z-10 -mt-6 md:-mt-14" onChange={(event) => {
        const form = event.currentTarget.querySelector("form");
        if (form) {
          const values = new FormData(form);
          setFilters(Object.fromEntries(["location", "species"].map((key) => [key, String(values.get(key) ?? "")]).filter(([, value]) => value)));
        }
      }}>
        <HeroSearch />
      </div>
      <section className="mt-14">
        <h2 className="text-2xl md:text-3xl">Pet services</h2>
        <ul className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4">
          {CATEGORIES.map((c) => {
            const Icon = CATEGORY_ICONS[c.name];
            return (
              <li key={c.name}>
                <Link href={`/services?${new URLSearchParams({ category: c.name, ...filters })}`} className="flex h-full flex-col gap-3 rounded-2xl border border-line bg-white p-4 shadow-card transition hover:border-brand/40 hover:shadow-raised sm:flex-row sm:items-center md:p-5">
                  <span className="grid size-12 shrink-0 place-items-center rounded-full bg-lavender text-brand">
                    <Icon className="size-6" aria-hidden />
                  </span>
                  <span>
                    <span className="block font-bold">{c.name}</span>
                    <span className="block text-sm text-muted">{c.blurb}</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>
    </>
  );
}

export function FeaturedServicesError() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <Notice tone="error" className="mt-5">
      <p>We couldn’t load services. Please try again.</p>
      <Button variant="outline" className="mt-3" pending={pending} onClick={() => startTransition(() => router.refresh())}>Try again</Button>
    </Notice>
  );
}
