import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from './supabase';

function useInvalidating<TArgs>(fn: (args: TArgs) => Promise<void>, keys: string[][]) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => keys.forEach(k => qc.invalidateQueries({ queryKey: k })),
  });
}

async function rpc(name: string, params: Record<string, unknown>) {
  const { error } = await supabase.rpc(name, params);
  if (error) throw error;
}

export const useLogTransaction = () =>
  useInvalidating(
    (a: { productId: string; type: 'received' | 'used' | 'damaged'; qtyBags: number; note?: string }) =>
      rpc('log_transaction', { p_product_id: a.productId, p_type: a.type, p_qty_bags: a.qtyBags, p_note: a.note ?? null }),
    [['product_stock'], ['transactions']]);

export const useStockTake = () =>
  useInvalidating(
    (a: { productId: string; countedBags: number; note?: string }) =>
      rpc('stock_take', { p_product_id: a.productId, p_counted_bags: a.countedBags, p_note: a.note ?? null }),
    [['product_stock'], ['transactions']]);

export const usePlaceOrder = () =>
  useInvalidating(
    (a: { productId: string; qtyBags: number; note?: string }) =>
      rpc('place_order', { p_product_id: a.productId, p_qty_bags: a.qtyBags, p_note: a.note ?? null }),
    [['product_stock'], ['orders']]);

export const useReceiveOrder = () =>
  useInvalidating(
    (a: { orderId: string; deliveredBags: number }) =>
      rpc('receive_order', { p_order_id: a.orderId, p_delivered_bags: a.deliveredBags }),
    [['product_stock'], ['orders'], ['transactions']]);

export const useCancelOrder = () =>
  useInvalidating(
    (a: { orderId: string }) => rpc('cancel_order', { p_order_id: a.orderId }),
    [['product_stock'], ['orders']]);

export const useUpdateTransaction = () =>
  useInvalidating(
    (a: { id: string; type: 'received' | 'used' | 'damaged' | 'adjustment'; qtyBags: number; note?: string }) =>
      rpc('update_transaction', { p_id: a.id, p_type: a.type, p_qty_bags: a.qtyBags, p_note: a.note ?? null }),
    [['product_stock'], ['transactions'], ['orders']]);

export const useDeleteTransaction = () =>
  useInvalidating(
    (a: { id: string }) => rpc('delete_transaction', { p_id: a.id }),
    [['product_stock'], ['transactions'], ['orders']]);

export const useSetThreshold = () =>
  useInvalidating(
    async (a: { productId: string; thresholdBags: number | null }) => {
      const { error } = await supabase.from('products')
        .update({ manual_threshold_bags: a.thresholdBags }).eq('id', a.productId);
      if (error) throw error;
    },
    [['product_stock']]);
