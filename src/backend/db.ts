import "server-only";
import { Prisma, PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };
export const db = globalForPrisma.prisma ?? new PrismaClient();
if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = db;

export type Tx = Prisma.TransactionClient;
export const tx = <T>(fn: (t: Tx) => Promise<T>) => db.$transaction(fn, { maxWait: 8000, timeout: 15000 });

/** Every state change of a request, its quotations and its booking is serialised on the request row. */
export async function lockRequest(t: Tx, requestId: string) {
  await t.$queryRaw`SELECT 1 FROM "ServiceRequest" WHERE request_id = ${requestId}::uuid FOR UPDATE`;
}
export async function lockListing(t: Tx, listingId: string) {
  await t.$queryRaw`SELECT 1 FROM "ServiceListing" WHERE listing_id = ${listingId}::uuid FOR UPDATE`;
}
