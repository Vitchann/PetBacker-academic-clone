"use client";

import { Button, LinkButton, Notice } from "@/frontend/components/ui";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="shell max-w-xl py-14">
      <Notice tone="error" title="This page could not be loaded">
        Nothing you saved was lost. Try again in a moment.
      </Notice>
      <div className="mt-6 flex gap-3">
        <Button onClick={reset}>Try again</Button>
        <LinkButton href="/" variant="outline">
          Go to Explore
        </LinkButton>
      </div>
    </div>
  );
}
