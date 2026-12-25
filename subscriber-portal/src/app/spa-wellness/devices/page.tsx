'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Plus, Save, ShieldOff, Tablet } from 'lucide-react';
import { dataApi as api } from '@/lib/dataApi';
import { SpaShell, useSpaOutlets } from '../components/SpaShell';
import {
  EmptyState,
  ErpField,
  FeedbackBanner,
  SectionCard,
  SimpleModal,
  StatusBadge,
  btnPrimaryCls,
  btnSecondaryCls,
  btnSmDangerCls,
  inputCls,
  selectCls,
} from '../components/SpaPrimitives';
import { extractErrorMessage, formatDateTime } from '../components/spaTypes';

interface DeviceRow { id: string; device_code: string; device_name: string; device_type: string; status: string; activated_at?: string | null; }

export default function SpaDevicesPage() {
  const { outlets, selectedOutletId, selectOutlet, refreshOutlets } = useSpaOutlets();
  const [devices, setDevices] = useState<DeviceRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [openAdd, setOpenAdd] = useState(false);
  const [form, setForm] = useState({ device_code: '', device_name: '', device_type: 'cashier_tablet', serial_number: '' });
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    if (!selectedOutletId) return;
    setLoading(true);
    setError(null);
    try {
      const res = await api.get<DeviceRow[]>(`/spa-wellness/devices?outlet_id=${selectedOutletId}`);
      setDevices(res || []);
    } catch (e) { setError(extractErrorMessage(e)); }
    finally { setLoading(false); }
  }, [selectedOutletId]);

  useEffect(() => { loadData(); }, [loadData]);

  return (
    <SpaShell
      title="Perangkat Outlet & Keamanan Akses"
      subtitle="Binding tablet kasir & perangkat terapis · Cabut akses instan jika hilang atau resign"
      loading={loading}
      outlets={outlets}
      selectedOutletId={selectedOutletId}
      onSelectOutlet={selectOutlet}
      onRefreshOutlets={refreshOutlets}
      onRefreshPage={loadData}
      actions={<button type="button" onClick={() => setOpenAdd(true)} className={btnPrimaryCls}><Plus size={14} /> Tambah Perangkat Baru</button>}
    >
      <FeedbackBanner error={error} success={success} onClear={() => { setError(null); setSuccess(null); }} />

      <SectionCard title={`Daftar Perangkat Outlet (${devices.length})`} icon={<Tablet size={14} />} flushTable footer={<span style={{ fontSize: 11 }}>Total: {devices.length} perangkat</span>}>
        {devices.length === 0 ? <EmptyState message="Belum ada perangkat didaftarkan di outlet ini." /> : (
          <table className="erp-table">
            <thead>
              <tr>
                <th>Kode & Nama Perangkat</th>
                <th style={{ width: 150 }}>Tipe</th>
                <th style={{ width: 170 }}>Waktu Aktivasi</th>
                <th style={{ width: 110, textAlign: 'center' }}>Status</th>
                <th style={{ width: 140, textAlign: 'right' }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {devices.map((d) => (
                <tr key={d.id}>
                  <td>
                    <span style={{ fontFamily: 'monospace', fontWeight: 700, color: 'var(--brand)' }}>{d.device_code}</span> — {d.device_name}
                  </td>
                  <td>{d.device_type}</td>
                  <td style={{ fontSize: 11.5 }}>{formatDateTime(d.activated_at)}</td>
                  <td style={{ textAlign: 'center' }}><StatusBadge status={d.status} /></td>
                  <td style={{ textAlign: 'right' }}>
                    {d.status === 'ACTIVE' && (
                      <button
                        type="button"
                        onClick={async () => {
                          try { await api.post(`/spa-wellness/devices/${d.id}/revoke`, {}); setSuccess('Perangkat dicabut aksesnya.'); await loadData(); } catch (err) { setError(extractErrorMessage(err)); }
                        }}
                        className={btnSmDangerCls}
                      >
                        <ShieldOff size={12} /> Cabut Akses
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </SectionCard>

      <SimpleModal open={openAdd} title="Daftarkan Perangkat Outlet" onClose={() => setOpenAdd(false)}>
        <form onSubmit={async (e) => {
          e.preventDefault();
          try { await api.post('/spa-wellness/devices', { ...form, outlet_id: selectedOutletId }); setOpenAdd(false); setSuccess('Perangkat didaftarkan.'); await loadData(); } catch (err) { setError(extractErrorMessage(err)); }
        }} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="erp-form-row">
            <ErpField label="Kode Perangkat *"><input required placeholder="TAB-KASIR-1" value={form.device_code} onChange={(e) => setForm({ ...form, device_code: e.target.value })} className={inputCls} /></ErpField>
            <ErpField label="Nama Perangkat *"><input required placeholder="iPad Front Desk" value={form.device_name} onChange={(e) => setForm({ ...form, device_name: e.target.value })} className={inputCls} /></ErpField>
          </div>
          <div className="erp-form-row">
            <ErpField label="Tipe">
              <select value={form.device_type} onChange={(e) => setForm({ ...form, device_type: e.target.value })} className={selectCls}>
                <option value="cashier_tablet">Cashier Tablet</option>
                <option value="therapist_mobile">Therapist Mobile</option>
                <option value="kiosk">Front Desk Kiosk</option>
              </select>
            </ErpField>
            <ErpField label="Serial Number"><input placeholder="SN-..." value={form.serial_number} onChange={(e) => setForm({ ...form, serial_number: e.target.value })} className={inputCls} /></ErpField>
          </div>
          <div className="erp-modal-footer" style={{ margin: '8px -24px -24px', padding: '14px 24px' }}>
            <button type="button" onClick={() => setOpenAdd(false)} className={btnSecondaryCls}>Batal</button>
            <button type="submit" className={btnPrimaryCls}><Save size={14} /> Simpan Perangkat</button>
          </div>
        </form>
      </SimpleModal>
    </SpaShell>
  );
}
