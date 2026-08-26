import { statusColor } from '../lib/stock';
import type { StockStatus } from '../lib/types';

export function StatusDot({ status, size = 10 }: { status: StockStatus; size?: number }) {
  return <span className="dot" style={{ width: size, height: size, background: statusColor(status) }} />;
}
