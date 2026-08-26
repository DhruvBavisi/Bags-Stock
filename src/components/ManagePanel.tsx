import { useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useBagSizes, useCompanies, useProductStock, useProductTypes } from '../lib/queries';
import { supabase } from '../lib/supabase';
import { Sheet } from './Sheet';
import { Combobox } from './Combobox';
import type { Company, ProductStock } from '../lib/types';

type FormState = {
  id?: string; company_id: string; typeName: string; sizeKg: string;
  name_on_bags: string; seed_monthly_avg_bags: string;
};

export function ManagePanel() {
  const companiesQ = useCompanies();
  const typesQ = useProductTypes();
  const sizesQ = useBagSizes();
  const stockQ = useProductStock();
  const qc = useQueryClient();

  const [form, setForm] = useState<FormState | null>(null);
  const [err, setErr] = useState('');
  const [newCompany, setNewCompany] = useState('');
  const [newType, setNewType] = useState('');
  const [newSize, setNewSize] = useState('');
  const [openCo, setOpenCo] = useState<Set<string>>(new Set());
  const toggleCo = (id: string) => setOpenCo(s => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });

  const companies = companiesQ.data ?? [];
  const types = typesQ.data ?? [];
  const sizes = sizesQ.data ?? [];
  const byCompany = useMemo(() => {
    const m = new Map<string, ProductStock[]>();
    for (const p of stockQ.data ?? []) { if (!m.has(p.company_id)) m.set(p.company_id, []); m.get(p.company_id)!.push(p); }
    return m;
  }, [stockQ.data]);

  const inv = (keys: string[][]) => keys.forEach(k => qc.invalidateQueries({ queryKey: k }));

  async function addCompany() {
    const n = newCompany.trim(); if (!n) return;
    const { error } = await supabase.from('companies').insert({ name: n });
    if (error) return window.alert(error.message);
    setNewCompany(''); inv([['companies'], ['product_stock']]);
  }
  async function archiveCompany(c: Company) {
    if ((byCompany.get(c.id) ?? []).length > 0) return window.alert(`Remove ${c.name}'s products first.`);
    if (!window.confirm(`Remove company “${c.name}”?`)) return;
    const { error } = await supabase.from('companies').update({ is_active: false }).eq('id', c.id);
    if (error) return window.alert(error.message); inv([['companies'], ['product_stock']]);
  }
  async function addType(name?: string): Promise<string | null> {
    const n = (name ?? newType).trim(); if (!n) return null;
    const { error } = await supabase.from('product_types').insert({ name: n });
    if (error && !error.message.includes('duplicate')) window.alert(error.message);
    if (!name) setNewType('');
    inv([['product_types']]);
    return n;
  }
  async function removeType(id: string, name: string) {
    if (!window.confirm(`Remove product type “${name}”? (Existing products keep their name.)`)) return;
    const { error } = await supabase.from('product_types').delete().eq('id', id);
    if (error) return window.alert(error.message); inv([['product_types']]);
  }
  async function addSize(kg?: string): Promise<string | null> {
    const raw = (kg ?? newSize).trim(); const n = parseFloat(raw);
    if (!Number.isFinite(n) || n <= 0) { if (!kg) window.alert('Enter a valid size in kg'); return null; }
    const { error } = await supabase.from('bag_sizes').insert({ size_kg: n });
    if (error && !error.message.includes('duplicate')) window.alert(error.message);
    if (!kg) setNewSize('');
    inv([['bag_sizes']]);
    return String(n);
  }
  async function removeSize(id: string, kg: number) {
    if (!window.confirm(`Remove bag size ${kg} kg?`)) return;
    const { error } = await supabase.from('bag_sizes').delete().eq('id', id);
    if (error) return window.alert(error.message); inv([['bag_sizes']]);
  }
  async function archiveProduct(p: ProductStock) {
    if (!window.confirm(`Archive ${p.product_name}? Its history is kept.`)) return;
    const { error } = await supabase.from('products').update({ is_active: false }).eq('id', p.product_id);
    if (error) return window.alert(error.message); inv([['product_stock']]);
  }
  async function saveForm() {
    if (!form) return;
    const bag = parseFloat(form.sizeKg);
    if (!form.company_id) return setErr('Pick a company');
    if (!form.typeName.trim()) return setErr('Pick a product type');
    if (!Number.isFinite(bag) || bag <= 0) return setErr('Pick a bag size');
    const seed = parseInt(form.seed_monthly_avg_bags, 10);
    const payload = {
      company_id: form.company_id, name: form.typeName.trim(), bag_size_kg: bag,
      name_on_bags: form.name_on_bags.trim() || null,
      seed_monthly_avg_bags: Number.isFinite(seed) && seed >= 0 ? seed : 0,
    };
    const res = form.id
      ? await supabase.from('products').update(payload).eq('id', form.id)
      : await supabase.from('products').insert(payload);
    if (res.error) return setErr(res.error.message);
    setForm(null); setErr(''); inv([['product_stock']]);
  }
  async function createCompanyInline() {
    const n = window.prompt('New company name'); if (!n?.trim()) return;
    const { data, error } = await supabase.from('companies').insert({ name: n.trim() }).select('id').single();
    if (error) return window.alert(error.message);
    inv([['companies'], ['product_stock']]);
    setForm(f => f && { ...f, company_id: data.id });
  }
  async function createSizeInline() {
    const n = window.prompt('New bag size (kg)'); if (!n) return;
    const kg = await addSize(n); if (kg) setForm(f => f && { ...f, sizeKg: kg });
  }

  return (
    <>
      <div className="stack" style={{ gap: 22 }}>
        <section>
          <div className="section-title" style={{ padding: '0 0 8px' }}>Companies</div>
          <div className="tagwrap">
            {companies.map(c => (
              <span key={c.id} className="tag">{c.name}<button aria-label={`Remove ${c.name}`} onClick={() => archiveCompany(c)}>×</button></span>
            ))}
          </div>
          <div className="addrow">
            <input className="input" placeholder="Add a company…" value={newCompany}
              onChange={e => setNewCompany(e.target.value)} onKeyDown={e => e.key === 'Enter' && addCompany()} />
            <button className="btn sm" onClick={addCompany}>Add</button>
          </div>
        </section>

        <section>
          <div className="section-title" style={{ padding: '0 0 8px' }}>Product types</div>
          <div className="tagwrap cap">
            {types.map(t => (
              <span key={t.id} className="tag">{t.name}<button aria-label={`Remove ${t.name}`} onClick={() => removeType(t.id, t.name)}>×</button></span>
            ))}
          </div>
          <div className="addrow">
            <input className="input" placeholder="Add a product type…" value={newType}
              onChange={e => setNewType(e.target.value)} onKeyDown={e => e.key === 'Enter' && addType()} />
            <button className="btn sm" onClick={() => addType()}>Add</button>
          </div>
        </section>

        <section>
          <div className="section-title" style={{ padding: '0 0 8px' }}>Bag sizes</div>
          <div className="tagwrap">
            {sizes.map(s => (
              <span key={s.id} className="tag">{s.size_kg} kg<button aria-label={`Remove ${s.size_kg} kg`} onClick={() => removeSize(s.id, s.size_kg)}>×</button></span>
            ))}
          </div>
          <div className="addrow">
            <input className="input" type="number" inputMode="decimal" placeholder="Add a size (kg)…" value={newSize}
              onChange={e => setNewSize(e.target.value)} onKeyDown={e => e.key === 'Enter' && addSize()} />
            <button className="btn sm" onClick={() => addSize()}>Add</button>
          </div>
        </section>

        <section>
          <div className="section-title" style={{ padding: '0 0 8px' }}>Products by company</div>
          <div className="sub" style={{ marginBottom: 10 }}>Tap a company to see and manage its bags.</div>
          <div className="stack">
            {companies.map(c => {
              const items = byCompany.get(c.id) ?? [];
              const open = openCo.has(c.id);
              return (
                <div key={c.id} className="card" style={{ padding: 0, overflow: 'hidden' }}>
                  <button className="co-head" onClick={() => toggleCo(c.id)}>
                    <span className="chev">{open ? '▾' : '▸'}</span>
                    <span className="grow bold" style={{ fontSize: 16 }}>{c.name}</span>
                    <span className="sub">{items.length} bag{items.length === 1 ? '' : 's'}</span>
                  </button>
                  {open && (
                    <div className="stack" style={{ padding: '0 14px 14px 14px', gap: 8 }}>
                      {items.map(p => (
                        <div key={p.product_id} className="flex" style={{ borderTop: '1px solid var(--line-2)', paddingTop: 8 }}>
                          <div className="grow">
                            <div style={{ fontSize: 15 }}>{p.product_name}</div>
                            <div className="sub">{p.bag_size_kg} kg{p.name_on_bags ? ` · ${p.name_on_bags}` : ''} · avg {p.monthly_avg_bags}</div>
                          </div>
                          <button className="link" onClick={() => { setErr(''); setForm({
                            id: p.product_id, company_id: p.company_id, typeName: p.product_name,
                            sizeKg: String(p.bag_size_kg), name_on_bags: p.name_on_bags ?? '',
                            seed_monthly_avg_bags: String(p.seed_monthly_avg_bags),
                          }); }}>Edit</button>
                          <button className="danger" onClick={() => archiveProduct(p)}>Archive</button>
                        </div>
                      ))}
                      {items.length === 0 && <div className="sub" style={{ paddingTop: 8 }}>No bags yet.</div>}
                      <button className="link" style={{ textAlign: 'left', paddingTop: 4 }}
                        onClick={() => { setErr(''); setForm({ company_id: c.id, typeName: '', sizeKg: '', name_on_bags: '', seed_monthly_avg_bags: '' }); }}>
                        + Add bag to {c.name}
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </div>

      <Sheet open={!!form} onClose={() => setForm(null)}>
        <h3>{form?.id ? 'Edit product' : 'Add product'}</h3>
        <div>
          <div className="field-label">Company</div>
          <select className="select" value={form?.company_id ?? ''}
            onChange={e => { if (e.target.value === '__new__') createCompanyInline(); else setForm(f => f && { ...f, company_id: e.target.value }); }}>
            <option value="" disabled>Select company…</option>
            {companies.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            <option value="__new__">＋ Add company…</option>
          </select>
        </div>
        <div>
          <div className="field-label">Product type</div>
          <Combobox value={form?.typeName ?? ''} options={types.map(t => t.name)}
            placeholder="Search or create a type…"
            onChange={v => setForm(f => f && { ...f, typeName: v })}
            onCreate={async v => { await addType(v); }} />
        </div>
        <div>
          <div className="field-label">Bag size</div>
          <select className="select" value={form?.sizeKg ?? ''}
            onChange={e => { if (e.target.value === '__new__') createSizeInline(); else setForm(f => f && { ...f, sizeKg: e.target.value }); }}>
            <option value="" disabled>Select size…</option>
            {sizes.map(s => <option key={s.id} value={String(s.size_kg)}>{s.size_kg} kg</option>)}
            <option value="__new__">＋ Add size…</option>
          </select>
        </div>
        <div>
          <div className="field-label">Name on bags <span style={{ textTransform: 'none', fontWeight: 400 }}>(optional)</span></div>
          <input className="input" placeholder="e.g. RM code" value={form?.name_on_bags ?? ''}
            onChange={e => setForm(f => f && { ...f, name_on_bags: e.target.value })} />
        </div>
        <div>
          <div className="field-label">Starting monthly avg <span style={{ textTransform: 'none', fontWeight: 400 }}>(optional, bags)</span></div>
          <input className="input" type="number" inputMode="numeric" placeholder="e.g. 120"
            value={form?.seed_monthly_avg_bags ?? ''} onChange={e => setForm(f => f && { ...f, seed_monthly_avg_bags: e.target.value })} />
        </div>
        {err && <div className="danger">{err}</div>}
        <button className="btn" onClick={saveForm}>{form?.id ? 'Save changes' : 'Add product'}</button>
      </Sheet>
    </>
  );
}
