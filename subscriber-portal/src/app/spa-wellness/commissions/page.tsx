'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Award, BadgeDollarSign, CheckCircle2, Save } from 'lucide-react';
import { dataApi as api } from '@/lib/dataApi';
import { usePerm } from '@/components/PermissionGate';
import { SpaShell, useSpaOutlets } from '../components/SpaShell';
import {
  EmptyState,
  ErpField,
  FeedbackBanner,
  KpiCard,
  KpiGrid,
  SectionCard,
  SimpleModal,
  StatusBadge,
  btnPrimaryCls,
  btnSecondaryCls,
  inputCls,
  selectCls,
} from '../components/SpaPrimitives';
import { SpaTherapist, extractErrorMessage, formatDateTime, formatIdr, shortId } from '../components/spaTypes';

const COMPONENT: Record<string, string> = { SERVICE: 'Treatment', PRODUCT: 'Penjualan produk', PACKAGE_SALE: 'Penjualan paket', EVENT: 'Event', BONUS: 'Bonus', REVERSAL: 'Koreksi' };
interface CommRow { id: string; therapist_id: string; component_type: string; basis_amount: number; rate_percent: number; split_ratio_percent: number; commission_amount: number; status: string; eligible_at?: string | null; }

export default function SpaCommissionsPage() {
  const { canCreate, canUpdate } = usePerm('/spa-wellness/commissions');
  const { outlets, selectedOutletId, selectOutlet, refreshOutlets } = useSpaOutlets();
  const [rows, setRows] = useState<CommRow[]>([]);
  const [therapists, setTherapists] = useState<SpaTherapist[]>([]);
  const [loading, setLoading] = useState(false);
  const [bonusModal, setBonusModal] = useState(false);
  const [bonusForm, setBonusForm] = useState({ therapist_id: '', year: new Date().getFullYear(), month: new Date().getMonth() + 1, proposed_bonus: '200000' });
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    if (!selectedOutletId) return;
    setLoading(true);
    setError(null);
    try {
      const [c, t] = await Promise.all([
        api.get<CommRow[]>(`/spa-wellness/commissions`),
        api.get<SpaTherapist[]>(`/spa-wellness/therapists?outlet_id=${selectedOutletId}`),
      ]);
      setRows(c || []);
      setTherapists(t || []);
    } catch (e) { setError(extractErrorMessage(e)); }
    finally { setLoading(false); }
  }, [selectedOutletId]);

  useEffect(() => { loadData(); }, [loadData]);

  const promoteEligible = async () => {
    setError(null);
    try {
      const res = await api.post<{ promoted_count: number }>('/spa-wellness/commissions/promote-eligible', {});
      setSuccess(`${res.promoted_count} komisi siap dicairkan.`);
      await loadData();
    } catch (e) { setError(extractErrorMessage(e)); }
  };

  return (
    <SpaShell
      title="Komisi terapis"
      subtitle="Dihitung otomatis dari sesi dan penjualan. Koreksinya lewat baris baru, bukan diubah atau dihapus"
      loading={loading}
      outlets={outlets}
      selectedOutletId={selectedOutletId}
      onSelectOutlet={selectOutlet}
      onRefreshOutlets={refreshOutlets}
      onRefreshPage={loadData}
      actions={(canCreate || canUpdate) &&
        <div style={{ display: 'flex', gap: 8 }}>
          <button type="button" onClick={() => setBonusModal(true)} className={btnSecondaryCls}><Award size={14} /> Bonus bulanan</button>
          <button type="button" onClick={promoteEligible} className={btnPrimaryCls}><CheckCircle2 size={14} /> Lepas komisi yang lewat masa tahan</button>
        </div>
      }
    >
      <FeedbackBanner error={error} success={success} onClear={() => { setError(null); setSuccess(null); }} />

      <KpiGrid>
        <KpiCard label="Jumlah catatan" value={rows.length} icon={<BadgeDollarSign size={16} />} />
        <KpiCard label="Siap dicairkan" value={formatIdr(rows.filter((r) => r.status === 'ELIGIBLE').reduce((a, b) => a + b.commission_amount, 0))} icon={<CheckCircle2 size={16} />} />
        <KpiCard label="Masih ditahan" value={formatIdr(rows.filter((r) => ['PENDING', 'CONFIRMED'].includes(r.status)).reduce((a, b) => a + b.commission_amount, 0))} />
        <KpiCard label="Sudah dibayar" value={formatIdr(rows.filter((r) => r.status === 'PAID_OUT').reduce((a, b) => a + b.commission_amount, 0))} />
      </KpiGrid>

      <SectionCard title={`Catatan komisi (${rows.length})`} icon={<BadgeDollarSign size={14} />} flushTable footer={<span style={{ fontSize: 11 }}>Total: {rows.length} baris</span>}>
        {rows.length === 0 ? <EmptyState message="Belum ada catatan komisi." /> : (
          <table className="erp-table">
            <thead>
              <tr>
                <th>Terapis & Komponen</th>
                <th>Basis & Tarif</th>
                <th style={{ width: 140, textAlign: 'right' }}>Komisi</th>
                <th style={{ width: 160 }}>Bisa cair mulai</th>
                <th style={{ width: 110, textAlign: 'center' }}>Status</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const th = therapists.find((t) => t.id === r.therapist_id);
                return (
                  <tr key={r.id}>
                    <td>
                      <div style={{ fontWeight: 700 }}>{th?.full_name || shortId(r.therapist_id)}</div>
                      <div style={{ fontSize: 11, color: 'var(--brand)', fontWeight: 600 }}>{COMPONENT[r.component_type] || r.component_type}</div>
                    </td>
                    <td>{formatIdr(r.basis_amount)} × {r.rate_percent}% ({r.split_ratio_percent}%)</td>
                    <td style={{ textAlign: 'right', fontWeight: 700, color: 'var(--brand)' }}>{formatIdr(r.commission_amount)}</td>
                    <td style={{ fontSize: 11.5 }}>{formatDateTime(r.eligible_at)}</td>
                    <td style={{ textAlign: 'center' }}><StatusBadge status={r.status} /></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </SectionCard>

      <SimpleModal open={bonusModal} title="Bonus bulanan (paling banyak 50% komisi)" onClose={() => setBonusModal(false)}>
        <form onSubmit={async (e) => {
          e.preventDefault();
          try {
            const res = await api.post<{ awarded_bonus: number; cap_limit: number }>('/spa-wellness/commissions/monthly-bonus', {
              outlet_id: selectedOutletId,
              therapist_id: bonusForm.therapist_id,
              year: Number(bonusForm.year),
              month: Number(bonusForm.month),
              proposed_bonus: Number(bonusForm.proposed_bonus),
            });
            setBonusModal(false);
            setSuccess(`Bonus diakui: ${formatIdr(res.awarded_bonus)} (batas 50%: ${formatIdr(res.cap_limit)}).`);
            await loadData();
          } catch (err) { setError(extractErrorMessage(err)); }
        }} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <ErpField label="Terapis *">
            <select required value={bonusForm.therapist_id} onChange={(e) => setBonusForm({ ...bonusForm, therapist_id: e.target.value })} className={selectCls}>
              <option value="">-- Pilih Terapis --</option>
              {therapists.map((t) => <option key={t.id} value={t.id}>{t.full_name}</option>)}
            </select>
          </ErpField>
          <div className="erp-form-row">
            <ErpField label="Tahun"><input type="number" value={bonusForm.year} onChange={(e) => setBonusForm({ ...bonusForm, year: Number(e.target.value) })} className={inputCls} /></ErpField>
            <ErpField label="Bulan"><input type="number" min="1" max="12" value={bonusForm.month} onChange={(e) => setBonusForm({ ...bonusForm, month: Number(e.target.value) })} className={inputCls} /></ErpField>
          </div>
          <ErpField label="Usulan Bonus (Rp) *"><input type="number" required value={bonusForm.proposed_bonus} onChange={(e) => setBonusForm({ ...bonusForm, proposed_bonus: e.target.value })} className={inputCls} /></ErpField>
          <div className="erp-modal-footer" style={{ margin: '8px -24px -24px', padding: '14px 24px' }}>
            <button type="button" onClick={() => setBonusModal(false)} className={btnSecondaryCls}>Batal</button>
            <button type="submit" className={btnPrimaryCls}><Save size={14} /> Simpan bonus</button>
          </div>
        </form>
      </SimpleModal>
    </SpaShell>
  );
}
