import { useEffect, useMemo, useState } from 'react';
import { Sheet } from './Sheet';
import { usePlaceOrder } from '../lib/mutations';
import { useProductStock } from '../lib/queries';

export function NewOrderSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { data } = useProductStock();
  const [productId, setProductId] = useState('');
  const [qty, setQty] = useState('');
  const [note, setNote] = useState('');
  const [err, setErr] = useState('');
  const placeOrder = usePlaceOrder();

  const products = useMemo(
    () => [...(data ?? [])].sort((a, b) =>
      a.company_name.localeCompare(b.company_name) || a.product_name.localeCompare(b.product_name)),
    [data]);
  const selected = products.find(p => p.product_id === productId);

  useEffect(() => { if (open) { setProductId(''); setQty(''); setNote(''); setErr(''); } }, [open]);

  async function submit() {
    if (!productId) return setErr('Pick a product');
    const n = parseInt(qty, 10);
    if (!Number.isFinite(n) || n <= 0) return setErr('Enter a valid number of bags');
    try { await placeOrder.mutateAsync({ productId, qtyBags: n, note: note || undefined }); onClose(); }
    catch (e) { setErr((e as Error).message); }
  }

  return (
    <Sheet open={open} onClose={onClose}>
      <h3>New order</h3>
      <div>
        <div className="field-label">Product</div>
        <select className="select" value={productId} onChange={e => setProductId(e.target.value)}>
          <option value="" disabled>Select a product…</option>
          {products.map(p => (
            <option key={p.product_id} value={p.product_id}>
              {p.company_name} · {p.product_name} ({p.bag_size_kg} kg)
            </option>
          ))}
        </select>
      </div>
      {selected && selected.suggested_order_bags > 0 && (
        <button className="link" style={{ alignSelf: 'flex-start' }} onClick={() => setQty(String(selected.suggested_order_bags))}>
          Use suggested: {selected.suggested_order_bags} bags
        </button>
      )}
      <div>
        <div className="field-label">Number of bags</div>
        <input className="input" type="number" inputMode="numeric" placeholder="e.g. 200" value={qty} onChange={e => setQty(e.target.value)} />
      </div>
      <div>
        <div className="field-label">Note <span style={{ textTransform: 'none', fontWeight: 400 }}>(optional, e.g. supplier)</span></div>
        <input className="input" value={note} onChange={e => setNote(e.target.value)} />
      </div>
      {err && <div className="danger">{err}</div>}
      <button className="btn" disabled={placeOrder.isPending} onClick={submit}>{placeOrder.isPending ? 'Placing…' : 'Place order'}</button>
    </Sheet>
  );
}
