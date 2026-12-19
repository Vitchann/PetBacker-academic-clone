"use client";

import { Button, LinkButton, Notice } from "@/frontend/components/ui";

/** Next 16.5 retry re-fetches the failed segment; never render a read failure as an empty list. */
export default function RequestsError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <div className="shell max-w-xl py-14">
      <Notice tone="error" title="Requests could not be loaded">Your saved requests are unchanged. Try loading this page again.</Notice>
      <div className="mt-6 flex gap-3">
        <Button onClick={retry}>Try again</Button>
        <LinkButton href="/requests" variant="outline">Requests</LinkButton>
      </div>
    </div>
  );
}
