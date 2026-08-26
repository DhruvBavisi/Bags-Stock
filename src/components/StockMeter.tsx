import { statusColor } from '../lib/stock';
import type { StockStatus } from '../lib/types';

/**
 * Gauge of current stock against the reorder rule: the fill runs toward the
 * 2x-monthly-average target, and the tick marks the low-stock line. Encodes
 * exactly the reorder logic the app acts on.
 */
export function StockMeter({ current, previewCurrent, lowLine, avg, status, showCaps = false }: {
  current: number; previewCurrent?: number; lowLine: number; avg: number; status: StockStatus; showCaps?: boolean;
}) {
  const target = Math.max(avg * 2, lowLine, current, 1);
  const p = Math.max(0.02, Math.min(1, current / target));
  const previewP = previewCurrent === undefined ? p : Math.max(0.02, Math.min(p, previewCurrent / target));
  const l = Math.min(1, lowLine / target);
  const style = {
    ['--p' as string]: p,
    ['--preview-p' as string]: previewP,
    ['--l' as string]: l,
    ['--meter-color' as string]: statusColor(status),
  } as React.CSSProperties;
  return (
    <div className="meter" style={style}>
      <div className="track">
        <div className="fill" style={{ background: statusColor(status) }} />
        {previewCurrent !== undefined && previewCurrent < current && <div className="preview-fill" />}
        {lowLine > 0 && lowLine < target && <div className="tick" title={`Reorder line: ${lowLine}`} />}
      </div>
      {showCaps && (
        <div className="cap"><span>0</span><span>reorder {lowLine}</span><span>target {Math.round(target)}</span></div>
      )}
    </div>
  );
}
