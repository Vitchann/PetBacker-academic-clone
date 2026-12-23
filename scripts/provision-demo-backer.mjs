// Creates an additional demo Backer through the same public APIs as the website.
// Run with DEMO_PASSWORD in .env; no password is written to source or output.
import "dotenv/config";
import { readFile } from "node:fs/promises";

const site = new URL(process.argv[2] ?? "http://localhost:3000");
const email = "demo-backer-2@petcare.test";
const password = process.env.DEMO_PASSWORD;
if (!password) throw new Error("DEMO_PASSWORD is missing from .env");

let cookie = "";
async function api(method, path, body, multipart = false) {
  const headers = { origin: site.origin, ...(cookie ? { cookie } : {}), ...(!multipart && body ? { "content-type": "application/json" } : {}) };
  const res = await fetch(new URL(`/api${path}`, site), { method, headers, body: multipart ? body : body ? JSON.stringify(body) : undefined });
  const setCookie = res.headers.getSetCookie().find((value) => value.startsWith("pc_session="));
  if (setCookie) cookie = setCookie.split(";")[0];
  const result = await res.json();
  if (!res.ok) throw new Error(`${method} ${path}: ${res.status} ${result.error?.message ?? "Request failed"}`);
  return result.data;
}

try {
  await api("POST", "/auth/register", { email, displayName: "Demo Backer 2", password, confirmPassword: password });
} catch (error) {
  if (!String(error).includes("already exists")) throw error;
  await api("POST", "/auth/login", { email, password });
}

async function upload(file) {
  const bytes = await readFile(new URL(`../public/demo/${file}`, import.meta.url));
  const form = new FormData();
  form.set("file", new Blob([bytes], { type: "image/jpeg" }), file);
  return (await api("POST", "/media", form, true)).ref;
}

const petPhotos = await Promise.all(["cat-grey.jpg", "cat-white.jpg", "beagle.jpg"].map(upload));
const placePhotos = [await upload("room-sofa.jpg")];
const listing = await api("POST", "/listings", {
  category: "Pet Boarding",
  title: "Demo Cat and Dog Boarding",
  description: "A demo listing for practicing the PetBacker request and quotation workflow.",
  location: "District 1, Ho Chi Minh City",
  capacity: 10,
  currency: "VND",
  petPolicies: [{ species: "Cat", weightBand: null }, { species: "Dog", weightBand: null }],
  care: { supervision: "Someone is home throughout the day", emergencyTransport: true },
  rates: [{ label: "Pet Boarding", amount: 150000, unit: "night" }],
  petPhotos,
  placePhotos,
});
console.log(JSON.stringify({ email, listingUrl: new URL(`/services/${listing.id}`, site).toString() }));
