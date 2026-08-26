import { useEffect, useState } from 'react';
import { Sheet } from './Sheet';
import { useReceiveOrder } from '../lib/mutations';
import type { OrderRow } from '../lib/queries';

export function ReceiveOrderModal({ order, onClose }: { order: OrderRow | null; onClose: () => void }) {
  const [qty, setQty] = useState('');
  const [err, setErr] = useState('');
  const receiveOrder = useReceiveOrder();

  useEffect(() => { if (order) { setQty(String(order.qty_bags)); setErr(''); } }, [order]);

  async function submit() {
    if (!order) return;
    const n = parseInt(qty, 10);
    if (!Number.isFinite(n) || n <= 0) { setErr('Enter a valid number of bags delivered'); return; }
    try { await receiveOrder.mutateAsync({ orderId: order.id, deliveredBags: n }); onClose(); }
    catch (e) { setErr((e as Error).message); }
  }

  return (
    <Sheet open={!!order} onClose={onClose}>
      <h3>Mark received{order ? ` — ${order.product_name}` : ''}</h3>
      {order && <p className="hint">Ordered {order.qty_bags} bags. Enter the number actually delivered (correct it if different).</p>}
      <input className="input" type="number" inputMode="numeric" placeholder="Bags delivered" value={qty} onChange={e => setQty(e.target.value)} autoFocus />
      {err && <div className="danger">{err}</div>}
      <button className="btn green" disabled={receiveOrder.isPending || !qty} onClick={submit}>{receiveOrder.isPending ? 'Saving…' : 'Confirm received'}</button>
    </Sheet>
  );
}
