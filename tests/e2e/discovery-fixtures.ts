import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { randomUUID } from "node:crypto";

// All direct fixture writes are confined to the disposable loopback test database.
const url = new URL(process.env.TEST_DATABASE_URL!);
if (!["localhost", "127.0.0.1", "[::1]"].includes(url.hostname) || !url.pathname.endsWith("_test")) throw new Error("Discovery fixtures require a local _test database");
export const discoveryDb = new PrismaClient({ datasourceUrl: url.href });
const fixtureBackers: string[] = [];

export async function retireDiscoveryFixtures() {
  // Retain historical references, but keep intentional broken-photo fixtures out of other suites' directories.
  await discoveryDb.serviceListing.updateMany({ where: { backer_id: { in: fixtureBackers } }, data: { display_status: "Closed" } });
  fixtureBackers.length = 0;
}

export async function discoveryFixtures() {
  const tag = randomUUID().slice(0, 8);
  const city = `Discovery ${tag}`;
  const backer = await discoveryDb.user.create({ data: { display_name: `Discovery Backer ${tag}`, email: `${tag}@discovery.test`, auth_ref: randomUUID(), backer_profile: { create: { bio: "Public biography", verification_label: "Verified" } } } });
  fixtureBackers.push(backer.user_id);
  const category = await discoveryDb.serviceCategory.findUniqueOrThrow({ where: { name: "Pet Boarding" } });
  const create = async (title: string, amount: number, status = "Listed", currency = "VND", photos: string[] = []) => discoveryDb.serviceListing.create({
    data: {
      title: `${title} ${tag}`, backer_id: backer.user_id, category_id: category.category_id, display_status: status,
      public_location: city, description: "Test service description", capacity: 3,
      rates: { create: [
        { rate_label: "Pet pickup", amount: 1, currency, unit: "trip", description: "Optional pickup" },
        { rate_label: "Pet Boarding", amount, currency, unit: "night" },
      ] },
      pet_policies: { create: [{ species: "Cat", weight_band: "1-5kg" }, { species: "Dog", weight_band: "20-40kg" }] },
      care_policy: { create: { supervision: "Always supervised", sleeping_arrangement: "Indoors", emergency_transport: true } },
      media: { create: photos.map((object_ref, sort_order) => ({ object_ref, sort_order, media_type: "photo/backer-or-pet" })) },
    },
  });
  const low = await create("Low service", 90000, "Listed", "VND", ["/demo/cat-silver.jpg", "/demo/missing-discovery.jpg"]);
  const high = await create("High service", 100000);
  const usd = await create("USD service", 5, "Listed", "USD", ["/demo/missing-discovery.jpg"]);
  const hidden = await create("Hidden service", 80000, "Hidden");
  const paused = await create("Paused service", 80000, "Paused");
  const closed = await create("Closed service", 80000, "Closed");
  return { city, backer, category, low, high, usd, hidden, paused, closed, create };
}
