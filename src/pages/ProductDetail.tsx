import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useProductStockRow, useTransactions } from '../lib/queries';
import { useSetThreshold, useDeleteTransaction } from '../lib/mutations';
import { EditTransactionSheet } from '../components/EditTransactionSheet';
import { bagsToKg, formatKg, statusLabel } from '../lib/stock';
import { StatusDot } from '../components/StatusDot';
import { StockMeter } from '../components/StockMeter';
import { TransactionSheet, type SheetMode } from '../components/TransactionSheet';
import type { Transaction } from '../lib/types';

const TX_LABEL: Record<Transaction['type'], string> = {
  received: 'Received', used: 'Used', damaged: 'Damaged', adjustment: 'Adjustment',
};
const ACTIONS: { m: SheetMode; label: string }[] = [
  { m: 'used', label: 'Use' }, { m: 'received', label: 'Receive' },
  { m: 'damaged', label: 'Damaged' },
];

export function ProductDetail() {
  const { id } = useParams();
  const nav = useNavigate();
  const { row, isLoading } = useProductStockRow(id);
  const txQuery = useTransactions(id);
  const del = useDeleteTransaction();
  const [sheet, setSheet] = useState<SheetMode | null>(null);
  const [editing, setEditing] = useState(false);
  const [editTx, setEditTx] = useState<Transaction | null>(null);

  async function onDelete(t: Transaction) {
    if (!window.confirm(`Delete this ${TX_LABEL[t.type]} of ${Math.abs(t.qty_bags)} bags? Stock will be recalculated.`)) return;
    try { await del.mutateAsync({ id: t.id }); } catch (e) { window.alert((e as Error).message); }
  }

  if (isLoading) return <><header className="header"><button className="back" onClick={() => nav(-1)}>‹ Back</button></header><div className="center"><div className="spinner" /></div></>;
  if (!row) return <><header className="header"><button className="back" onClick={() => nav(-1)}>‹ Back</button></header><div className="center">Product not found.</div></>;

  return (
    <>
      <header className="header">
        <button className="back" onClick={() => nav(-1)}>‹ Back</button>
        <h1 className="nowrap" style={{ flex: 1, textAlign: 'center', paddingRight: 44 }}>{row.product_name}</h1>
      </header>
      <div className="scroll">
        <div className="pad stack" style={{ background: '#fff' }}>
          <div className="sub">{row.company_name}{row.name_on_bags ? ` · ${row.name_on_bags}` : ''}</div>
          <div className="flex" style={{ gap: 10 }}>
            <span className="big">{row.current_bags}</span>
            <span className="grow" style={{ fontSize: 14, color: '#374151' }}>bags · {formatKg(bagsToKg(row.current_bags, row.bag_size_kg))}</span>
            <StatusDot status={row.status} size={14} />
            <span style={{ fontWeight: 600, fontSize: 14 }}>{statusLabel(row.status)}</span>
          </div>
          <div className="sub">
            Bag size {row.bag_size_kg} kg · Monthly avg {row.monthly_avg_bags} bags
            {row.on_order_bags > 0 ? ` · ${row.on_order_bags} on order` : ''}
            {row.suggested_order_bags > 0 ? ` · suggest ordering ${row.suggested_order_bags}` : ''}
          </div>
          <StockMeter current={row.current_bags} lowLine={row.low_line_bags} avg={row.monthly_avg_bags} status={row.status} showCaps />
          <div style={{ height: 4 }} />
          {editing
            ? <ThresholdEdit productId={row.product_id} manual={row.manual_threshold_bags} avg={row.monthly_avg_bags} onDone={() => setEditing(false)} />
            : (
              <div className="flex" style={{ flexWrap: 'wrap' }}>
                <span style={{ fontSize: 14, color: '#374151' }}>
                  Low-stock line: <b>{row.manual_threshold_bags ?? row.monthly_avg_bags} bags</b>
                  {row.manual_threshold_bags != null ? ' (manual)' : ' (auto)'}
                </span>
                <button className="link" onClick={() => setEditing(true)}>Edit</button>
              </div>
            )}
          <div className="actions">
            {ACTIONS.map(a => <button key={a.m} className="a" onClick={() => setSheet(a.m)}>{a.label}</button>)}
          </div>
        </div>
        <div className="section-title">History</div>
        <div className="list">
          {(txQuery.data ?? []).map(t => (
            <div key={t.id} className="row">
              <span style={{ width: 84, fontSize: 13, fontWeight: 600, color: '#374151' }}>{TX_LABEL[t.type]}</span>
              <div className="grow">
                <div style={{ fontWeight: 600 }}>{t.qty_bags > 0 ? '+' : ''}{t.qty_bags} bags</div>
                {t.note && <div className="sub">{t.note}</div>}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 4 }}>
                <span style={{ fontSize: 12, color: 'var(--faint)' }}>{new Date(t.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</span>
                <div className="flex" style={{ gap: 10 }}>
                  <button className="link" style={{ fontSize: 12 }} onClick={() => setEditTx(t)}>Edit</button>
                  <button className="danger" style={{ fontSize: 12 }} onClick={() => onDelete(t)}>Delete</button>
                </div>
              </div>
            </div>
          ))}
          {txQuery.data && txQuery.data.length === 0 && <div className="center">No transactions yet.</div>}
        </div>
      </div>
      <TransactionSheet productId={row.product_id} currentBags={row.current_bags} mode={sheet} onClose={() => setSheet(null)} />
      <EditTransactionSheet tx={editTx} onClose={() => setEditTx(null)} />
    </>
  );
}

function ThresholdEdit({ productId, manual, avg, onDone }: { productId: string; manual: number | null; avg: number; onDone: () => void }) {
  const [val, setVal] = useState(manual?.toString() ?? '');
  const setThreshold = useSetThreshold();
  async function save(threshold: number | null) {
    try { await setThreshold.mutateAsync({ productId, thresholdBags: threshold }); onDone(); }
    catch (e) { window.alert((e as Error).message); }
  }
  return (
    <div className="flex" style={{ flexWrap: 'wrap' }}>
      <input className="input" style={{ width: 120 }} type="number" inputMode="numeric" placeholder={`auto (${avg})`} value={val} onChange={e => setVal(e.target.value)} />
      <button className="link" onClick={() => { const n = parseInt(val, 10); save(Number.isFinite(n) && n >= 0 ? n : null); }}>Save</button>
      <button className="link" onClick={() => save(null)}>Use auto</button>
      <button className="danger" onClick={onDone}>Cancel</button>
    </div>
  );
}
