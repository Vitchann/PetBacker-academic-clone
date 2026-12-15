import type { Metadata } from "next";
import { ResetPasswordForm } from "@/frontend/components/auth-forms";
import { readQuery, type Query } from "../_lib/page";

export const metadata: Metadata = { title: "Choose a new password", referrer: "no-referrer" };

export default async function ResetPasswordPage({ searchParams }: { searchParams: Query }) {
  return <ResetPasswordForm token={(await readQuery(searchParams)).token ?? ""} />;
}
