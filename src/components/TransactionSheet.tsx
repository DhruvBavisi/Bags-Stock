import { useEffect, useState } from 'react';
import { Sheet } from './Sheet';
import { useLogTransaction, useStockTake } from '../lib/mutations';
import { wouldOverdraw } from '../lib/stock';

export type SheetMode = 'used' | 'received' | 'damaged' | 'stock_take';
const TITLES: Record<SheetMode, string> = {
  used: 'Bags used', received: 'Bags received', damaged: 'Bags damaged', stock_take: 'Stock take',
};
const HINTS: Record<SheetMode, string> = {
  used: 'Bags consumed while packing. Subtracts this many from stock.',
  received: 'New empty bags that arrived. Adds this many to stock.',
  damaged: 'Bags written off as damaged/torn. Subtracts this many from stock.',
  stock_take: 'Enter the total you physically counted — the app adjusts stock to match.',
};

export function TransactionSheet({ productId, currentBags, mode, onClose }: {
  productId: string; currentBags: number; mode: SheetMode | null; onClose: () => void;
}) {
  const [qty, setQty] = useState('');
  const [note, setNote] = useState('');
  const [err, setErr] = useState('');
  const logTx = useLogTransaction();
  const stockTake = useStockTake();
  const busy = logTx.isPending || stockTake.isPending;

  useEffect(() => { if (mode) { setQty(''); setNote(''); setErr(''); } }, [mode]);

  async function submit(skipOverdraw = false) {
    if (!mode) return;
    const n = parseInt(qty, 10);
    if (!Number.isFinite(n) || n < 0 || (mode !== 'stock_take' && n === 0)) { setErr('Enter a valid number of bags'); return; }
    if (!skipOverdraw && (mode === 'used' || mode === 'damaged') && wouldOverdraw(currentBags, n)) {
      if (!window.confirm(`You entered ${n} bags but only ${currentBags} are in stock. Log anyway? (Do a stock take later to correct the count.)`)) return;
    }
    try {
      if (mode === 'stock_take') await stockTake.mutateAsync({ productId, countedBags: n, note: note || undefined });
      else await logTx.mutateAsync({ productId, type: mode, qtyBags: n, note: note || undefined });
      onClose();
    } catch (e) { setErr((e as Error).message); }
  }

  return (
    <Sheet open={!!mode} onClose={onClose}>
      {mode && <h3>{TITLES[mode]}</h3>}
      {mode && <p className="hint">{HINTS[mode]}{mode === 'stock_take' ? ` Current app count: ${currentBags}.` : ''}</p>}
      <input className="input" type="number" inputMode="numeric"
        placeholder={mode === 'stock_take' ? 'Counted total (bags)' : 'Number of bags'}
        value={qty} onChange={e => setQty(e.target.value)} autoFocus />
      <input className="input" placeholder="Note (optional)" value={note} onChange={e => setNote(e.target.value)} />
      {err && <div className="danger">{err}</div>}
      <button className="btn" disabled={busy || !qty} onClick={() => submit()}>{busy ? 'Saving…' : 'Save'}</button>
    </Sheet>
  );
}
