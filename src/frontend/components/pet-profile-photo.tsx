"use client";

import clsx from "clsx";
import { useState } from "react";
import { PetPhoto } from "./ui";

/** Keep the original My Pets photo/initial design when an image cannot load. */
export function PetProfilePhoto({ src, name, className }: { src?: string; name: string; className?: string }) {
  const [failed, setFailed] = useState<string>();
  if (!src || failed === src) return <PetPhoto name={name} className={className} />;
  return <img src={src} alt={name} className={clsx("shrink-0 object-cover", className)} ref={(image) => {
    if (image?.complete && !image.naturalWidth) setFailed(src);
  }} onError={() => setFailed(src)} />;
}
