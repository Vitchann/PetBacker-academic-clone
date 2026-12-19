"use client";

import { Button, LinkButton, Notice } from "@/frontend/components/ui";

export default function ServicesError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <div className="shell py-7 md:py-10">
      <Notice tone="error">
        <h1 className="text-xl">We couldn’t load this service page</h1>
        <p className="mt-2">Please try again. Your search is still in the address bar.</p>
        <div className="mt-4 flex flex-wrap gap-3">
          <Button onClick={retry}>Try again</Button>
          <LinkButton href="/services" variant="outline">Find services</LinkButton>
        </div>
      </Notice>
    </div>
  );
}
