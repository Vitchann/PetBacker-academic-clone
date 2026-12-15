import type { Metadata } from "next";
import { requirePageUser } from "@/backend/auth";
import { getPet } from "@/backend/services/pets";
import { DeletePetButton, PetForm } from "@/frontend/components/pet-form";
import { Card, PageHeader } from "@/frontend/components/ui";
import { loadOr404 } from "../../_lib/page";

export const metadata: Metadata = { title: "Edit pet" };

export default async function PetPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requirePageUser(`/pets/${id}`);
  const pet = await loadOr404(id, () => getPet(user, id));
  return (
    <div className="shell max-w-3xl py-7 md:py-10">
      <PageHeader title={pet.name} back={{ href: "/pets", label: "My Pets" }} action={<DeletePetButton pet={pet} />} />
      <Card className="p-5 sm:p-7">
        <PetForm pet={pet} />
      </Card>
    </div>
  );
}
