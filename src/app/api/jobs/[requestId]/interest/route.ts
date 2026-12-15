import { authed } from "@/backend/http";
import { expressInterest } from "@/backend/services/jobs";

export const POST = authed(null, ({ user, params }) => expressInterest(user, params.requestId));
