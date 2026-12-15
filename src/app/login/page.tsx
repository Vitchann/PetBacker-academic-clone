import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/backend/auth";
import { LoginForm } from "@/frontend/components/auth-forms";
import { readQuery, safeNext, type Query } from "../_lib/page";

export const metadata: Metadata = { title: "Log in" };

export default async function LoginPage({ searchParams }: { searchParams: Query }) {
  const q = await readQuery(searchParams);
  const next = safeNext(q.next);
  if (await getCurrentUser()) redirect(next);
  return <LoginForm next={next} justReset={q.reset === "1"} />;
}
