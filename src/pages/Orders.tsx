import { useState } from 'react';
import { useCancelOrder } from '../lib/mutations';
import { useOrderHistory, usePendingOrders, type OrderRow } from '../lib/queries';
import { ReceiveOrderModal } from '../components/ReceiveOrderModal';
import { NewOrderSheet } from '../components/NewOrderSheet';

export function Orders() {
  const pending = usePendingOrders();
  const history = useOrderHistory();
  const cancelOrder = useCancelOrder();
  const [tab, setTab] = useState<'pending' | 'history'>('pending');
  const [receiving, setReceiving] = useState<OrderRow | null>(null);
  const [newOrder, setNewOrder] = useState(false);

  async function onCancel(o: OrderRow) {
    if (!window.confirm(`Cancel the order of ${o.qty_bags} bags for ${o.product_name}?`)) return;
    try { await cancelOrder.mutateAsync({ orderId: o.id }); } catch (e) { window.alert((e as Error).message); }
  }

  const data = tab === 'pending' ? pending.data : history.data;

  return (
    <>
      <header className="header"><h1>Orders</h1><button className="action" onClick={() => setNewOrder(true)}>+ New order</button></header>
      <div className="scroll">
        <div className="flex" style={{ margin: 12, background: 'var(--bg)', borderRadius: 10, padding: 4 }}>
          {(['pending', 'history'] as const).map(t => (
            <button key={t} onClick={() => setTab(t)}
              style={{ flex: 1, padding: 8, borderRadius: 8, fontWeight: 600,
                background: tab === t ? '#fff' : 'transparent', color: tab === t ? 'var(--ink)' : 'var(--sub)' }}>
              {t === 'pending' ? `Pending (${pending.data?.length ?? 0})` : 'History'}
            </button>
          ))}
        </div>
        <div className="list">
          {(data ?? []).map(o => (
            <div key={o.id} className="row">
              <div className="grow">
                <div className="name">{o.product_name}</div>
                <div className="sub">{o.company_name} · {o.qty_bags} bags ({o.qty_bags * o.bag_size_kg} kg)</div>
                <div className="sub">Placed {new Date(o.placed_at).toLocaleDateString('en-IN')}{o.status !== 'pending' ? ` · ${o.status}` : ''}</div>
              </div>
              {o.status === 'pending' && (
                <div className="stack" style={{ alignItems: 'flex-end', gap: 8 }}>
                  <button className="btn green sm" onClick={() => setReceiving(o)}>Received</button>
                  <button className="danger" onClick={() => onCancel(o)}>Cancel</button>
                </div>
              )}
            </div>
          ))}
          {data && data.length === 0 && (
            <div className="center">
              <p>{tab === 'pending' ? 'No pending orders.' : 'No past orders.'}</p>
              {tab === 'pending' && <button className="btn sm" onClick={() => setNewOrder(true)}>+ New order</button>}
            </div>
          )}
        </div>
      </div>
      <ReceiveOrderModal order={receiving} onClose={() => setReceiving(null)} />
      <NewOrderSheet open={newOrder} onClose={() => setNewOrder(false)} />
    </>
  );
}
