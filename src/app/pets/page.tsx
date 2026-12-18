import type { Metadata } from "next";
import { PawPrint } from "lucide-react";
import Link from "next/link";
import { requirePageUser } from "@/backend/auth";
import { listPets } from "@/backend/services/pets";
import { EmptyState, LinkButton, PageHeader } from "@/frontend/components/ui";
import { PetProfilePhoto } from "@/frontend/components/pet-profile-photo";

export const metadata: Metadata = { title: "My Pets" };

export default async function PetsPage() {
  const user = await requirePageUser("/pets");
  const pets = await listPets(user);
  return (
    <div className="shell py-7 md:py-10">
      <PageHeader title="My Pets" back={{ href: "/profile", label: "Profile" }} action={pets.length > 0 && <LinkButton href="/pets/new">Add a pet</LinkButton>} />
      {pets.length ? (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {pets.map((p) => (
            <li key={p.id}>
              <Link href={`/pets/${p.id}`} className="flex items-center gap-4 rounded-2xl border border-line bg-white p-4 shadow-card transition hover:border-brand/40 hover:shadow-raised">
                <PetProfilePhoto src={p.photos[0]} name={p.name} className="size-24 rounded-xl" />
                <span className="min-w-0">
                  <span className="block truncate text-lg font-bold">{p.name}</span>
                  <span className="block text-muted">{[p.species, p.breed].filter(Boolean).join(", ")}</span>
                  <span className="block text-sm text-muted">{p.weightBand ?? "Size not given"}</span>
                  <span className="block text-sm text-muted">{p.sex ?? "Not specified"}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState icon={PawPrint} title="Add your first pet" action={<LinkButton href="/pets/new">Add a pet</LinkButton>}>
          Backers see your pet’s basic details when you make a request. Additional notes stay private.
        </EmptyState>
      )}
    </div>
  );
}
