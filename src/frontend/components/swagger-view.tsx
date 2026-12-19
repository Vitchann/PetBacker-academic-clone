"use client";

import { useEffect } from "react";

const VERSION = "5.17.14";
const BASE = `https://cdn.jsdelivr.net/npm/swagger-ui-dist@${VERSION}`;

type SwaggerUI = (options: { url: string; dom_id: string; deepLinking: boolean; persistAuthorization: boolean }) => unknown;

function load(tag: "script" | "link", attrs: Record<string, string>) {
  return new Promise<void>((resolve, reject) => {
    const el = document.createElement(tag);
    Object.assign(el, attrs);
    el.addEventListener("load", () => resolve());
    el.addEventListener("error", () => reject(new Error(`Could not load ${attrs.src ?? attrs.href}`)));
    document.head.append(el);
  });
}

/** Swagger UI for /openapi.json. The viewer comes from a CDN, so the page needs internet. */
export function SwaggerView() {
  useEffect(() => {
    let alive = true;
    (async () => {
      await load("link", { rel: "stylesheet", href: `${BASE}/swagger-ui.css` });
      await load("script", { src: `${BASE}/swagger-ui-bundle.js` });
      if (!alive) return;
      const bundle = (window as unknown as { SwaggerUIBundle: SwaggerUI }).SwaggerUIBundle;
      bundle({ url: "/openapi.json", dom_id: "#swagger-ui", deepLinking: true, persistAuthorization: false });
    })().catch(() => {
      const box = document.getElementById("swagger-ui");
      if (box) box.textContent = "Could not load Swagger UI. Check the internet connection, or open /openapi.json directly.";
    });
    return () => {
      alive = false;
    };
  }, []);

  return <div id="swagger-ui" className="min-h-[50vh] rounded-2xl bg-white p-2" />;
}
