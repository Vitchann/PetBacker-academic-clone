import { startOfPlatformDay } from "./dates";

type Draft = { location: string | null; startsAt: Date | null; endsAt: Date | null; petIds: string[]; pickupRequired: boolean | null };
export type WizardStep = "dates" | "pets" | "notes" | "pickup" | "summary";

/** Recover at the first actionable request field after a server validation error. */
export function requestFieldStep(fields: Record<string, string>): WizardStep | null {
  if (fields.startsAt || fields.endsAt || fields.location) return "dates";
  if (fields.petIds) return "pets";
  if (fields.notes) return "notes";
  if (fields.pickupRequired) return "pickup";
  return null;
}

/** R-01 date checks. Same-day starts are accepted so a request can begin later today. */
export function dateProblems(startsAt: Date | null, endsAt: Date | null, now = new Date()): Record<string, string> {
  const fields: Record<string, string> = {};
  if (!startsAt) fields.startsAt = "Choose a start date.";
  if (!endsAt) fields.endsAt = "Choose an end date.";
  if (startsAt && startsAt < startOfPlatformDay(now)) fields.startsAt = "The start date cannot be in the past.";
  if (startsAt && endsAt && startsAt >= endsAt) fields.endsAt = "The end must be after the start.";
  else if (endsAt && endsAt <= now) fields.endsAt = "The end date cannot be in the past.";
  return fields;
}

/** Drafts may be incomplete; validate supplied dates against the stored counterpart. */
export function draftDateProblems(startsAt: Date | null, endsAt: Date | null, now = new Date()): Record<string, string> {
  const fields = dateProblems(startsAt, endsAt, now);
  if (!startsAt) delete fields.startsAt;
  if (!endsAt) delete fields.endsAt;
  return fields;
}

/** Everything the Request Summary needs before it can be shown or submitted (R-01, BR-02). Notes stay optional. */
export function requestProblems(d: Draft, now = new Date()): { step: WizardStep; fields: Record<string, string> } | null {
  const fields = dateProblems(d.startsAt, d.endsAt, now);
  if (!d.location?.trim()) fields.location = "Enter where you need the service.";
  if (Object.keys(fields).length) return { step: "dates", fields };
  if (!d.petIds.length) return { step: "pets", fields: { petIds: "Select at least one pet." } };
  if (d.pickupRequired === null) return { step: "pickup", fields: { pickupRequired: "Choose whether you need pet pickup." } };
  return null;
}
