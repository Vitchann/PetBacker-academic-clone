"use client";

import { useRouter } from "next/navigation";
import { useEffect, useTransition } from "react";
import { Button } from "./ui";

/** Re-read the Owner page on return; this does not authorize a price/version for payment. */
export function RequestRefresh() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  useEffect(() => {
    const refresh = () => startTransition(() => router.refresh());
    const visible = () => { if (document.visibilityState === "visible") refresh(); };
    const restored = (event: PageTransitionEvent) => { if (event.persisted) refresh(); };
    refresh();
    document.addEventListener("visibilitychange", visible);
    window.addEventListener("pageshow", restored);
    return () => {
      document.removeEventListener("visibilitychange", visible);
      window.removeEventListener("pageshow", restored);
    };
  }, [router]);
  return <Button variant="quiet" size="sm" pending={pending} onClick={() => startTransition(() => router.refresh())}>Refresh quotes</Button>;
}
