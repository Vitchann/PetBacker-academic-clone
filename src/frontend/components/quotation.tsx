"use client";

import { Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { QUOTE_ITEM_TYPES, UNITS } from "@/shared/constants";
import { formatMoney, fromCents, lineCents, quotationTotal } from "@/shared/money";
import type { Fields } from "@/frontend/lib/api";
import { Button, FieldError, Input, Select } from "./ui";

export type Item = { itemType: string; unit: string | null; quantity: string; unitAmount: string };

const num = (v: string) => (Number.isFinite(Number(v)) ? v || "0" : "0");
const asRows = (items: Item[]) => items.map((i) => ({ quantity: num(i.quantity), unit_amount: num(i.unitAmount) }));

export function QuotationTable({ items, currency }: { items: Item[]; currency: string }) {
  return (
    <div>
      <ul className="divide-y divide-line">
        {items.map((i, n) => (
          <li key={n} className="flex items-start justify-between gap-4 py-2.5">
            <div className="min-w-0">
              <p className="break-words">{i.itemType}</p>
              <p className="text-sm text-muted">
                {Number(i.quantity)} {i.unit ?? ""} × {formatMoney(i.unitAmount, currency)}
              </p>
            </div>
            <p className="whitespace-nowrap">{formatMoney(fromCents(lineCents(i.quantity, i.unitAmount, currency)), currency)}</p>
          </li>
        ))}
      </ul>
      <p className="flex justify-between border-t-2 border-line pt-3 text-lg font-bold">
        <span>Total</span>
        <span data-testid="quotation-total">{formatMoney(quotationTotal(asRows(items), currency), currency)}</span>
      </p>
    </div>
  );
}

/** Your Quote (UC-30 A1 and A2): add, edit and remove items, with a live total. */
export function QuoteEditor({ initial, currency, submitLabel, pending, fields, onSubmit, suggestions }: { initial: Item[]; currency: string; submitLabel: string; pending: boolean; fields: Fields; onSubmit: (items: Item[]) => void; suggestions: string[] }) {
  const [items, setItems] = useState<(Item & { key: number })[]>(() => initial.map((i, key) => ({ ...i, key })));
  const [nextKey, setNextKey] = useState(initial.length);
  const change = (key: number, patch: Partial<Item>) => setItems(items.map((i) => (i.key === key ? { ...i, ...patch } : i)));

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit(items.map(({ itemType, unit, quantity, unitAmount }) => ({ itemType, unit, quantity, unitAmount })));
      }}
    >
      <datalist id="quote-item-types">
        {[...new Set([...suggestions, ...QUOTE_ITEM_TYPES])].map((t) => (
          <option key={t} value={t} />
        ))}
      </datalist>
      <ul className="space-y-3">
        {items.map((i, n) => {
          const err = (f: string) => fields[`items.${n}.${f}`];
          const id = (f: string) => `item-${i.key}-${f}`;
          return (
            <li key={i.key} className="rounded-xl border border-line bg-canvas p-3">
              <div className="flex items-end gap-2">
                <div className="min-w-0 flex-1">
                  <label htmlFor={id("type")} className="mb-1 block text-sm font-semibold">
                    Item
                  </label>
                  <Input id={id("type")} list="quote-item-types" maxLength={80} value={i.itemType} onChange={(e) => change(i.key, { itemType: e.target.value })} error={err("itemType")} />
                </div>
                <button type="button" onClick={() => setItems(items.filter((x) => x.key !== i.key))} aria-label={`Remove item ${n + 1}`} className="grid size-11 shrink-0 place-items-center rounded-lg text-muted hover:bg-danger-soft hover:text-danger">
                  <Trash2 className="size-5" aria-hidden />
                </button>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-[1fr_0.8fr_0.8fr]">
                <div className="col-span-2 sm:col-span-1">
                  <label htmlFor={id("price")} className="mb-1 block text-sm font-semibold">
                    Price ({currency})
                  </label>
                  <Input id={id("price")} inputMode="decimal" value={i.unitAmount} onChange={(e) => change(i.key, { unitAmount: e.target.value })} error={err("unitAmount")} />
                </div>
                <div>
                  <label htmlFor={id("qty")} className="mb-1 block text-sm font-semibold">
                    Quantity
                  </label>
                  <Input id={id("qty")} inputMode="decimal" value={i.quantity} onChange={(e) => change(i.key, { quantity: e.target.value })} error={err("quantity")} />
                </div>
                <div>
                  <label htmlFor={id("unit")} className="mb-1 block text-sm font-semibold">
                    Unit
                  </label>
                  <Select id={id("unit")} value={i.unit ?? "item"} onChange={(e) => change(i.key, { unit: e.target.value })}>
                    {UNITS.map((u) => (
                      <option key={u}>{u}</option>
                    ))}
                  </Select>
                </div>
              </div>
              <FieldError name={id("type")} error={err("itemType") ?? err("unitAmount") ?? err("quantity")} />
            </li>
          );
        })}
      </ul>
      <FieldError name="items" error={fields.items} />
      <Button
        variant="quiet"
        className="mt-2"
        onClick={() => {
          setItems([...items, { key: nextKey, itemType: "", unit: "item", quantity: "1", unitAmount: "" }]);
          setNextKey(nextKey + 1);
        }}
      >
        <Plus className="size-5" aria-hidden />
        Add item
      </Button>
      <p className="mt-3 flex justify-between border-t border-line pt-4 text-lg font-bold">
        <span>Total</span>
        <span data-testid="quote-total">{formatMoney(quotationTotal(asRows(items), currency), currency)}</span>
      </p>
      <Button type="submit" variant="success" size="lg" pending={pending} className="mt-4 w-full">
        {submitLabel}
      </Button>
    </form>
  );
}
