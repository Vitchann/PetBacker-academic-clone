// Money is summed in integer minor units (hundredths) so totals never drift.

export type Amount = string | number | { toString(): string };

export const toCents = (v: Amount): number => Math.round(Number(v.toString()) * 100);
export const fromCents = (c: number): string => (c / 100).toFixed(2);

/** Section 3.6: each line amount is rounded first. VND has no minor unit, so it rounds to whole đồng. */
export function lineCents(quantity: Amount, unitAmount: Amount, currency: string): number {
  const cents = Math.round((toCents(unitAmount) * toCents(quantity)) / 100);
  return currency === "VND" ? Math.round(cents / 100) * 100 : cents;
}

/** Quotation.calculateTotal() */
export function quotationTotal(items: { quantity: Amount; unit_amount: Amount }[], currency: string): string {
  return fromCents(items.reduce((sum, i) => sum + lineCents(i.quantity, i.unit_amount, currency), 0));
}

export function formatMoney(amount: Amount, currency: string): string {
  const n = Number(amount.toString());
  if (currency === "VND") return `${new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(n)} VND`;
  return `${currency} ${new Intl.NumberFormat("en-US", { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }).format(n)}`;
}
