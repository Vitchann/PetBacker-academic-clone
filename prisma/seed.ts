// Demo data. Every person, pet and listing here is fictional; dates are relative to the day you seed.
import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { CATEGORIES, LISTING_PHOTO } from "../src/shared/constants";
import { dayKey } from "../src/shared/dates";
import { quotationTotal } from "../src/shared/money";

const db = new PrismaClient();
const DAY = 86_400_000;
/** Platform-local time on the day `offset` days from now. */
const at = (offset: number, time = "09:00") => new Date(`${dayKey(new Date(Date.now() + offset * DAY))}T${time}:00+07:00`);
const ago = (days: number, hours = 0) => new Date(Date.now() - days * DAY - hours * 3_600_000);
const photo = (name: string) => `/demo/${name}.jpg`;

type ListingSeed = {
  backer: string; category: string; title: string; location: string; capacity: number | null; description: string; status?: string;
  rates: [label: string, amount: number, unit: string, description?: string][];
  accepts: [species: string, bands: (string | null)[]][];
  pets: string[]; place: string[]; care?: Partial<Record<"supervision" | "sleeping_arrangement" | "toilet_breaks" | "walks" | "housing_type" | "outdoor_space", string>> & { emergency_transport?: boolean };
};

const PEOPLE: Record<string, { email: string; name: string; bio?: string }> = {
  mai: { email: "owner@petcare.test", name: "Mai Tran" },
  linh: { email: "backer@petcare.test", name: "Linh Pham", bio: "I work from home and share it with two calm rescue cats. Seven years of looking after neighbours' pets taught me that routine matters more than toys, so I keep to yours: same food, same walk times, same bedtime." },
  alex: { email: "both@petcare.test", name: "Alex Le", bio: "Dog person with a fenced garden in Thu Duc. I book sitters for my own corgi too, so I know how it feels to leave a pet behind." },
  gia: { email: "gia@petcare.test", name: "Gia Vo", bio: "Former veterinary assistant. Comfortable with medication, older pets and special diets." },
  bao: { email: "bao@petcare.test", name: "Bao Do", bio: "Cats only. Quiet apartment, high shelves, sunny windows." },
  thao: { email: "thao@petcare.test", name: "Thao Bui", bio: "Boarding and daycare near West Lake for small and medium dogs." },
  khoa: { email: "khoa@petcare.test", name: "Khoa Ngo", bio: "Groomer with a small home studio. One pet at a time, no cages." },
  sam: { email: "sam@petcare.test", name: "Sam Carter" },
  nina: { email: "nina@petcare.test", name: "Nina Park" },
};

const LISTINGS: Record<string, ListingSeed> = {
  happyPaws: {
    backer: "linh", category: "Pet Boarding", title: "Happy Paws Boarding", location: "District 1, Ho Chi Minh City", capacity: 4,
    description: "Your pet stays in our living space, never in a kennel. I am home all day, send a photo update every evening and can give tablets or drops.\n\nPlease bring your pet's usual food and one item that smells of home.",
    rates: [["Pet Boarding", 150000, "night", "One pet, overnight"], ["Additional pet", 90000, "night", "From the same household"], ["Pet pickup", 80000, "trip", "Within 5 km"]],
    accepts: [["Cat", ["1-5kg", "5-10kg"]], ["Dog", ["1-5kg", "5-10kg", "10-20kg"]]],
    pets: ["cat-nap", "beagle-door", "cat-white"], place: ["room-white", "room-sofa"],
    care: { supervision: "Someone is home all day", sleeping_arrangement: "Wherever your pet likes", toilet_breaks: "4 times a day", walks: "2 walks a day", housing_type: "Townhouse", outdoor_space: "Small balcony", emergency_transport: true },
  },
  linhDaycare: {
    backer: "linh", category: "Pet Daycare", title: "Weekday Daycare with Linh", location: "District 1, Ho Chi Minh City", capacity: 3,
    description: "Drop off from 7:30 and collect by 19:00. Naps, play and two short walks.",
    rates: [["Pet Daycare", 110000, "day"]], accepts: [["Cat", [null]], ["Dog", ["1-5kg", "5-10kg"]]],
    pets: ["papillon", "cat-tuxedo", "dog-blanket"], place: ["room-sofa"],
    care: { supervision: "Someone is home all day", walks: "2 walks a day", housing_type: "Townhouse" },
  },
  gardenStay: {
    backer: "alex", category: "Pet Boarding", title: "Thu Duc Garden Stay", location: "Thu Duc, Ho Chi Minh City", capacity: 3,
    description: "A fenced 80 m² garden and a resident corgi who loves company. Best for social dogs that need space to run.",
    rates: [["Pet Boarding", 180000, "night"], ["Extra walk", 40000, "walk"]], accepts: [["Dog", [null]]],
    pets: ["corgi", "dogs-play", "puppies-tug"], place: ["garden-lawn", "garden-hammock"],
    care: { supervision: "Not left alone for more than 3 hours", sleeping_arrangement: "Dog beds in the living room", toilet_breaks: "Free garden access", walks: "2 walks a day", housing_type: "House", outdoor_space: "Fenced garden", emergency_transport: true },
  },
  gentle: {
    backer: "gia", category: "Pet Boarding", title: "Gentle Care for Senior Pets", location: "District 3, Ho Chi Minh City", capacity: 2,
    description: "A slow, quiet home for older pets or pets recovering from surgery. Medication and special diets are included.",
    rates: [["Pet Boarding", 120000, "night"], ["Medication care", 30000, "day"]], accepts: [["Cat", [null]], ["Dog", ["1-5kg", "5-10kg"]], ["Rabbit", [null]]],
    pets: ["cat-longhair", "spaniel", "rabbit-lop"], place: ["room-chair"],
    care: { supervision: "Someone is home all day", sleeping_arrangement: "Heated beds", toilet_breaks: "As needed", walks: "Short, slow walks", housing_type: "Apartment with lift", outdoor_space: "None", emergency_transport: true },
  },
  cozyCat: {
    backer: "bao", category: "Pet Boarding", title: "Cozy Cat Home", location: "Binh Thanh, Ho Chi Minh City", capacity: 3,
    description: "A cat-only apartment. No dogs, no small children, windows screened. Each cat gets a separate room for the first night.",
    rates: [["Pet Boarding", 180000, "night"]], accepts: [["Cat", ["1-5kg", "5-10kg"]]],
    pets: ["cat-silver", "kitten", "cat-orange"], place: ["room-brick", "room-fireplace"],
    care: { supervision: "Evenings and nights", sleeping_arrangement: "Own room, then free roam", housing_type: "Apartment", outdoor_space: "Screened balcony" },
  },
  westLake: {
    backer: "thao", category: "Pet Boarding", title: "West Lake Dog Boarding", location: "Tay Ho, Hanoi", capacity: 4,
    description: "Morning walks along the lake and a big shaded yard. Small and medium dogs only.",
    rates: [["Pet Boarding", 160000, "night"]], accepts: [["Dog", ["1-5kg", "5-10kg", "10-20kg"]]],
    pets: ["beagle-grass", "westie-walk", "dachshund"], place: ["garden-hedge"],
    care: { supervision: "Someone is home all day", toilet_breaks: "5 times a day", walks: "3 walks a day", housing_type: "House", outdoor_space: "Shaded yard", emergency_transport: false },
  },
  walks: {
    backer: "alex", category: "Dog Walking", title: "Morning Walks in Thu Duc", location: "Thu Duc, Ho Chi Minh City", capacity: 2,
    description: "45 minutes at your dog's pace, two dogs at most. I send the route and a photo after each walk.",
    rates: [["Dog Walking", 70000, "walk"]], accepts: [["Dog", [null]]],
    pets: ["shibas", "leash", "westie-walk"], place: ["garden-hedge"], care: { walks: "45 minutes each" },
  },
  grooming: {
    backer: "khoa", category: "Pet Grooming", title: "Calm Grooming Studio", location: "Phu Nhuan, Ho Chi Minh City", capacity: 1,
    description: "Bath, brush, nails and ears with breaks whenever your pet needs one.",
    rates: [["Bath and brush", 200000, "session"], ["Full groom", 350000, "session"]], accepts: [["Dog", ["1-5kg", "5-10kg", "10-20kg"]], ["Cat", [null]]],
    pets: ["groom-shower", "groom-bath", "groom-tub"], place: ["room-terrace"], care: { supervision: "One-to-one" },
  },
  houseSit: {
    backer: "gia", category: "House Sitting", title: "House Sitting by a Vet Assistant", location: "District 3, Ho Chi Minh City", capacity: 4,
    description: "I stay overnight at your place so your pets keep their own bed and routine.",
    rates: [["House Sitting", 300000, "night"]], accepts: [["Cat", [null]], ["Dog", [null]], ["Rabbit", [null]], ["Bird", [null]]],
    pets: ["golden-floor", "rabbit-black", "cat-tabby"], place: ["room-fireplace"], care: { supervision: "Overnight and mornings" },
  },
  taxi: {
    backer: "khoa", category: "Pet Taxi", title: "Pet Taxi to the Vet", location: "Phu Nhuan, Ho Chi Minh City", capacity: 2,
    description: "Air-conditioned car with secured carriers. I can wait at the clinic and drive you home.",
    rates: [["One-way ride", 90000, "trip"], ["Return ride", 160000, "trip"]], accepts: [["Dog", [null]], ["Cat", [null]], ["Rabbit", [null]]],
    pets: ["dog-car", "golden-portrait", "corgi-rest"], place: ["garden-hedge"], care: {},
  },
  paused: {
    backer: "bao", category: "Pet Daycare", title: "Cat Daycare (on a break)", location: "Binh Thanh, Ho Chi Minh City", capacity: 2, status: "Paused",
    description: "Daytime cat company. Back next month.",
    rates: [["Pet Daycare", 120000, "day"]], accepts: [["Cat", [null]]], pets: ["cat-grey", "cat-silver", "cat-nap"], place: ["room-brick"], care: {},
  },
};

const PETS: Record<string, { owner: string; name: string; species: string; breed: string; weight_band: string; photos: string[] }> = {
  mochi: { owner: "mai", name: "Mochi", species: "Cat", breed: "British Shorthair", weight_band: "1-5kg", photos: ["cat-grey"] },
  biscuit: { owner: "mai", name: "Biscuit", species: "Dog", breed: "Beagle", weight_band: "10-20kg", photos: ["beagle"] },
  waffle: { owner: "alex", name: "Waffle", species: "Dog", breed: "Corgi", weight_band: "10-20kg", photos: ["corgi-rest"] },
  luna: { owner: "sam", name: "Luna", species: "Cat", breed: "Domestic Shorthair", weight_band: "1-5kg", photos: ["kitten"] },
  pepper: { owner: "sam", name: "Pepper", species: "Cat", breed: "Maine Coon mix", weight_band: "5-10kg", photos: ["cat-longhair"] },
  coco: { owner: "nina", name: "Coco", species: "Dog", breed: "Papillon", weight_band: "1-5kg", photos: ["papillon"] },
  honey: { owner: "nina", name: "Honey", species: "Dog", breed: "Golden Retriever", weight_band: "20-40kg", photos: ["golden-sit"] },
};

async function main() {
  const password = process.env.DEMO_PASSWORD;
  if (!password) throw new Error("Set DEMO_PASSWORD in .env before seeding.");
  if ((await db.user.count()) > 0) {
    console.log("The database already has users, so nothing was seeded. Use `npm run db:reset` to wipe and reseed.");
    return;
  }
  const hash = await bcrypt.hash(password, 11);

  const categories: Record<string, string> = {};
  for (const c of CATEGORIES) categories[c.name] = (await db.serviceCategory.upsert({ where: { name: c.name }, create: { name: c.name }, update: {} })).category_id;

  const users: Record<string, string> = {};
  for (const [key, p] of Object.entries(PEOPLE)) {
    const u = await db.user.create({
      data: {
        email: p.email, display_name: p.name, auth_ref: `seed:${key}`, created_at: ago(200 - Object.keys(users).length * 12),
        credential: { create: { password_hash: hash } },
        backer_profile: p.bio ? { create: { bio: p.bio } } : undefined,
      },
    });
    users[key] = u.user_id;
  }

  const pets: Record<string, string> = {};
  for (const [key, p] of Object.entries(PETS)) {
    const row = await db.pet.create({
      data: {
        owner_id: users[p.owner], name: p.name, species: p.species, breed: p.breed, weight_band: p.weight_band,
        media: { create: p.photos.map((x) => ({ object_ref: photo(x), media_type: "image" })) },
      },
    });
    pets[key] = row.pet_id;
  }

  const listings: Record<string, string> = {};
  for (const [key, l] of Object.entries(LISTINGS)) {
    const row = await db.serviceListing.create({
      data: {
        backer_id: users[l.backer], category_id: categories[l.category], title: l.title, description: l.description, public_location: l.location,
        capacity: l.capacity, display_status: l.status ?? "Listed",
        rates: { create: l.rates.map(([rate_label, amount, unit, description]) => ({ rate_label, amount, unit, currency: "VND", description })) },
        pet_policies: { create: l.accepts.flatMap(([species, bands]) => bands.map((weight_band) => ({ species, weight_band }))) },
        care_policy: { create: l.care ?? {} },
        media: {
          create: [
            ...l.pets.map((p) => ({ object_ref: photo(p), media_type: LISTING_PHOTO.BackerOrPet })),
            ...l.place.map((p) => ({ object_ref: photo(p), media_type: LISTING_PHOTO.Place })),
          ].map((m, sort_order) => ({ ...m, sort_order })),
        },
      },
    });
    listings[key] = row.listing_id;
  }

  // ── Transactions ──

  type Item = [type: string, unit: string, quantity: number, amount: number];
  async function request(o: { owner: string; category?: string; pets: string[]; start: Date; end: Date; location?: string; status?: string; submitted?: Date; pickup?: boolean; notes?: string; target?: string }) {
    const created = o.submitted ?? ago(1);
    return db.serviceRequest.create({
      data: {
        owner_id: users[o.owner], category_id: categories[o.category ?? "Pet Boarding"], target_listing_id: o.target ? listings[o.target] : null,
        service_location: o.location ?? "District 1, Ho Chi Minh City", starts_at: o.start, ends_at: o.end, pickup_required: o.pickup ?? false, notes: o.notes,
        status: o.status ?? "Submitted", created_at: created, submitted_at: o.status === "Draft" ? null : created,
        pets: { create: o.pets.map((p) => ({ pet_id: pets[p] })) },
      },
    });
  }
  async function quote(requestId: string, listing: string, items: Item[], sent: Date, status = "Sent") {
    const backer = users[LISTINGS[listing].backer];
    const rows = items.map(([item_type, unit, quantity, unit_amount]) => ({ item_type, unit, quantity, unit_amount }));
    const q = await db.quotation.create({
      data: { request_id: requestId, listing_id: listings[listing], status, currency: "VND", created_at: sent, sent_at: sent, items: { create: rows } },
    });
    const key = { request_id: requestId, backer_id: backer };
    const c = await db.conversation.upsert({ where: { request_id_backer_id: key }, create: { ...key, created_at: sent }, update: {} });
    return { id: q.quotation_id, total: quotationTotal(rows, "VND"), conversation: c.conversation_id };
  }
  async function talk(conversation_id: string, start: Date, lines: [who: string, body: string][]) {
    for (const [n, [who, body]] of lines.entries()) {
      await db.message.create({ data: { conversation_id, sender_id: users[who], body, sent_at: new Date(start.getTime() + n * 7 * 60_000) } });
    }
  }
  let attempt = 0;
  async function booking(o: {
    owner: string; listing: string; pets: string[]; start: Date; end: Date; items: Item[]; paid: Date; status: string; failedFirst?: boolean;
    completed?: Date; cancelled?: Date; reason?: string; review?: [rating: number, comment: string, when: Date]; notes?: string; pickup?: boolean;
  }) {
    const r = await request({
      owner: o.owner, category: LISTINGS[o.listing].category, pets: o.pets, start: o.start, end: o.end, location: LISTINGS[o.listing].location,
      status: "Hired", submitted: new Date(o.paid.getTime() - 5 * 3_600_000), notes: o.notes, pickup: o.pickup,
    });
    const q = await quote(r.request_id, o.listing, o.items, new Date(o.paid.getTime() - 3 * 3_600_000), "Accepted");
    const money = { amount: q.total, currency: "VND", quotation_id: q.id, quotation_version: 1 };
    const key = () => `seed-attempt-${String(++attempt).padStart(4, "0")}`;
    const before = new Date(o.paid.getTime() - 4 * 60_000);
    const b = await db.booking.create({
      data: {
        request_id: r.request_id, quotation_id: q.id, starts_at: o.start, ends_at: o.end, agreed_amount: q.total, currency: "VND", status: o.status,
        created_at: before, confirmed_at: o.paid, completed_at: o.completed, cancelled_at: o.cancelled, cancellation_reason: o.reason,
        payments: {
          create: [
            ...(o.failedFirst ? [{ ...money, attempt_key: key(), external_ref: `mock/demo-card:seed-${attempt}`, status: "Failed", created_at: before, resolved_at: before }] : []),
            { ...money, attempt_key: key(), external_ref: `mock/demo-card:seed-${attempt}`, status: "Succeeded", created_at: o.paid, resolved_at: o.paid },
          ],
        },
        review: o.review ? { create: { rating: o.review[0], comment: o.review[1], created_at: o.review[2] } } : undefined,
      },
    });
    return { id: b.booking_id, conversation: q.conversation };
  }

  // Mai: receiving quotes
  const compare = await request({ owner: "mai", pets: ["mochi"], start: at(12), end: at(16), submitted: ago(1, 3), notes: "Mochi hides for the first hour. Please leave the carrier open.", pickup: true });
  const q1 = await quote(compare.request_id, "happyPaws", [["Pet Boarding", "night", 4, 150000], ["Pet pickup", "trip", 1, 80000]], ago(1));
  await talk(q1.conversation, ago(0, 22), [
    ["linh", "Hi Mai! I can take Mochi on those dates and pick him up around 9."],
    ["mai", "Thank you. Will he be alone with your two cats at night?"],
    ["linh", "No, I keep newcomers in my room for the first night. You are welcome to visit beforehand."],
  ]);
  const q2 = await quote(compare.request_id, "cozyCat", [["Pet Boarding", "night", 4, 180000]], ago(0, 20));
  await talk(q2.conversation, ago(0, 19), [["bao", "Hello! Mochi would have a room of his own here. I cannot offer pickup, sorry."]]);

  // Mai: open, then draft, then cancelled
  await request({ owner: "mai", pets: ["biscuit"], start: at(20), end: at(22), submitted: ago(0, 2), location: "Thu Duc, Ho Chi Minh City", notes: "Biscuit pulls on the lead." });
  await db.serviceRequest.create({ data: { owner_id: users.mai, category_id: categories["Pet Grooming"], service_location: "Phu Nhuan, Ho Chi Minh City", starts_at: at(6, "10:00"), ends_at: at(6, "12:00"), status: "Draft" } });
  await request({ owner: "mai", pets: ["biscuit"], start: at(3), end: at(5), status: "Cancelled", submitted: ago(6) });

  // Mai and Linh: scheduled (after one failed payment), in service, and cancelled
  const scheduled = await booking({ owner: "mai", listing: "happyPaws", pets: ["biscuit"], start: at(5), end: at(8), items: [["Pet Boarding", "night", 3, 150000]], paid: ago(2), status: "Confirmed", failedFirst: true });
  await talk(scheduled.conversation, ago(1, 20), [["mai", "All paid. See you soon!"], ["linh", "Lovely. Please bring Biscuit's own food if you can."]]);
  const inService = await booking({ owner: "mai", listing: "happyPaws", pets: ["mochi"], start: at(-1), end: at(2), items: [["Pet Boarding", "night", 3, 150000], ["Pet pickup", "trip", 1, 80000]], paid: ago(4), status: "Confirmed", pickup: true });
  await db.careUpdate.createMany({
    data: [
      { booking_id: inService.id, body: "Mochi arrived safely and is exploring the sofa.", media_ref: null, recorded_at: ago(0, 20) },
      { booking_id: inService.id, body: "Full breakfast, then straight back to sleep.", media_ref: photo("cat-nap"), recorded_at: ago(0, 1) },
    ],
  });
  await booking({ owner: "mai", listing: "linhDaycare", pets: ["mochi"], start: at(2, "08:00"), end: at(2, "18:00"), items: [["Pet Daycare", "day", 1, 110000]], paid: ago(5), status: "Cancelled", cancelled: ago(3), reason: "[Pet Owner, before service] My trip was moved to next month." });

  // Mai and Bao: completed, waiting for Mai to close and review
  await booking({ owner: "mai", listing: "cozyCat", pets: ["mochi"], start: at(-6), end: at(-1, "08:00"), items: [["Pet Boarding", "night", 5, 180000]], paid: ago(9), status: "Completed", completed: ago(0, 20) });

  // Finished bookings with reviews
  const done = (owner: string, listing: string, pet: string[], days: number, n: number, item: Item, rating: number, comment: string) =>
    booking({ owner, listing, pets: pet, start: at(-days), end: at(-days + n, "18:00"), items: [item], paid: ago(days + 3), status: "Closed", completed: ago(days - n - 0.5), review: [rating, comment, ago(days - n - 1)] });
  await done("sam", "happyPaws", ["luna", "pepper"], 30, 3, ["Pet Boarding", "night", 3, 240000], 5, "Photos every evening, and both cats came home relaxed. Linh noticed Pepper was drinking more than usual and told us.");
  await done("nina", "happyPaws", ["coco"], 45, 2, ["Pet Boarding", "night", 2, 150000], 4, "Very caring. Pickup was twenty minutes late, but Linh let me know.");
  await done("nina", "gardenStay", ["honey"], 25, 4, ["Pet Boarding", "night", 4, 180000], 5, "Honey slept for a whole day after all that running. The garden is as big as it looks.");
  await done("sam", "cozyCat", ["luna"], 60, 5, ["Pet Boarding", "night", 5, 180000], 5, "Spotless flat and clear house rules. Luna had a window seat the whole time.");
  await done("sam", "gentle", ["pepper"], 18, 2, ["Pet Boarding", "night", 2, 120000], 4, "Gave Pepper her tablets on time, which I can never manage.");
  await done("nina", "grooming", ["coco"], 14, 0, ["Full groom", "session", 1, 350000], 5, "No cage and no stress. Coco wagged her way out.");
  await done("mai", "gardenStay", ["biscuit"], 70, 2, ["Pet Boarding", "night", 2, 180000], 4, "Great space for a beagle. Bring a towel if it rains.");
  await done("alex", "westLake", ["waffle"], 40, 3, ["Pet Boarding", "night", 3, 160000], 5, "Lake walks twice a day and lots of pictures.");
  await done("nina", "walks", ["honey"], 9, 0, ["Dog Walking", "walk", 1, 70000], 5, "On time, and the route map is a nice touch.");

  // Open jobs from other owners
  await request({ owner: "sam", pets: ["luna", "pepper"], start: at(9), end: at(13), submitted: ago(0, 6), notes: "They eat separately: Pepper is on a kidney diet.", pickup: true });
  await request({ owner: "nina", pets: ["coco"], start: at(4), end: at(6), submitted: ago(0, 4) });
  await request({ owner: "nina", pets: ["honey"], start: at(7, "06:30"), end: at(7, "07:30"), submitted: ago(0, 3), category: "Dog Walking", location: "Thu Duc, Ho Chi Minh City" });
  await request({ owner: "sam", pets: ["luna"], start: at(3, "08:00"), end: at(3, "18:00"), submitted: ago(0, 5), category: "Pet Daycare" });

  await db.favorite.createMany({ data: [{ user_id: users.mai, listing_id: listings.happyPaws }, { user_id: users.mai, listing_id: listings.gentle }] });
  await db.supportEnquiry.create({
    data: { user_id: users.mai, enquiry_type: "Account and profile", title: "Changing my email address", message: "Can I move my account to a new email address?", created_at: ago(10) },
  });

  console.log(`Seeded ${Object.keys(users).length} users, ${Object.keys(listings).length} listings and ${await db.booking.count()} bookings.`);
  console.log(`Demo accounts (password from DEMO_PASSWORD): ${["mai", "linh", "alex"].map((k) => PEOPLE[k].email).join(", ")}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
