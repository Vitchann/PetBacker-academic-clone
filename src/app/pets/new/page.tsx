import type { Metadata } from "next";
import { requirePageUser } from "@/backend/auth";
import { PetForm } from "@/frontend/components/pet-form";
import { Card, PageHeader } from "@/frontend/components/ui";

export const metadata: Metadata = { title: "Add a pet" };

export default async function NewPetPage() {
  await requirePageUser("/pets/new");
  return (
    <div className="shell max-w-3xl py-7 md:py-10">
      <PageHeader title="Add a pet" back={{ href: "/pets", label: "My Pets" }} />
      <Card className="p-5 sm:p-7">
        <PetForm />
      </Card>
    </div>
  );
}
