"use client";

import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";

export type Fields = Record<string, string>;

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly fields: Fields = {},
  ) {
    super(message);
  }
}

const OFFLINE = "We could not reach the server. Check your connection and try again.";

/** Calls the backend. Anything but a confirmed success throws, so a failure is never shown as a success (NFR-04). */
export async function api<T = unknown>(method: string, path: string, body?: unknown): Promise<T> {
  const form = body instanceof FormData;
  let res: Response;
  try {
    res = await fetch(`/api${path}`, {
      method,
      headers: body === undefined || form ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : form ? body : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(OFFLINE, 0);
  }
  const json = await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(json?.error?.message ?? "Something went wrong. Please try again.", res.status, json?.error?.fields);
  return json?.data as T;
}

/** Runs one server action at a time and keeps its pending and error state for the form. */
export function useAction() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fields, setFields] = useState<Fields>({});

  const run = useCallback(
    async <T>(work: () => Promise<T>, onDone?: (result: T) => void): Promise<void> => {
      setPending(true);
      setError(null);
      setFields({});
      try {
        const result = await work();
        onDone?.(result);
      } catch (e) {
        if (e instanceof ApiError && e.status === 401) {
          router.push(`/login?next=${encodeURIComponent(location.pathname + location.search)}`);
          return;
        }
        setError(e instanceof Error ? e.message : "Something went wrong. Please try again.");
        if (e instanceof ApiError) setFields(e.fields);
      } finally {
        setPending(false);
      }
    },
    [router],
  );

  return { run, pending, error, fields, setError, setFields };
}
