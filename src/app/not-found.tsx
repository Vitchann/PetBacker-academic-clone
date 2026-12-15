import { SearchX } from "lucide-react";
import { EmptyState, LinkButton } from "@/frontend/components/ui";

export default function NotFound() {
  return (
    <div className="shell max-w-2xl py-14">
      <EmptyState icon={SearchX} title="We could not find that page" action={<LinkButton href="/services">Browse services</LinkButton>}>
        It may have been removed, or it belongs to another account.
      </EmptyState>
    </div>
  );
}
