import "server-only";
import { notFound } from "next/navigation";
import { DomainError } from "@/shared/errors";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Loads a page record by its URL id. A missing record and somebody else's record both show the 404 page. */
export async function loadOr404<T>(id: string, load: () => Promise<T>): Promise<T> {
  if (!UUID.test(id)) notFound();
  try {
    return await load();
  } catch (e) {
    if (e instanceof DomainError && (e.code === "NOT_FOUND" || e.code === "FORBIDDEN")) notFound();
    throw e;
  }
}

export type Query = Promise<Record<string, string | string[] | undefined>>;

export async function readQuery(query: Query): Promise<Record<string, string | undefined>> {
  return Object.fromEntries(Object.entries(await query).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v]));
}

/** Only paths inside this site are accepted as a return address after login. */
export const safeNext = (next: string | undefined) => (next && /^\/(?![/\\])/.test(next) ? next : "/");
