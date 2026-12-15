import { logout } from "@/backend/auth";
import { open } from "@/backend/http";

export const POST = open(null, () => logout());
