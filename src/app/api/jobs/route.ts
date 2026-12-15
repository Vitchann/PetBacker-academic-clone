import { authed } from "@/backend/http";
import { listJobs } from "@/backend/services/jobs";

export const GET = authed(null, ({ user }) => listJobs(user));
