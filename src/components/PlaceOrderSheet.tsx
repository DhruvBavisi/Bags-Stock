import { useEffect, useState } from 'react';
import { Sheet } from './Sheet';
import { usePlaceOrder } from '../lib/mutations';

export function PlaceOrderSheet({ open, productId, productName, suggested, onClose }: {
  open: boolean; productId: string; productName: string; suggested: number; onClose: () => void;
}) {
  const [qty, setQty] = useState('');
  const [note, setNote] = useState('');
  const [err, setErr] = useState('');
  const placeOrder = usePlaceOrder();

  useEffect(() => { if (open) { setQty(suggested > 0 ? String(suggested) : ''); setNote(''); setErr(''); } }, [open, suggested]);

  async function submit() {
    const n = parseInt(qty, 10);
    if (!Number.isFinite(n) || n <= 0) { setErr('Enter a valid number of bags'); return; }
    try { await placeOrder.mutateAsync({ productId, qtyBags: n, note: note || undefined }); onClose(); }
    catch (e) { setErr((e as Error).message); }
  }

  return (
    <Sheet open={open} onClose={onClose}>
      <h3>Order bags — {productName}</h3>
      {suggested > 0 && <p className="hint">Suggested: {suggested} bags (to reach 2× monthly average)</p>}
      <input className="input" type="number" inputMode="numeric" placeholder="Number of bags" value={qty} onChange={e => setQty(e.target.value)} autoFocus />
      <input className="input" placeholder="Note (optional, e.g. supplier)" value={note} onChange={e => setNote(e.target.value)} />
      {err && <div className="danger">{err}</div>}
      <button className="btn" disabled={placeOrder.isPending || !qty} onClick={submit}>{placeOrder.isPending ? 'Placing…' : 'Place order'}</button>
    </Sheet>
  );
}
