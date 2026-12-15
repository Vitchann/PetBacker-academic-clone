import type { Metadata } from "next";
import { ForgotPasswordForm } from "@/frontend/components/auth-forms";

export const metadata: Metadata = { title: "Reset your password" };

export default function ForgotPasswordPage() {
  return <ForgotPasswordForm />;
}
