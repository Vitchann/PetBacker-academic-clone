import { authed } from "@/backend/http";
import { enquirySchema } from "@/backend/schemas";
import { listEnquiries, submitEnquiry } from "@/backend/services/support";

export const GET = authed(null, ({ user }) => listEnquiries(user));
export const POST = authed(enquirySchema, ({ user, body }) => submitEnquiry(user, body));
