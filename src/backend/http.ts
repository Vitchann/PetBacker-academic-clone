import "server-only";
import { Prisma } from "@prisma/client";
import { NextResponse, type NextRequest } from "next/server";
import { z, type ZodType } from "zod";
import { DomainError } from "@/shared/errors";
import { requireUser, type SessionUser } from "./auth";

type Context = { params: Promise<Record<string, string>> };

function failure(error: unknown) {
  const body = (code: string, message: string, fields?: Record<string, string>) => ({ error: { code, message, fields } });
  if (error instanceof DomainError) return NextResponse.json(body(error.code, error.message, error.fields), { status: error.status });
  if (error instanceof z.ZodError) {
    const fields: Record<string, string> = {};
    for (const issue of error.issues) fields[issue.path.join(".") || "form"] ??= issue.message;
    return NextResponse.json(body("VALIDATION", Object.values(fields)[0] ?? "Check the form and try again.", fields), { status: 400 });
  }
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002") return NextResponse.json(body("CONFLICT", "This was already saved. Refresh the page to see the latest version."), { status: 409 });
    if (error.code === "P2025") return NextResponse.json(body("NOT_FOUND", "This record no longer exists."), { status: 404 });
  }
  console.error(error);
  return NextResponse.json(body("INTERNAL", "Something went wrong on our side. Nothing was saved. Please try again."), { status: 500 });
}

/** Rejects cross-site writes. SameSite=Lax cookies already cover most cases; this is the second layer. */
function assertSameOrigin(req: NextRequest) {
  const origin = req.headers.get("origin");
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  if (origin && new URL(origin).host !== host) throw new DomainError("FORBIDDEN", "Cross-site requests are not allowed.");
}

async function readJson(req: NextRequest) {
  try {
    return await req.json();
  } catch {
    throw new DomainError("VALIDATION", "The request body must be JSON.");
  }
}

type Args<B, U> = { req: NextRequest; params: Record<string, string>; body: B; user: U };

function build<B, U>(getUser: () => Promise<U>, schema: ZodType<B> | null, fn: (a: Args<B, U>) => Promise<unknown>) {
  return async (req: NextRequest, ctx: Context) => {
    try {
      if (req.method !== "GET") assertSameOrigin(req);
      const params = (await ctx.params) ?? {}; // undefined for routes without a dynamic segment
      const user = await getUser();
      for (const [key, value] of Object.entries(params)) {
        if (/id$/i.test(key) && !z.uuid().safeParse(value).success) throw new DomainError("NOT_FOUND", "Not found.");
      }
      const body = schema ? schema.parse(await readJson(req)) : (undefined as B);
      const result = await fn({ req, params, body, user });
      return result instanceof Response ? result : NextResponse.json({ data: result ?? null });
    } catch (error) {
      return failure(error);
    }
  };
}

/** Route handler for logged-in users (BR-01). */
export const authed = <B = undefined>(schema: ZodType<B> | null, fn: (a: Args<B, SessionUser>) => Promise<unknown>) => build(requireUser, schema, fn);
/** Route handler open to Visitors. */
export const open = <B = undefined>(schema: ZodType<B> | null, fn: (a: Args<B, null>) => Promise<unknown>) => build(async () => null, schema, fn);
