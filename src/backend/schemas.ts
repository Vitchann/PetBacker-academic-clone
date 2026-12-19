import { z } from "zod";
import { dayKey } from "@/shared/dates";
import {
  CATEGORIES, CURRENCIES, GENERAL_ENQUIRY_TYPES, MAX_LISTING_PHOTOS, SPECIES, UNITS, WEIGHT_BANDS,
} from "@/shared/constants";

const text = (max: number, label: string) =>
  z.string({ error: `${label} is required.` }).trim().min(1, `${label} is required.`).max(max, `${label} can be at most ${max} characters.`);
const optionalText = (max: number, label: string) =>
  z.string().trim().max(max, `${label} can be at most ${max} characters.`).nullish().transform((v) => v || null);

export const uuid = z.uuid("Invalid identifier.");
const email = z.string().trim().toLowerCase().max(254).pipe(z.email("Enter a valid email address."));
const newPassword = z.string().min(8, "Use at least 8 characters.").max(72, "Use at most 72 characters.");
// Accept JSON numbers and decimal form fields. Never coerce null, booleans or arrays.
const number = (message: string) => z.preprocess(
  (v) => typeof v === "string" && /^-?(?:\d+\.?\d*|\.\d+)$/.test(v.trim()) ? Number(v) : v,
  z.number({ error: message }),
);
const amount = number("Enter an amount.")
  .pipe(z.number()
  .min(0, "The amount cannot be negative.")
  .max(9_999_999_999, "The amount is too large.")
  .refine((v) => Math.abs(v * 100 - Math.round(v * 100)) < 1e-4, "Use at most two decimals."));

const confirmed = <T extends { password: string; confirmPassword: string }>(v: T) => v.password === v.confirmPassword;
const mismatch = { path: ["confirmPassword"], error: "The passwords do not match." };

export const registerSchema = z
  .object({ email, displayName: text(120, "User name"), password: newPassword, confirmPassword: z.string() })
  .refine(confirmed, mismatch);
export const loginSchema = z.object({ email, password: z.string().min(1, "Enter your password.").max(200) });
export const resetRequestSchema = z.object({ email });
export const resetSchema = z.object({ token: z.string().min(1), password: newPassword, confirmPassword: z.string() }).refine(confirmed, mismatch);
export const changePasswordSchema = z
  .object({ currentPassword: z.string().min(1, "Enter your current password."), password: newPassword, confirmPassword: z.string() })
  .refine(confirmed, mismatch);
export const profileSchema = z.object({ displayName: text(120, "Name"), bio: optionalText(2000, "Bio") });

const objectRef = z.string().max(255);
// Optional must preserve undefined for PUT: omitted keeps the stored value; null clears it.
const petText = (max: number, label: string) => z.string().trim().max(max, `${label} can be at most ${max} characters.`).transform((v) => v || null).nullable().optional();
const blankPetValue = (v: unknown) => typeof v === "string" ? v.trim() || null : v;
const petBirthdate = z.iso.date({ error: "Enter a valid birth date (YYYY-MM-DD)." })
  .refine((v) => !v.startsWith("0000-"), "Enter a valid birth date (YYYY-MM-DD).")
  .refine((v) => v <= dayKey(new Date()), "Birth date cannot be in the future.");
export const petSchema = z.object({
  name: text(80, "Pet name"),
  species: z.enum(SPECIES, { error: "Choose a pet type." }),
  breed: optionalText(80, "Breed"),
  weightBand: z.enum(WEIGHT_BANDS).nullish().transform((v) => v ?? null),
  sex: z.preprocess(blankPetValue, z.enum(["Male", "Female"], { error: "Choose Male, Female or Not specified." }).nullable()).optional(),
  birthdate: z.preprocess(blankPetValue, petBirthdate.nullable()).optional(),
  clinic: petText(160, "Clinic"),
  health: petText(1000, "Health notes"),
  behavior: petText(1000, "Behavior notes"),
  photos: z.array(objectRef.min(1, "Upload the photo again.")).max(6, "Add up to 6 photos.").refine((refs) => new Set(refs).size === refs.length, "Choose each photo only once.").default([]),
}).strict();

// Existing profiles without photos remain editable; new profiles need a real upload.
export const createPetSchema = petSchema.extend({
  photos: petSchema.shape.photos.unwrap().min(1, "Add at least one photo."),
});

const draftDate = z.union([z.iso.datetime({ offset: true }), z.date()], { error: "Choose a valid date and time." }).pipe(z.coerce.date()).nullable().optional();
export const requestDraftSchema = z.object({
  category: z.enum(CATEGORIES.map((c) => c.name) as [string, ...string[]]).optional(),
  targetListingId: uuid.nullish(),
  startsAt: draftDate,
  endsAt: draftDate,
  location: z.string().trim().max(160, "Location can be at most 160 characters.").optional(),
  petIds: z.array(uuid).max(20).optional(),
  notes: optionalText(2000, "Notes").optional(),
  pickupRequired: z.boolean().nullable().optional(),
});
export type RequestDraftInput = z.infer<typeof requestDraftSchema>;
export const requestSubmitSchema = z.object({ expectedReview: z.string().max(20000).optional() });

const item = z.object({
  itemType: text(80, "Item"),
  unit: optionalText(30, "Unit"),
  quantity: number("Enter a quantity.").pipe(
    z.number().positive("Quantity must be above zero.").max(9999).refine((v) => Math.abs(v * 100 - Math.round(v * 100)) < 1e-6, "Use at most two decimals."),
  ),
  unitAmount: amount,
});
export const quotationSchema = z.object({ items: z.array(item).min(1, "Add at least one quotation item.").max(20) });
export const sendQuotationSchema = quotationSchema.extend({ listingId: uuid });
export type QuotationItemInput = z.infer<typeof item>;

export const PAYMENT_METHODS = ["Demo card", "Demo e-wallet", "Demo bank transfer"] as const;
export const MOCK_OUTCOMES = ["success", "failure", "unresolved"] as const;
export const paySchema = z.object({
  attemptKey: z.string().min(16).max(128),
  method: z.enum(PAYMENT_METHODS, { error: "Choose a payment method." }),
  outcome: z.enum(MOCK_OUTCOMES),
  // Match DECIMAL(12,2) without rounding a different charge into a match.
  expectedAmount: z.union([z.string(), z.number()]).transform(String)
    .pipe(z.string().regex(/^\d{1,10}(?:\.\d{1,2})?$/, "Enter a valid amount with at most two decimals.")),
  expectedVersion: z.number().int().positive(),
  agreeTerms: z.literal(true, { error: "Agree to the terms before paying." }),
});
export const reconcileSchema = z.object({ outcome: z.enum(["success", "failure"]) });

export const closeSchema = z.object({
  rating: z.number({ error: "Choose a rating." }).int().min(1, "Choose a rating.").max(5),
  comment: optionalText(2000, "Review"),
});
export const cancelBookingSchema = z.object({
  reason: z.enum(["personal", "dispute", "other"], { error: "Choose a reason." }),
  details: text(1000, "Details"),
});
export const updateSchema = z.object({ body: text(1000, "Description"), mediaRef: objectRef.nullish() });
export const messageSchema = z.object({ body: text(4000, "Message") });

const enquiryBase = { title: text(120, "Title"), message: text(4000, "Message"), attachmentRef: objectRef.nullish() };
export const enquirySchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("general"), type: z.enum(GENERAL_ENQUIRY_TYPES, { error: "Choose an enquiry type." }), ...enquiryBase }),
  z.object({ kind: z.literal("refund"), bookingId: uuid, ...enquiryBase }),
  z.object({ kind: z.literal("dispute"), bookingId: uuid, ...enquiryBase }),
]);

export const rateSchema = z.object({
  label: text(80, "Rate name"),
  amount,
  unit: z.enum(UNITS),
  description: optionalText(500, "Rate description"),
});
export const listingSchema = z.object({
  category: z.enum(CATEGORIES.map((c) => c.name) as [string, ...string[]], { error: "Choose a service type." }),
  title: text(160, "Title"),
  description: text(4000, "Description"),
  location: text(160, "Location"),
  capacity: z.coerce.number().int("Use a whole number.").positive("Capacity must be above zero.").max(50).nullable(),
  currency: z.enum(CURRENCIES),
  petPolicies: z
    .array(z.object({ species: z.enum(SPECIES), weightBand: z.enum(WEIGHT_BANDS).nullable() }))
    .min(1, "Choose at least one accepted pet type."),
  care: z.object({
    supervision: optionalText(120, "Supervision"),
    sleepingArrangement: optionalText(120, "Sleeping arrangement"),
    toiletBreaks: optionalText(80, "Toilet breaks"),
    walks: optionalText(80, "Walks"),
    housingType: optionalText(80, "Housing type"),
    outdoorSpace: optionalText(80, "Outdoor space"),
    emergencyTransport: z.boolean().nullable(),
  }),
  rates: z.array(rateSchema).min(1, "Add at least one service rate.").max(10),
  petPhotos: z.array(objectRef).max(MAX_LISTING_PHOTOS),
  placePhotos: z.array(objectRef).max(MAX_LISTING_PHOTOS),
});
export type ListingInput = z.infer<typeof listingSchema>;
export const listingStatusSchema = z.object({ action: z.enum(["pause", "hide", "relist", "close"]) });
export const instantBookingSchema = z.object({
  enabled: z.boolean(),
  minimumNoticeHours: z.coerce.number().int().min(0).max(720).nullable(),
  amount: amount.nullable(),
  availability: z
    .array(z.object({ startsAt: z.coerce.date(), endsAt: z.coerce.date() }).refine((a) => a.startsAt < a.endsAt, "Each period must end after it starts."))
    .max(30),
});
