import type { ProductStock, StockStatus } from './types';

export const bagsToKg = (bags: number, bagSizeKg: number): number => bags * bagSizeKg;

export const formatKg = (kg: number): string =>
  `${kg.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',')} kg`;

export const COLORS: Record<StockStatus, string> = { low: '#DC2626', warn: '#D97706', ok: '#16A34A' };
const LABELS: Record<StockStatus, string> = { low: 'Low', warn: 'Warning', ok: 'OK' };
const SEVERITY: Record<StockStatus, number> = { low: 0, warn: 1, ok: 2 };

export const statusColor = (s: StockStatus): string => COLORS[s];
export const statusLabel = (s: StockStatus): string => LABELS[s];

export function groupByCompany(rows: ProductStock[]): { company: string; data: ProductStock[] }[] {
  const map = new Map<string, ProductStock[]>();
  for (const r of rows) {
    if (!map.has(r.company_name)) map.set(r.company_name, []);
    map.get(r.company_name)!.push(r);
  }
  return [...map.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([company, data]) => ({
      company,
      data: [...data].sort((a, b) =>
        SEVERITY[a.status] - SEVERITY[b.status] || a.product_name.localeCompare(b.product_name)),
    }));
}

export const wouldOverdraw = (current: number, qty: number): boolean => qty > current;
