/**
 * Custom inventory ordering — persisted to localStorage.
 * Stores the user's preferred sequence of companies and products-within-company.
 */

const STORAGE_KEY = 'inventory_order';

export interface CustomOrder {
  /** Company names in preferred display order */
  companies: string[];
  /** Map of company name → product IDs in preferred display order */
  products: Record<string, string[]>;
}

export function loadCustomOrder(): CustomOrder | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && Array.isArray(parsed.companies) && parsed.products) return parsed as CustomOrder;
    return null;
  } catch {
    return null;
  }
}

export function saveCustomOrder(order: CustomOrder): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(order));
  } catch { /* quota exceeded — silently fail */ }
}

export function clearCustomOrder(): void {
  localStorage.removeItem(STORAGE_KEY);
}

/**
 * Applies the saved custom ordering to grouped data.
 * Any companies or products not present in the custom order are appended at the end.
 */
export function applyCustomOrder<T extends { company: string; data: { product_id: string }[] }>(
  groups: T[],
  order: CustomOrder | null,
): T[] {
  if (!order) return groups;

  const map = new Map<string, T>();
  for (const g of groups) map.set(g.company, g);

  // Build ordered company list: saved order first, then any new companies appended
  const ordered: T[] = [];
  const seen = new Set<string>();

  for (const co of order.companies) {
    const g = map.get(co);
    if (g) {
      ordered.push(reorderProducts(g, order.products[co]));
      seen.add(co);
    }
  }
  // Append companies not in saved order
  for (const g of groups) {
    if (!seen.has(g.company)) ordered.push(g);
  }

  return ordered;
}

/** Reorder products within a single company group. */
function reorderProducts<T extends { data: { product_id: string }[] }>(
  group: T,
  productIds: string[] | undefined,
): T {
  if (!productIds || productIds.length === 0) return group;

  const idxMap = new Map<string, number>();
  productIds.forEach((id, i) => idxMap.set(id, i));

  const sorted = [...group.data].sort((a, b) => {
    const ai = idxMap.get(a.product_id) ?? Infinity;
    const bi = idxMap.get(b.product_id) ?? Infinity;
    return ai - bi;
  });

  return { ...group, data: sorted };
}

/**
 * Build a CustomOrder snapshot from the current display groups.
 */
export function buildOrderFromGroups<T extends { company: string; data: { product_id: string }[] }>(
  groups: T[],
): CustomOrder {
  return {
    companies: groups.map(g => g.company),
    products: Object.fromEntries(groups.map(g => [g.company, g.data.map(p => p.product_id)])),
  };
}
