// Stored vocabularies from section 3.6 of the report ("proposed state vocabulary").

export const REQUEST_STATUS = { Draft: "Draft", Submitted: "Submitted", Hired: "Hired", Cancelled: "Cancelled" } as const;
export type RequestStatus = keyof typeof REQUEST_STATUS;

export const BOOKING_STATUS = {
  PendingPayment: "PendingPayment",
  Confirmed: "Confirmed",
  Completed: "Completed",
  Closed: "Closed",
  Cancelled: "Cancelled",
} as const;
export type BookingStatus = keyof typeof BOOKING_STATUS;

export const PAYMENT_STATUS = { Pending: "Pending", Succeeded: "Succeeded", Failed: "Failed" } as const;
export type PaymentStatus = keyof typeof PAYMENT_STATUS;

export const QUOTATION_STATUS = { Draft: "Draft", Sent: "Sent", Accepted: "Accepted" } as const;
export type QuotationStatus = keyof typeof QUOTATION_STATUS;

export const LISTING_STATUS = { Listed: "Listed", Paused: "Paused", Hidden: "Hidden", Closed: "Closed" } as const;
export type ListingStatus = keyof typeof LISTING_STATUS;

export const SPECIES = ["Dog", "Cat", "Rabbit", "Bird", "Other"] as const;

/** 1-5kg and 5-10kg were observed in the survey; the larger bands are proposed. */
export const WEIGHT_BANDS = ["1-5kg", "5-10kg", "10-20kg", "20-40kg", "40kg+"] as const;

export const CURRENCIES = ["VND", "USD"] as const;

export const UNITS = ["night", "day", "walk", "visit", "session", "trip", "item"] as const;

export const CATEGORIES = [
  { name: "Pet Boarding", unit: "night", blurb: "Overnight stays in a Backer's home" },
  { name: "Pet Daycare", unit: "day", blurb: "Daytime company and care" },
  { name: "Dog Walking", unit: "walk", blurb: "Regular walks near you" },
  { name: "Pet Grooming", unit: "session", blurb: "Baths, brushing and trims" },
  { name: "House Sitting", unit: "night", blurb: "Care for pets in your own home" },
  { name: "Pet Taxi", unit: "trip", blurb: "Safe rides to the vet and back" },
] as const;

export const QUOTE_ITEM_TYPES = ["Service rate", "Additional pet", "Pet pickup", "Pet drop-off", "Grooming", "Medication care", "Other"] as const;

export const LISTING_PHOTO = { BackerOrPet: "photo/backer-or-pet", Place: "photo/service-place" } as const;

/** UC-22 business rule, observed on the Pet Boarding listing form. */
export const MIN_BACKER_PET_PHOTOS = 3;
export const MIN_PLACE_PHOTOS = 1;
export const MAX_LISTING_PHOTOS = 12;

export const ENQUIRY = {
  General: "General enquiry",
  Account: "Account and profile",
  Booking: "Request or booking",
  Listing: "Listing and jobs",
  Refund: "Refund request",
  Dispute: "Service dispute",
} as const;
export const GENERAL_ENQUIRY_TYPES = [ENQUIRY.General, ENQUIRY.Account, ENQUIRY.Booking, ENQUIRY.Listing] as const;

/** UC-19 business rule: reporting period after job completion. */
export const DISPUTE_WINDOW_DAYS = 2;

export const PLATFORM_TIME_ZONE = "Asia/Ho_Chi_Minh";
export const PLATFORM_UTC_OFFSET = "+07:00";
