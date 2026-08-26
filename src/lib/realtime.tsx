import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { supabase } from './supabase';

export function RealtimeInvalidator() {
  const qc = useQueryClient();
  useEffect(() => {
    const ch = supabase
      .channel('db-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'transactions' },
        () => { qc.invalidateQueries({ queryKey: ['product_stock'] }); qc.invalidateQueries({ queryKey: ['transactions'] }); })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'orders' },
        () => { qc.invalidateQueries({ queryKey: ['product_stock'] }); qc.invalidateQueries({ queryKey: ['orders'] }); })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'products' },
        () => { qc.invalidateQueries({ queryKey: ['product_stock'] }); qc.invalidateQueries({ queryKey: ['companies'] }); })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'companies' },
        () => { qc.invalidateQueries({ queryKey: ['product_stock'] }); qc.invalidateQueries({ queryKey: ['companies'] }); })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'product_types' },
        () => qc.invalidateQueries({ queryKey: ['product_types'] }))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'bag_sizes' },
        () => qc.invalidateQueries({ queryKey: ['bag_sizes'] }))
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [qc]);
  return null;
}
