import { useQuery } from '@tanstack/react-query';
import { supabase } from './supabase';
import type { Company, Order, ProductStock, Transaction } from './types';

export type OrderRow = Order & { product_name: string; company_name: string; bag_size_kg: number };

async function fetchProductStock(): Promise<ProductStock[]> {
  const { data, error } = await supabase.from('product_stock').select('*').eq('is_active', true);
  if (error) throw error;
  return data as ProductStock[];
}

export const useProductStock = () =>
  useQuery({ queryKey: ['product_stock'], queryFn: fetchProductStock });

export function useProductStockRow(productId: string | undefined) {
  const q = useProductStock();
  return { row: q.data?.find(r => r.product_id === productId), isLoading: q.isLoading, isError: q.isError };
}

export const useTransactions = (productId: string | undefined) =>
  useQuery({
    queryKey: ['transactions', productId],
    enabled: !!productId,
    queryFn: async (): Promise<Transaction[]> => {
      const { data, error } = await supabase
        .from('transactions').select('*')
        .eq('product_id', productId)
        .order('created_at', { ascending: false })
        .limit(50);
      if (error) throw error;
      return data as Transaction[];
    },
  });

const orderSelect = '*, products(name, bag_size_kg, companies(name))';
type RawOrder = Order & { products: { name: string; bag_size_kg: number; companies: { name: string } } };
const flattenOrder = (o: RawOrder): OrderRow => ({
  ...o, product_name: o.products.name, bag_size_kg: o.products.bag_size_kg,
  company_name: o.products.companies.name,
});

export const usePendingOrders = () =>
  useQuery({
    queryKey: ['orders', 'pending'],
    queryFn: async (): Promise<OrderRow[]> => {
      const { data, error } = await supabase
        .from('orders').select(orderSelect).eq('status', 'pending')
        .order('placed_at', { ascending: false });
      if (error) throw error;
      return (data as unknown as RawOrder[]).map(flattenOrder);
    },
  });

export const useOrderHistory = () =>
  useQuery({
    queryKey: ['orders', 'history'],
    queryFn: async (): Promise<OrderRow[]> => {
      const { data, error } = await supabase
        .from('orders').select(orderSelect).neq('status', 'pending')
        .order('placed_at', { ascending: false }).limit(50);
      if (error) throw error;
      return (data as unknown as RawOrder[]).map(flattenOrder);
    },
  });

export const useCompanies = () =>
  useQuery({
    queryKey: ['companies'],
    queryFn: async (): Promise<Company[]> => {
      const { data, error } = await supabase.from('companies').select('*').eq('is_active', true).order('name');
      if (error) throw error;
      return data as Company[];
    },
  });

export interface ProductType { id: string; name: string; }
export interface BagSize { id: string; size_kg: number; }

export const useProductTypes = () =>
  useQuery({
    queryKey: ['product_types'],
    queryFn: async (): Promise<ProductType[]> => {
      const { data, error } = await supabase.from('product_types').select('id, name').order('name');
      if (error) throw error;
      return data as ProductType[];
    },
  });

export const useBagSizes = () =>
  useQuery({
    queryKey: ['bag_sizes'],
    queryFn: async (): Promise<BagSize[]> => {
      const { data, error } = await supabase.from('bag_sizes').select('id, size_kg').order('size_kg');
      if (error) throw error;
      return data as BagSize[];
    },
  });
