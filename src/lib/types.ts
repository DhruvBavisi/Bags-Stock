export type TxType = 'received' | 'used' | 'damaged' | 'adjustment';
export type StockStatus = 'low' | 'warn' | 'ok';
export type OrderStatus = 'pending' | 'received' | 'cancelled';

export interface Company { id: string; name: string; is_active: boolean; }

export interface ProductStock {
  product_id: string;
  product_name: string;
  company_id: string;
  company_name: string;
  bag_size_kg: number;
  name_on_bags: string | null;
  manual_threshold_bags: number | null;
  seed_monthly_avg_bags: number;
  is_active: boolean;
  current_bags: number;
  on_order_bags: number;
  monthly_avg_bags: number;
  low_line_bags: number;
  status: StockStatus;
  suggested_order_bags: number;
}

export interface Transaction {
  id: string; product_id: string; type: TxType; qty_bags: number;
  note: string | null; order_id: string | null; created_by: string | null; created_at: string;
}

export interface Order {
  id: string; product_id: string; qty_bags: number; status: OrderStatus;
  note: string | null; placed_at: string; received_at: string | null; created_by: string | null;
}
