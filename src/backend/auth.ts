import "server-only";
import bcrypt from "bcryptjs";
import { randomUUID } from "node:crypto";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { DomainError } from "@/shared/errors";
import { db } from "./db";
import { appUrl } from "./url";

const COOKIE = "pc_session";
const SESSION_DAYS = 7;
const HASH_ROUNDS = 11;
// Compared against when the email is unknown, so both cases take the same time.
const DUMMY_HASH = bcrypt.hashSync("no-such-account", HASH_ROUNDS);

function secret() {
  const value = process.env.SESSION_SECRET;
  if (!value || value.length < 20) throw new Error("SESSION_SECRET is missing or too short. See .env.example.");
  return new TextEncoder().encode(value);
}

export type SessionUser = {
  id: string;
  email: string;
  displayName: string;
  isBacker: boolean;
};

async function sign(purpose: "session" | "reset", userId: string, version: number, expires: string) {
  return new SignJWT({ v: version }).setProtectedHeader({ alg: "HS256" }).setSubject(userId).setAudience(purpose).setIssuedAt().setExpirationTime(expires).sign(secret());
}

async function verify(purpose: "session" | "reset", token: string) {
  try {
    const { payload } = await jwtVerify(token, secret(), { audience: purpose, algorithms: ["HS256"] });
    return { userId: payload.sub as string, version: payload.v as number };
  } catch {
    return null;
  }
}

async function startSession(userId: string, version: number) {
  (await cookies()).set(COOKIE, await sign("session", userId, version, `${SESSION_DAYS}d`), {
    httpOnly: true,
    sameSite: "lax",
    secure: appUrl().startsWith("https://"),
    path: "/",
    maxAge: SESSION_DAYS * 86_400,
  });
}

/** The credential version is checked on every request, so a password change ends other sessions. */
export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const claim = await verify("session", token);
  if (!claim) return null;
  const user = await db.user.findUnique({ where: { user_id: claim.userId }, include: { credential: true, backer_profile: { select: { user_id: true } } } });
  if (!user?.credential || user.credential.version !== claim.version) return null;
  return { id: user.user_id, email: user.email, displayName: user.display_name, isBacker: Boolean(user.backer_profile) };
});

export async function requireUser(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) throw new DomainError("UNAUTHENTICATED", "Please log in to continue.");
  return user;
}

export async function requirePageUser(returnTo: string): Promise<SessionUser> {
  return (await getCurrentUser()) ?? redirect(`/login?next=${encodeURIComponent(returnTo)}`);
}

// ── UC-05, UC-06, UC-07, UC-20 ──

export async function register(input: { email: string; displayName: string; password: string }) {
  if (await db.user.findUnique({ where: { email: input.email } })) {
    throw new DomainError("CONFLICT", "An account with this email already exists.", { email: "This email is already registered." });
  }
  const user = await db.user.create({
    data: {
      email: input.email,
      display_name: input.displayName,
      auth_ref: `local:${randomUUID()}`,
      credential: { create: { password_hash: await bcrypt.hash(input.password, HASH_ROUNDS) } },
    },
  });
  await startSession(user.user_id, 1);
}

export async function login(input: { email: string; password: string }) {
  const user = await db.user.findUnique({ where: { email: input.email }, include: { credential: true } });
  const ok = await bcrypt.compare(input.password, user?.credential?.password_hash ?? DUMMY_HASH);
  if (!user?.credential || !ok) throw new DomainError("VALIDATION", "The email or password is not correct.");
  await startSession(user.user_id, user.credential.version);
}

export async function logout() {
  (await cookies()).delete(COOKIE);
}

/**
 * UC-07. The report leaves reset tokens and delivery outside the model, so nothing is stored:
 * the signed link is written to the server log in place of an email.
 */
export async function requestPasswordReset(email: string) {
  const user = await db.user.findUnique({ where: { email }, include: { credential: true } });
  if (!user?.credential) return;
  const token = await sign("reset", user.user_id, user.credential.version, "30m");
  if (resetLinkLogged()) console.info(`[password reset] ${appUrl()}/reset-password?token=${token}`);
}

/**
 * The link is the only delivery channel, so it is logged on a developer machine and in tests.
 * A public deployment (Vercel) keeps its logs readable by others, so there the token stays out
 * unless PASSWORD_RESET_LINK_LOG=1 is set on purpose for a demo.
 */
function resetLinkLogged() {
  if (process.env.PASSWORD_RESET_LINK_LOG === "1") return true;
  if (process.env.PASSWORD_RESET_LINK_LOG === "0") return false;
  return !process.env.VERCEL;
}

async function setPassword(userId: string, password: string) {
  const user = await db.user.findUniqueOrThrow({ where: { user_id: userId } });
  const credential = await db.authCredential.update({
    where: { auth_ref: user.auth_ref },
    data: { password_hash: await bcrypt.hash(password, HASH_ROUNDS), version: { increment: 1 } },
  });
  return credential.version;
}

export async function resetPassword(token: string, password: string) {
  const claim = await verify("reset", token);
  const user = claim && (await db.user.findUnique({ where: { user_id: claim.userId }, include: { credential: true } }));
  if (!claim || user?.credential?.version !== claim.version) {
    throw new DomainError("VALIDATION", "This reset link is invalid or has expired. Request a new one.");
  }
  await setPassword(claim.userId, password);
}

export async function changePassword(user: SessionUser, current: string, password: string) {
  const record = await db.user.findUniqueOrThrow({ where: { user_id: user.id }, include: { credential: true } });
  if (!record.credential || !(await bcrypt.compare(current, record.credential.password_hash))) {
    throw new DomainError("VALIDATION", "Your current password is not correct.", { currentPassword: "This password is not correct." });
  }
  await startSession(user.id, await setPassword(user.id, password));
}
