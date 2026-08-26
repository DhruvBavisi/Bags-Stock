import { useEffect, useState } from 'react';
import { Sheet } from './Sheet';
import { useUpdateTransaction } from '../lib/mutations';
import type { Transaction, TxType } from '../lib/types';

const TYPES: { v: TxType; label: string }[] = [
  { v: 'received', label: 'Received (+)' },
  { v: 'used', label: 'Used (−)' },
  { v: 'damaged', label: 'Damaged (−)' },
  { v: 'adjustment', label: 'Adjustment (±)' },
];

export function EditTransactionSheet({ tx, onClose }: { tx: Transaction | null; onClose: () => void }) {
  const [type, setType] = useState<TxType>('used');
  const [qty, setQty] = useState('');
  const [note, setNote] = useState('');
  const [err, setErr] = useState('');
  const update = useUpdateTransaction();

  useEffect(() => {
    if (!tx) return;
    setType(tx.type);
    setQty(String(tx.type === 'adjustment' ? tx.qty_bags : Math.abs(tx.qty_bags)));
    setNote(tx.note ?? '');
    setErr('');
  }, [tx]);

  async function save() {
    if (!tx) return;
    const n = parseInt(qty, 10);
    if (!Number.isFinite(n)) return setErr('Enter a number of bags');
    if (type === 'adjustment') { if (n === 0) return setErr('Adjustment cannot be zero'); }
    else if (n <= 0) return setErr('Enter a positive number of bags');
    try { await update.mutateAsync({ id: tx.id, type, qtyBags: n, note: note || undefined }); onClose(); }
    catch (e) { setErr((e as Error).message); }
  }

  return (
    <Sheet open={!!tx} onClose={onClose}>
      <h3>Edit entry</h3>
      <div>
        <div className="field-label">Type</div>
        <select className="select" value={type} onChange={e => setType(e.target.value as TxType)}>
          {TYPES.map(t => <option key={t.v} value={t.v}>{t.label}</option>)}
        </select>
      </div>
      <div>
        <div className="field-label">{type === 'adjustment' ? 'Adjustment (use − for a decrease)' : 'Number of bags'}</div>
        <input className="input" type="number" inputMode="numeric" value={qty} onChange={e => setQty(e.target.value)} />
      </div>
      <div>
        <div className="field-label">Note <span style={{ textTransform: 'none', fontWeight: 400 }}>(optional)</span></div>
        <input className="input" value={note} onChange={e => setNote(e.target.value)} />
      </div>
      {err && <div className="danger">{err}</div>}
      <button className="btn" disabled={update.isPending || !qty} onClick={save}>{update.isPending ? 'Saving…' : 'Save changes'}</button>
    </Sheet>
  );
}
