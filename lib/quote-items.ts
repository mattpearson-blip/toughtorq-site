import { normalizeBatteryProductName } from "./battery-product-names";

export type QuoteItem = {
  id: string;
  kind: string;
  name: string;
  category?: string;
  model?: string;
  details?: string;
  quantity: number;
};

export function createQuoteItemId({
  kind,
  name,
  category,
  model,
  details,
}: Omit<QuoteItem, "id" | "quantity">): string {
  return [kind, name, category || "", model || "", details || ""]
    .map((value) => value.trim().toLowerCase())
    .join("::");
}

function productText(value: unknown): string | undefined {
  return value ? normalizeBatteryProductName(String(value)) : undefined;
}

export function normalizeStoredQuoteItem(value: unknown): QuoteItem | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;

  const item = value as Record<string, unknown>;
  const name = productText(item.name || item.product || item.model);
  if (!name) return null;
  const category = productText(item.category);
  const model = productText(item.model);

  const fields = {
    kind: productText(item.kind) || "Product",
    name,
    category: category === name ? undefined : category,
    model: model === name ? undefined : model,
    details: productText(item.details),
  };

  return {
    id: createQuoteItemId(fields),
    ...fields,
    quantity: Math.max(1, Number(item.quantity) || 1),
  };
}

export function normalizeStoredQuoteItems(value: unknown): QuoteItem[] {
  if (!Array.isArray(value)) return [];

  const items = new Map<string, QuoteItem>();
  for (const stored of value) {
    const item = normalizeStoredQuoteItem(stored);
    if (!item) continue;
    const existing = items.get(item.id);
    if (existing) existing.quantity += item.quantity;
    else items.set(item.id, item);
  }
  return [...items.values()];
}
