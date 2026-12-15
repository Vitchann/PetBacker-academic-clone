"use client";

import { LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { api, useAction } from "@/frontend/lib/api";
import { Button } from "./ui";

export function LogoutButton({ size, className, compact }: { size?: "sm" | "md"; className?: string; compact?: boolean }) {
  const router = useRouter();
  const { run, pending } = useAction();
  return (
    <Button
      variant="outline"
      size={size}
      className={className}
      pending={pending}
      onClick={() =>
        run(
          () => api("POST", "/auth/logout"),
          () => {
            router.push("/");
            router.refresh();
          },
        )
      }
    >
      {!pending && <LogOut className="size-5" aria-hidden />}
      <span className={compact ? "max-lg:sr-only" : undefined}>Log out</span>
    </Button>
  );
}
