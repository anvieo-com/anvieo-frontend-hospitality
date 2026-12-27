'use client';

import { useEffect, useState } from 'react';
import { Plus, Save, X } from 'lucide-react';
import { api, apiErrorMessage } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import { EmptyState, FeedbackBanner, SimpleModal, btnPrimaryCls, btnSecondaryCls, inputCls, selectCls } from '../components/SpaPrimitives';
import { SpaService } from '../components/spaTypes';

export interface StockItem { id: string; name: string; unit_of_use: string; item_type: string }
interface Line { item_id: string; qty: string; notes: string }
interface Saved { version: number; item_id: string; qty_per_session: number; unit_of_use: string; notes: string | null }

export function RecipeEditor({ service, items, onClose, onSaved }: { service: SpaService; items: StockItem[]; onClose: () => void; onSaved: () => void }) {
  const { canUpdate } = usePerm('/spa-wellness/recipes');
  const [lines, setLines] = useState<Line[] | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    api.get<Saved[]>('/spa-wellness/services/' + service.id + '/recipes').then(rows => {
      if (!active) return;
      const current = rows.filter(r => r.version === service.recipe_version);
      setLines(current.map(r => ({ item_id: r.item_id, qty: String(r.qty_per_session), notes: r.notes || '' })));
    }).catch(e => { if (active) setError(apiErrorMessage(e, 'Resep tidak dapat dimuat.')); });
    return () => { active = false; };
  }, [service.id, service.recipe_version]);

  const change = (index: number, next: Partial<Line>) => setLines(list => (list || []).map((l, i) => i === index ? { ...l, ...next } : l));
  const unit = (id: string) => items.find(i => i.id === id)?.unit_of_use || '';

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!lines || busy) return;
    setBusy(true);
    try {
      await api.put('/spa-wellness/services/' + service.id + '/recipes', lines.map(l => ({ item_id: l.item_id, qty_per_session: Number(l.qty), unit_of_use: unit(l.item_id), notes: l.notes.trim() || null })));
      onSaved();
    } catch (err) { setError(apiErrorMessage(err, 'Resep tidak dapat disimpan.')); setBusy(false); }
  }

  return <SimpleModal open width={720} title={'Resep bahan · ' + service.name} onClose={onClose}>
    <form onSubmit={save} style={{ display: 'grid', gap: 12 }}>
      <FeedbackBanner error={error} onClear={() => setError('')}/>
      <p className="erp-hint">Takaran untuk satu sesi {service.duration_minutes} menit. Menyimpan membuat versi baru; booking yang sudah ada tetap memakai versi lamanya.</p>
      {lines?.length === 0 && <EmptyState message="Belum ada bahan. Stok tidak berkurang saat treatment ini selesai."/>}
      {lines?.map((line, i) => <div key={i} style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
        <select required disabled={!canUpdate} aria-label={'Bahan ' + (i + 1)} className={selectCls} style={{ flex: '2 1 200px' }} value={line.item_id} onChange={e => change(i, { item_id: e.target.value })}>
          <option value="">Pilih bahan</option>
          {items.filter(x => x.id === line.item_id || (x.item_type !== 'RETAIL' && !lines.some(l => l.item_id === x.id))).map(x => <option key={x.id} value={x.id}>{x.name}</option>)}
          {line.item_id && !items.some(x => x.id === line.item_id) && <option value={line.item_id}>Item nonaktif</option>}
        </select>
        <input required disabled={!canUpdate} type="number" min="0.0001" step="any" aria-label={'Takaran ' + (i + 1)} className={inputCls} style={{ flex: '0 1 100px' }} value={line.qty} onChange={e => change(i, { qty: e.target.value })}/>
        <span style={{ width: 40, fontSize: 12.5 }}>{unit(line.item_id)}</span>
        <input disabled={!canUpdate} placeholder="Catatan" aria-label={'Catatan ' + (i + 1)} className={inputCls} style={{ flex: '1 1 140px' }} value={line.notes} onChange={e => change(i, { notes: e.target.value })}/>
        {canUpdate && <button type="button" className="erp-btn-icon erp-btn-icon-danger" title="Hapus bahan" aria-label={'Hapus bahan ' + (i + 1)} onClick={() => setLines(lines.filter((_, n) => n !== i))}><X size={14}/></button>}
      </div>)}
      {canUpdate && lines && <div><button type="button" className={btnSecondaryCls} onClick={() => setLines([...lines, { item_id: '', qty: '', notes: '' }])}><Plus size={14}/> Tambah bahan</button></div>}
      <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
        <button type="button" className={btnSecondaryCls} onClick={onClose}>{canUpdate ? 'Batal' : 'Tutup'}</button>
        {canUpdate && <button disabled={busy || !lines} className={btnPrimaryCls}><Save size={14}/> {busy ? 'Menyimpan…' : 'Simpan resep'}</button>}
      </div>
    </form>
  </SimpleModal>;
}
