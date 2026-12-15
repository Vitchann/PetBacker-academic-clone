import { authed } from "@/backend/http";
import { getJob } from "@/backend/services/jobs";

export const GET = authed(null, ({ user, params }) => getJob(user, params.requestId));
