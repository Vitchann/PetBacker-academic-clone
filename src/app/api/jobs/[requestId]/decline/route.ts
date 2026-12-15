import { authed } from "@/backend/http";
import { declineJob } from "@/backend/services/jobs";

export const POST = authed(null, ({ user, params }) => declineJob(user, params.requestId));
