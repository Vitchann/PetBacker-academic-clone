// Prepares the dedicated test database: migrate, empty every table, seed.
import "dotenv/config";
import { execSync } from "node:child_process";
import { PrismaClient } from "@prisma/client";

const url = process.env.TEST_DATABASE_URL;
if (!url || !new URL(url).pathname.endsWith("_test")) {
  console.error('TEST_DATABASE_URL must point at a database whose name ends with "_test", because this script empties it.');
  process.exit(1);
}
const env = { ...process.env, DATABASE_URL: url };

async function main() {
  execSync("npx prisma migrate deploy", { env, stdio: "inherit" });
  const db = new PrismaClient({ datasourceUrl: url });
  const tables = await db.$queryRaw<{ tablename: string }[]>`SELECT tablename::text FROM pg_tables WHERE schemaname = 'public' AND tablename <> '_prisma_migrations'`;
  await db.$executeRawUnsafe(`TRUNCATE ${tables.map((t) => `"${t.tablename}"`).join(", ")} CASCADE`);
  await db.$disconnect();
  execSync("npx tsx prisma/seed.ts", { env, stdio: "inherit" });
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
