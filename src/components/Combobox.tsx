import { useEffect, useRef, useState } from 'react';

/** Searchable single-select. Type to filter; offers "Create …" when no exact match. */
export function Combobox({ value, options, onChange, onCreate, placeholder = 'Select…' }: {
  value: string;
  options: string[];
  onChange: (v: string) => void;
  onCreate?: (v: string) => void | Promise<void>;
  placeholder?: string;
}) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const wrap = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => { if (wrap.current && !wrap.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, [open]);

  const query = q.trim();
  const filtered = options.filter(o => o.toLowerCase().includes(query.toLowerCase()));
  const exact = options.some(o => o.toLowerCase() === query.toLowerCase());

  function pick(v: string) { onChange(v); setOpen(false); setQ(''); }

  return (
    <div className="combo" ref={wrap}>
      <input
        className="input"
        value={open ? q : value}
        placeholder={value || placeholder}
        onFocus={() => { setOpen(true); setQ(''); }}
        onChange={e => { setQ(e.target.value); setOpen(true); }}
      />
      <span className="combo-caret">▾</span>
      {open && (
        <div className="combo-list">
          {filtered.map(o => (
            <div key={o} className={`combo-item ${o === value ? 'active' : ''}`} onMouseDown={() => pick(o)}>{o}</div>
          ))}
          {onCreate && query && !exact && (
            <div className="combo-item create" onMouseDown={async () => { await onCreate(query); pick(query); }}>
              ＋ Create “{query}”
            </div>
          )}
          {filtered.length === 0 && !(onCreate && query) && <div className="combo-empty">No matches</div>}
        </div>
      )}
    </div>
  );
}
