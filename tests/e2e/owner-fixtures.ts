import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { test as base } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { session, type Client } from "./helpers";

const url = new URL(process.env.TEST_DATABASE_URL!);
if (!["localhost", "127.0.0.1", "[::1]"].includes(url.hostname) || !url.pathname.endsWith("_test")) throw new Error("Owner tests require a loopback _test database");
export const ownerDb = new PrismaClient({ datasourceUrl: url.href });
type OwnerSession = (who: Parameters<typeof session>[1]) => ReturnType<typeof session>;

export const test = base.extend<{ ownerSession: OwnerSession }>({
  ownerSession: async ({ browser }, provide) => {
    const sessions: Awaited<ReturnType<typeof session>>[] = [];
    try {
      await provide(async (who) => {
        const result = await session(browser, who);
        sessions.push(result);
        return result;
      });
    } finally {
      await Promise.all(sessions.map((s) => s.page.context().close()));
    }
  },
});

export async function uploadPetPhoto(api: Client, file = "public/demo/cat-silver.jpg") {
  const response = await api.request.post("/api/media", { multipart: { file: { name: "pet.jpg", mimeType: "image/jpeg", buffer: await readFile(file) } } });
  if (!response.ok()) throw new Error(`Fixture upload failed: ${response.status()}`);
  return (await response.json()).data.ref as string;
}

export async function listedService(title = "Morning Walks in Thu Duc") {
  return ownerDb.serviceListing.findFirstOrThrow({ where: { title, display_status: "Listed" } });
}
