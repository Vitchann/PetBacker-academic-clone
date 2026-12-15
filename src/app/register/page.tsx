import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/backend/auth";
import { RegisterForm } from "@/frontend/components/auth-forms";
import { readQuery, safeNext, type Query } from "../_lib/page";

export const metadata: Metadata = { title: "Sign up" };

export default async function RegisterPage({ searchParams }: { searchParams: Query }) {
  const next = safeNext((await readQuery(searchParams)).next);
  if (await getCurrentUser()) redirect(next);
  return <RegisterForm next={next} />;
}
