import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useProductStock } from '../lib/queries';
import { StatusDot } from '../components/StatusDot';
import { StockMeter } from '../components/StockMeter';
import { PlaceOrderSheet } from '../components/PlaceOrderSheet';
import type { ProductStock } from '../lib/types';

export function Dashboard() {
  const { data, isLoading, isError, refetch } = useProductStock();
  const [orderFor, setOrderFor] = useState<ProductStock | null>(null);
  const nav = useNavigate();

  const { lows, warns, okCount } = useMemo(() => {
    const rows = data ?? [];
    return {
      lows: rows.filter(r => r.status === 'low'),
      warns: rows.filter(r => r.status === 'warn'),
      okCount: rows.filter(r => r.status === 'ok').length,
    };
  }, [data]);

  return (
    <>
      <header className="header"><h1>Dashboard</h1></header>
      <div className="scroll">
        {isLoading && <div className="center"><div className="spinner" /></div>}
        {isError && <div className="center"><p>Couldn't load. Check your connection.</p><button className="link" onClick={() => refetch()}>Tap to retry</button></div>}
        {data && (
          lows.length === 0 && warns.length === 0 ? (
            <div className="pad"><div className="good">✓ All {okCount} products have enough bags</div></div>
          ) : (
            <div className="pad">
              {lows.length > 0 && <div className="section-title" style={{ padding: '4px 0 10px' }}>Needs reorder · {lows.length}</div>}
              <div className="card-grid">
                {lows.map(r => <Card key={r.product_id} r={r} onOpen={() => nav(`/product/${r.product_id}`)} onOrder={() => setOrderFor(r)} />)}
              </div>
              {warns.length > 0 && <div className="section-title" style={{ padding: '18px 0 10px' }}>Getting low · {warns.length}</div>}
              <div className="card-grid">
                {warns.map(r => <Card key={r.product_id} r={r} onOpen={() => nav(`/product/${r.product_id}`)} onOrder={() => setOrderFor(r)} />)}
              </div>
              <div style={{ textAlign: 'center', color: 'var(--faint)', fontSize: 13, marginTop: 18 }}>{okCount} other products are OK</div>
            </div>
          )
        )}
      </div>
      {orderFor && (
        <PlaceOrderSheet open productId={orderFor.product_id} productName={orderFor.product_name}
          suggested={orderFor.suggested_order_bags} onClose={() => setOrderFor(null)} />
      )}
    </>
  );
}

function Card({ r, onOpen, onOrder }: { r: ProductStock; onOpen: () => void; onOrder: () => void }) {
  return (
    <div className="card stack" style={{ gap: 10 }}>
      <div className="flex" onClick={onOpen} style={{ cursor: 'pointer' }}>
        <StatusDot status={r.status} />
        <span className="name grow nowrap">{r.product_name}</span>
        {r.on_order_bags > 0 && <span className="chip blue">{r.on_order_bags} on order</span>}
      </div>
      <div className="sub" style={{ marginTop: -4 }}>{r.company_name}</div>
      <div className="flex" style={{ justifyContent: 'space-between' }}>
        <span><b className="num" style={{ fontSize: 20 }}>{r.current_bags}</b> <span className="sub" style={{ display: 'inline' }}>bags left</span></span>
        <span className="sub">line {r.low_line_bags}</span>
      </div>
      <StockMeter current={r.current_bags} lowLine={r.low_line_bags} avg={r.monthly_avg_bags} status={r.status} />
      {r.suggested_order_bags > 0 && (
        <button className="btn" style={{ marginTop: 2 }} onClick={onOrder}>Order {r.suggested_order_bags} bags</button>
      )}
    </div>
  );
}
