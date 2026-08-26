import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useProductStock } from '../lib/queries';
import { useLogTransaction } from '../lib/mutations';
import { bagsToKg, formatKg, groupByCompany } from '../lib/stock';
import { StatusDot } from '../components/StatusDot';
import { StockMeter } from '../components/StockMeter';
import {
  applyCustomOrder,
  buildOrderFromGroups,
  clearCustomOrder,
  loadCustomOrder,
  saveCustomOrder,
  type CustomOrder,
} from '../lib/order';
import type { ProductStock } from '../lib/types';

type InventoryMode = 'view' | 'edit' | 'use';
type CompanyGroup = { company: string; data: ProductStock[] };
type UseUnit = 'bags' | 'kg';

export function Inventory() {
  const { data, isLoading, isError, refetch } = useProductStock();
  const [search, setSearch] = useState('');
  const [mode, setMode] = useState<InventoryMode>('view');
  const [useUnit, setUseUnit] = useState<UseUnit>('bags');
  const [useDrafts, setUseDrafts] = useState<Record<string, string>>({});
  const [isConfirmingUse, setIsConfirmingUse] = useState(false);
  const [customOrder, setCustomOrder] = useState<CustomOrder | null>(loadCustomOrder);
  const nav = useNavigate();
  const logTx = useLogTransaction();

  /* Build groups: default sort → apply custom order if present */
  const groups = useMemo(() => {
    const q = search.trim().toLowerCase();
    const rows = (data ?? []).filter(
      (r) => !q || r.product_name.toLowerCase().includes(q) || r.company_name.toLowerCase().includes(q),
    );
    const sorted = groupByCompany(rows);
    return applyCustomOrder(sorted, customOrder);
  }, [data, search, customOrder]);

  /* ── Flatten product IDs for Use-mode navigation ── */
  const flatProductIds = useMemo(() => groups.flatMap((g) => g.data.map((r) => r.product_id)), [groups]);

  /* ── Mode toggle helpers ── */
  const enterEdit = () => setMode((prev) => (prev === 'edit' ? 'view' : 'edit'));
  const enterUse = () => setMode((prev) => (prev === 'use' ? 'view' : 'use'));

  const updateUseDraft = (productId: string, value: string) => {
    setUseDrafts((drafts) => ({ ...drafts, [productId]: value }));
  };

  const confirmUse = async () => {
    const entries = (data ?? []).flatMap((row) => {
      const entered = Number(useDrafts[row.product_id]);
      if (!Number.isFinite(entered) || entered <= 0) return [];
      return [{ row, entered, qtyBags: useUnit === 'kg' ? entered / row.bag_size_kg : entered }];
    });
    if (entries.length === 0) {
      setUseDrafts({});
      setMode('view');
      return;
    }
    setIsConfirmingUse(true);
    try {
      await Promise.all(entries.map(({ row, qtyBags }) => logTx.mutateAsync({ productId: row.product_id, type: 'used', qtyBags })));
      setUseDrafts({});
      setMode('view');
    } finally {
      setIsConfirmingUse(false);
    }
  };

  /* ── Persist reorder ── */
  const persistOrder = useCallback(
    (newGroups: CompanyGroup[]) => {
      const order = buildOrderFromGroups(newGroups);
      setCustomOrder(order);
      saveCustomOrder(order);
    },
    [],
  );

  const resetOrder = () => {
    clearCustomOrder();
    setCustomOrder(null);
  };

  return (
    <>
      <header className="header">
        <h1>Inventory</h1>
        <div className="inv-header-actions">
          <button className={`mode-btn${mode === 'edit' ? ' active' : ''}`} onClick={enterEdit} title="Reorder companies & products">
            <span className="mode-ic">⇅</span>
            <span>Edit</span>
          </button>
          <button className={`mode-btn${mode === 'use' ? ' active' : ''}`} onClick={enterUse} title="Quick-use stock">
            <span className="mode-ic">⊞</span>
            <span>Use</span>
          </button>
        </div>
      </header>
      <div className="scroll">
        <div className="inventory-controls display-flex justify-between">
          <div className="search">
            <input className="input" placeholder="Search product or company…" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <div className={`use-unit-bar${mode === 'use' ? ' open' : ''}`} aria-label="Use stock by" aria-hidden={mode !== 'use'}>
            <span className="use-unit-label">Use by</span>
            <div className="use-unit-toggle">
              <button tabIndex={mode === 'use' ? 0 : -1} className={useUnit === 'bags' ? 'active' : ''} onClick={() => setUseUnit('bags')}>Bags</button>
              <button tabIndex={mode === 'use' ? 0 : -1} className={useUnit === 'kg' ? 'active' : ''} onClick={() => setUseUnit('kg')}>Kg</button>
            </div>
          </div>
        </div>

        {mode === 'edit' && customOrder && (
          <div style={{ padding: '0 16px 4px', display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ fontSize: 12, color: '#667085' }}>Custom order applied</span>
            <button className="reset-order" onClick={resetOrder}>Reset to default</button>
          </div>
        )}

        {isLoading && <div className="center"><div className="spinner" /></div>}
        {isError && <div className="center"><p>Couldn't load inventory. Check your connection.</p><button className="link" onClick={() => refetch()}>Tap to retry</button></div>}

        {data && mode === 'edit' && (
          <EditableInventory groups={groups} onReorder={persistOrder} />
        )}

        {data && mode !== 'edit' && groups.map((g) => (
          <div key={g.company}>
            <div className="section-title">{g.company}</div>
            <div className="list">
              {g.data.map((r) => (
                <InventoryRow
                  key={r.product_id}
                  row={r}
                  mode={mode}
                  flatProductIds={flatProductIds}
                  useUnit={useUnit}
                  value={useDrafts[r.product_id] ?? ''}
                  onValueChange={(value) => updateUseDraft(r.product_id, value)}
                  onNavigate={() => nav(`/product/${r.product_id}`)}
                />
              ))}
            </div>
          </div>
        ))}

        {data && groups.length === 0 && <div className="center">No products match "{search}".</div>}
      </div>

      {mode === 'use' && <button className="use-done-btn" onClick={confirmUse} disabled={isConfirmingUse}>
        {isConfirmingUse ? 'Confirming…' : 'Confirm use'}
      </button>}
    </>
  );
}

/* ═══════════════════════════════════════════════════════
   InventoryRow — single product row (view + use modes)
   ═══════════════════════════════════════════════════════ */
function InventoryRow({
  row: r,
  mode,
  flatProductIds,
  useUnit,
  value,
  onValueChange,
  onNavigate,
}: {
  row: ProductStock;
  mode: InventoryMode;
  flatProductIds: string[];
  useUnit: UseUnit;
  value: string;
  onValueChange: (value: string) => void;
  onNavigate: () => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const entered = Number(value);
  const usedBags = Number.isFinite(entered) && entered > 0 ? (useUnit === 'kg' ? entered / r.bag_size_kg : entered) : 0;
  const remainingBags = Math.max(0, r.current_bags - usedBags);
  const remainingKg = bagsToKg(remainingBags, r.bag_size_kg);

  const handleClick = () => {
    if (mode !== 'view') return;
    onNavigate();
  };

  /* Submit usage via Enter key */
  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      focusNext();
    }
  };

  const focusNext = () => {
    const idx = flatProductIds.indexOf(r.product_id);
    if (idx < 0 || idx >= flatProductIds.length - 1) return;
    const nextId = flatProductIds[idx + 1];
    const nextInput = document.querySelector<HTMLInputElement>(`[data-use-id="${nextId}"]`);
    nextInput?.focus();
  };

  return (
    <button className="row" onClick={handleClick} style={{ cursor: mode === 'view' ? undefined : 'default' }}>
      <StatusDot status={r.status} />
      <div className="grow">
        <div className="name nowrap">{r.product_name}</div>
        <div className="sub">{r.bag_size_kg} kg bags{r.on_order_bags > 0 ? ` · ${r.on_order_bags} on order` : ''}</div>
      </div>
      <div className="meter-cell display-flex flex-column justify-between">
        <StockMeter current={r.current_bags} previewCurrent={mode === 'use' && usedBags > 0 ? remainingBags : undefined} lowLine={r.low_line_bags} avg={r.monthly_avg_bags} status={r.status} />
        {mode === 'use' && usedBags > 0 && <div className="use-after"> {remainingBags} bags · {formatKg(remainingKg)}</div>}
      </div>
      <div className="right">
        <div className="bold num">{r.current_bags}</div>
        <div className="sub">{formatKg(bagsToKg(r.current_bags, r.bag_size_kg))}</div>
      </div>

      {/* Use mode input column — animated slide-in */}
      <div className={`use-col-wrapper${mode === 'use' ? ' open' : ''}`}>
        <input
          ref={inputRef}
          data-use-id={r.product_id}
          className="use-input"
          type="number"
          inputMode={useUnit === 'kg' ? 'decimal' : 'numeric'}
          step={useUnit === 'kg' ? '0.1' : '1'}
          min="0"
          placeholder={useUnit === 'kg' ? 'kg' : 'bags'}
          value={value}
          disabled={mode !== 'use'}
          tabIndex={mode === 'use' ? 0 : -1}
          aria-hidden={mode !== 'use'}
          onChange={(e) => onValueChange(e.target.value)}
          onKeyDown={handleKeyDown}
          onClick={(e) => e.stopPropagation()}
          onPointerDown={(e) => e.stopPropagation()}
        />
      </div>
    </button>
  );
}

/* ═══════════════════════════════════════════════════════
   EditableInventory — drag-and-drop reorder (edit mode)
   ═══════════════════════════════════════════════════════ */
function EditableInventory({
  groups,
  onReorder,
}: {
  groups: CompanyGroup[];
  onReorder: (groups: CompanyGroup[]) => void;
}) {
  const [localGroups, setLocalGroups] = useState(groups);
  const [dragType, setDragType] = useState<'company' | 'product' | null>(null);
  const [dragCompanyIdx, setDragCompanyIdx] = useState<number | null>(null);
  const [dragProductIdx, setDragProductIdx] = useState<number | null>(null);
  const [dragOverCompanyIdx, setDragOverCompanyIdx] = useState<number | null>(null);
  const [dragOverProductIdx, setDragOverProductIdx] = useState<number | null>(null);
  const [dragPosition, setDragPosition] = useState<{ left: number; top: number; width: number; height: number } | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const pointerRef = useRef({ x: 0, y: 0, offsetY: 0 });
  const isDragging = useRef(false);

  useEffect(() => { setLocalGroups(groups); }, [groups]);

  const beginDrag = (e: React.PointerEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    scrollRef.current = e.currentTarget.closest<HTMLDivElement>('.scroll');
    pointerRef.current = { x: e.clientX, y: e.clientY, offsetY: e.clientY - rect.top };
    setDragPosition({ left: rect.left, top: rect.top, width: rect.width, height: rect.height });
  };

  /* ── Company drag ── */
  const startCompanyDrag = (idx: number, e: React.PointerEvent<HTMLElement>) => {
    beginDrag(e);
    isDragging.current = true;
    setDragType('company');
    setDragCompanyIdx(idx);
    setDragOverCompanyIdx(idx);
  };

  const onCompanyPointerDown = (idx: number) => (e: React.PointerEvent<HTMLElement>) => {
    e.preventDefault();
    startCompanyDrag(idx, e);
  };

  const onCompanyPointerEnter = (idx: number) => () => {
    if (dragType === 'company' && isDragging.current) setDragOverCompanyIdx(idx);
  };

  const onCompanyPointerUp = () => {
    if (dragType === 'company' && dragCompanyIdx !== null && dragOverCompanyIdx !== null && dragCompanyIdx !== dragOverCompanyIdx) {
      const next = [...localGroups];
      const [moved] = next.splice(dragCompanyIdx, 1);
      next.splice(dragOverCompanyIdx, 0, moved);
      setLocalGroups(next);
      onReorder(next);
    }
    resetDrag();
  };

  /* ── Product drag ── */
  const startProductDrag = (companyIdx: number, productIdx: number, e: React.PointerEvent<HTMLElement>) => {
    beginDrag(e);
    isDragging.current = true;
    setDragType('product');
    setDragCompanyIdx(companyIdx);
    setDragProductIdx(productIdx);
    setDragOverCompanyIdx(companyIdx);
    setDragOverProductIdx(productIdx);
  };

  const onProductPointerDown = (companyIdx: number, productIdx: number) => (e: React.PointerEvent<HTMLElement>) => {
    e.preventDefault();
    startProductDrag(companyIdx, productIdx, e);
  };

  const onProductPointerEnter = (companyIdx: number, productIdx: number) => () => {
    if (dragType === 'product' && isDragging.current && companyIdx === dragCompanyIdx) {
      setDragOverProductIdx(productIdx);
    }
  };

  const onProductPointerUp = () => {
    if (
      dragType === 'product' &&
      dragCompanyIdx !== null &&
      dragProductIdx !== null &&
      dragOverProductIdx !== null &&
      dragProductIdx !== dragOverProductIdx
    ) {
      const next = localGroups.map((g, ci) => {
        if (ci !== dragCompanyIdx) return g;
        const products = [...g.data];
        const [moved] = products.splice(dragProductIdx, 1);
        products.splice(dragOverProductIdx, 0, moved);
        return { ...g, data: products };
      });
      setLocalGroups(next);
      onReorder(next);
    }
    resetDrag();
  };

  const resetDrag = () => {
    isDragging.current = false;
    setDragType(null);
    setDragCompanyIdx(null);
    setDragProductIdx(null);
    setDragOverCompanyIdx(null);
    setDragOverProductIdx(null);
    setDragPosition(null);
    scrollRef.current = null;
  };

  /* Track the pointer outside the dragged element and scroll at the viewport edges. */
  useEffect(() => {
    if (!dragType) return undefined;
    const edge = 72;
    let frame = 0;
    const updateDropTarget = () => {
      const target = document.elementFromPoint(pointerRef.current.x, pointerRef.current.y)?.closest<HTMLElement>('[data-drag-target]');
      if (target && dragType === 'company') setDragOverCompanyIdx(Number(target.dataset.companyIndex));
      if (target && dragType === 'product' && Number(target.dataset.companyIndex) === dragCompanyIdx) {
        setDragOverProductIdx(Number(target.dataset.productIndex));
      }
    };
    const move = (e: PointerEvent) => {
      pointerRef.current.x = e.clientX;
      pointerRef.current.y = e.clientY;
      setDragPosition((position) => {
        if (!position) return position;
        const bounds = scrollRef.current?.getBoundingClientRect();
        const top = bounds
          ? Math.max(bounds.top, Math.min(bounds.bottom - position.height, e.clientY - pointerRef.current.offsetY))
          : e.clientY - pointerRef.current.offsetY;
        return { ...position, top };
      });
      updateDropTarget();
    };
    const scrollFrame = () => {
      const scroll = scrollRef.current;
      if (!isDragging.current || !scroll) return;
      const bounds = scroll.getBoundingClientRect();
      const distanceFromTop = pointerRef.current.y - bounds.top;
      const distanceFromBottom = bounds.bottom - pointerRef.current.y;
      let delta = 0;
      if (distanceFromTop < edge) delta = -Math.min(18, (edge - distanceFromTop) * 0.24);
      else if (distanceFromBottom < edge) delta = Math.min(18, (edge - distanceFromBottom) * 0.24);
      if (delta) scroll.scrollTop += delta;
      updateDropTarget();
      frame = requestAnimationFrame(scrollFrame);
    };
    const end = () => { if (isDragging.current) { onCompanyPointerUp(); onProductPointerUp(); } };
    window.addEventListener('pointermove', move, { passive: true });
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);
    frame = requestAnimationFrame(scrollFrame);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', end);
      window.removeEventListener('pointercancel', end);
    };
  }, [dragType, dragCompanyIdx, dragProductIdx, dragOverCompanyIdx, dragOverProductIdx, localGroups]);

  return (
    <>
      {localGroups.map((g, ci) => (
        <div key={g.company}>
          {dragType === 'company' && dragCompanyIdx === ci && <div className="drag-placeholder" style={{ height: 44, minHeight: 44, margin: '0 4px' }} />}
          <div
            className={`section-title edit-handle${dragType === 'company' && dragCompanyIdx === ci ? ' dragging' : ''}`}
            onPointerDown={onCompanyPointerDown(ci)}
            onPointerEnter={onCompanyPointerEnter(ci)}
            onPointerUp={onCompanyPointerUp}
            data-drag-target
            data-company-index={ci}
            style={{ touchAction: 'none', ...(dragType === 'company' && dragCompanyIdx === ci && dragPosition ? { position: 'fixed', left: dragPosition.left, top: dragPosition.top, width: dragPosition.width, pointerEvents: 'none' } : {}) }}
          >
            <span className="drag-grip">⠿</span>
            {g.company}
          </div>

          {/* Drop indicator above company */}
          {dragType === 'company' && dragOverCompanyIdx === ci && dragCompanyIdx !== ci && (
            <div className="drag-placeholder" style={{ height: 8, minHeight: 8, margin: '0 16px' }} />
          )}

          <div className="list">
            {g.data.map((r, pi) => {
              const isBeingDragged = dragType === 'product' && dragCompanyIdx === ci && dragProductIdx === pi;
              const isOver = dragType === 'product' && dragCompanyIdx === ci && dragOverProductIdx === pi && dragProductIdx !== pi;

              return (
                <div key={r.product_id}>
                  {isBeingDragged && <div className="drag-placeholder" style={{ height: 72, minHeight: 72 }} />}
                  {/* Drop indicator above product */}
                  {isOver && <div className="drag-placeholder" style={{ height: 6, minHeight: 6 }} />}
                  <div
                    className={`row edit-row${isBeingDragged ? ' dragging' : ''}`}
                    onPointerDown={onProductPointerDown(ci, pi)}
                    onPointerEnter={onProductPointerEnter(ci, pi)}
                    onPointerUp={onProductPointerUp}
                    data-drag-target
                    data-company-index={ci}
                    data-product-index={pi}
                    style={{ touchAction: 'none', ...(isBeingDragged && dragPosition ? { position: 'fixed', left: dragPosition.left, top: dragPosition.top, width: dragPosition.width, pointerEvents: 'none' } : {}) }}
                  >
                    <span className="drag-grip">⠿</span>
                    <StatusDot status={r.status} />
                    <div className="grow">
                      <div className="name nowrap">{r.product_name}</div>
                      <div className="sub">{r.bag_size_kg} kg bags{r.on_order_bags > 0 ? ` · ${r.on_order_bags} on order` : ''}</div>
                    </div>
                    <div className="meter-cell">
                      <StockMeter current={r.current_bags} lowLine={r.low_line_bags} avg={r.monthly_avg_bags} status={r.status} />
                    </div>
                    <div className="right">
                      <div className="bold num">{r.current_bags}</div>
                      <div className="sub">{formatKg(bagsToKg(r.current_bags, r.bag_size_kg))}</div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </>
  );
}
