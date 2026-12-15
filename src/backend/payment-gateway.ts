import "server-only";
import { randomUUID } from "node:crypto";

export type GatewayOutcome = "success" | "failure" | "unresolved";

/**
 * Stand-in for the Payment Gateway of SEQ-03. No money moves and no card data is asked for:
 * the person testing the prototype picks the outcome.
 */
export async function processPayment(input: { method: string; outcome: GatewayOutcome }) {
  const namespace = input.method.toLowerCase().replace(/[^a-z]+/g, "-");
  return { outcome: input.outcome, externalRef: `mock/${namespace}:${randomUUID()}` };
}
