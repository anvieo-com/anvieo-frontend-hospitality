'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';
import { useCrmPerm } from '@/components/CrmPermissionGate';
import { useToast } from '@/components/ToastProvider';
import CrmConfirmModal from '@/components/crm/CrmConfirmModal';
import { ArrowLeft, Save, AlertTriangle, CheckCircle2 } from 'lucide-react';

const DRAFT_KEY = 'crm_lead_draft_v1';

interface DuplicateHit {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  company_name: string | null;
  status: string;
}

const emptyForm = {
  name: '',
  email: '',
  phone: '',
  company_name: '',
  job_title: '',
  source_id: '',
  industry_id: '',
  territory_id: '',
  notes: '',
};

export default function CreateLeadPage() {
  const router = useRouter();
  const { can } = useCrmPerm('leads');
  const canCreate = can('create');
  const { showToast } = useToast();
  const notify = (msg: string, ok = true) => showToast(msg, ok ? 'success' : 'error');

  const [form, setForm] = useState({ ...emptyForm });
  const [sources, setSources] = useState<any[]>([]);
  const [industries, setIndustries] = useState<any[]>([]);
  const [territories, setTerritories] = useState<any[]>([]);
  const [saving, setSaving] = useState(false);
  const [loadingMasters, setLoadingMasters] = useState(true);

  // duplicate detection
  const [dupChecking, setDupChecking] = useState(false);
  const [dupHits, setDupHits] = useState<DuplicateHit[]>([]);
  const [showDupConfirm, setShowDupConfirm] = useState(false);
  const [draftSavedAt, setDraftSavedAt] = useState<string | null>(null);
  const dupTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const draftTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const set = (k: string, v: string) => setForm(f => ({ ...f, [k]: v }));

  // restore draft
  useEffect(() => {
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (raw) {
        const d = JSON.parse(raw);
        if (d && typeof d === 'object') {
          setForm(f => ({ ...f, ...d }));
          if (d.__saved_at) setDraftSavedAt(d.__saved_at);
        }
      }
    } catch { /* ignore corrupt draft */ }
  }, []);

  // auto-save draft (debounced 800ms)
  useEffect(() => {
    if (draftTimer.current) clearTimeout(draftTimer.current);
    draftTimer.current = setTimeout(() => {
      const isDirty = Object.entries(form).some(([k, v]) => (emptyForm as any)[k] !== v);
      if (isDirty) {
        const savedAt = new Date().toISOString();
        localStorage.setItem(DRAFT_KEY, JSON.stringify({ ...form, __saved_at: savedAt }));
        setDraftSavedAt(savedAt);
      }
    }, 800);
    return () => { if (draftTimer.current) clearTimeout(draftTimer.current); };
  }, [form]);

  useEffect(() => {
    Promise.all([
      api.get('/crm/masters/lead-sources').catch(() => ({ data: [] })),
      api.get('/crm/masters/industries').catch(() => ({ data: [] })),
      api.get('/crm/masters/territories').catch(() => ({ data: [] })),
    ]).then(([s, i, t]) => {
      setSources(s.data || []);
      setIndustries(i.data || []);
      setTerritories(t.data || []);
    }).finally(() => setLoadingMasters(false));
  }, []);

  // duplicate check on email/phone (debounced 600ms)
  const checkDuplicate = useCallback(async (email: string, phone: string) => {
    if (!email.trim() && !phone.trim()) { setDupHits([]); return; }
    setDupChecking(true);
    try {
      const p = new URLSearchParams();
      if (email.trim()) p.set('email', email.trim());
      if (phone.trim()) p.set('phone', phone.trim());
      const res = await api.get(`/crm/leads/check-duplicate?${p}`);
      setDupHits(res.data || []);
    } catch { /* endpoint belum tersedia — abaikan */ }
    finally { setDupChecking(false); }
  }, []);

  useEffect(() => {
    if (dupTimer.current) clearTimeout(dupTimer.current);
    dupTimer.current = setTimeout(() => checkDuplicate(form.email, form.phone), 600);
    return () => { if (dupTimer.current) clearTimeout(dupTimer.current); };
  }, [form.email, form.phone, checkDuplicate]);

  const clearDraft = () => {
    localStorage.removeItem(DRAFT_KEY);
    setDraftSavedAt(null);
  };

  const executeSave = async () => {
    setSaving(true);
    setShowDupConfirm(false);
    try {
      const payload: any = {
        name: form.name.trim(),
        email: form.email.trim() || null,
        phone: form.phone.trim() || null,
        company_name: form.company_name.trim() || null,
        job_title: form.job_title.trim() || null,
        source_id: form.source_id || null,
        industry_id: form.industry_id || null,
        territory_id: form.territory_id || null,
        notes: form.notes.trim() || null,
      };
      const res = await api.post('/crm/leads', payload);
      clearDraft();
      notify('Lead berhasil ditambahkan');
      router.push(`/crm/leads/${res.data?.id || ''}`);
    } catch (e: any) { notify(e?.message || 'Gagal menyimpan lead', false); }
    finally { setSaving(false); }
  };

  const handleSave = async () => {
    if (!form.name.trim()) return notify('Nama lead wajib diisi', false);
    if (!form.email.trim() && !form.phone.trim()) return notify('Isi minimal email atau telepon', false);
    if (dupHits.length > 0) {
      setShowDupConfirm(true);
      return;
    }
    await executeSave();
  };

  if (!canCreate) {
    return (
      <div className="erp-page">
        <div className="erp-scroll">
          <div className="erp-card" style={{ padding: 32, textAlign: 'center', color: '#dc2626', fontWeight: 700 }}>
            Anda tidak memiliki izin untuk menambah lead.
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="erp-page">
      <div className="erp-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button className="erp-btn erp-btn-icon" onClick={() => router.push('/crm/leads')}><ArrowLeft size={14} /></button>
          <div>
            <div className="erp-topbar-title">Tambah Lead</div>
            <div className="erp-topbar-sub">Daftarkan prospek penjualan baru</div>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {draftSavedAt && (
            <span style={{ fontSize: 11, color: '#059669', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <CheckCircle2 size={12} /> Draft tersimpan {new Date(draftSavedAt).toLocaleTimeString('id-ID')}
            </span>
          )}
          <button className="erp-btn erp-btn-primary" onClick={handleSave} disabled={saving}>
            <Save size={14} /> {saving ? 'Menyimpan...' : 'Simpan Lead'}
          </button>
        </div>
      </div>

      <div className="erp-scroll">
        <LoadingOverlay loading={loadingMasters || dupChecking} />
        <div className="erp-card" style={{ padding: 24, maxWidth: 860 }}>
          <div className="erp-form-row">
            <div className="erp-field">
              <label className="erp-label">Nama Lengkap *</label>
              <input className="erp-input" value={form.name} onChange={e => set('name', e.target.value)} placeholder="cth. Budi Santoso" />
            </div>
            <div className="erp-field">
              <label className="erp-label">Jabatan</label>
              <input className="erp-input" value={form.job_title} onChange={e => set('job_title', e.target.value)} placeholder="cth. Purchasing Manager" />
            </div>
          </div>

          <div className="erp-form-row">
            <div className="erp-field">
              <label className="erp-label">Email</label>
              <input className="erp-input" type="email" value={form.email} onChange={e => set('email', e.target.value)} placeholder="nama@perusahaan.co.id" />
            </div>
            <div className="erp-field">
              <label className="erp-label">Telepon</label>
              <input className="erp-input" value={form.phone} onChange={e => set('phone', e.target.value)} placeholder="cth. 081234567890" />
            </div>
          </div>

          {dupHits.length > 0 && (
            <div style={{ background: '#fef3c7', border: '1px solid #fcd34d', borderRadius: 10, padding: 12, marginBottom: 16 }} data-keep-color>
              <div style={{ fontSize: 12, fontWeight: 700, color: '#b45309', display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
                <AlertTriangle size={14} /> Kemungkinan duplikat ditemukan ({dupHits.length})
              </div>
              {dupHits.map(h => (
                <div key={h.id} style={{ fontSize: 12, color: '#92400e', padding: '4px 0', display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                  <span><b>{h.name}</b> — {h.email || h.phone} {h.company_name ? `(${h.company_name})` : ''}</span>
                  <button style={{ color: '#1d4ed8', fontWeight: 700, cursor: 'pointer', background: 'none', border: 'none', fontSize: 12 }}
                    onClick={() => router.push(`/crm/leads/${h.id}`)}>
                    Buka
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="erp-form-row">
            <div className="erp-field">
              <label className="erp-label">Nama Perusahaan</label>
              <input className="erp-input" value={form.company_name} onChange={e => set('company_name', e.target.value)} placeholder="cth. PT Anvieo Sejahtera" />
            </div>
            <div className="erp-field">
              <label className="erp-label">Sumber Lead</label>
              <select className="erp-select" value={form.source_id} onChange={e => set('source_id', e.target.value)}>
                <option value="">-- Pilih Sumber --</option>
                {sources.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
          </div>

          <div className="erp-form-row">
            <div className="erp-field">
              <label className="erp-label">Industri</label>
              <select className="erp-select" value={form.industry_id} onChange={e => set('industry_id', e.target.value)}>
                <option value="">-- Pilih Industri --</option>
                {industries.map(i => <option key={i.id} value={i.id}>{i.name}</option>)}
              </select>
            </div>
            <div className="erp-field">
              <label className="erp-label">Territori</label>
              <select className="erp-select" value={form.territory_id} onChange={e => set('territory_id', e.target.value)}>
                <option value="">-- Pilih Territori --</option>
                {territories.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
            </div>
          </div>

          <div className="erp-field" style={{ marginBottom: 8 }}>
            <label className="erp-label">Catatan</label>
            <textarea className="erp-textarea" rows={4} value={form.notes} onChange={e => set('notes', e.target.value)}
              placeholder="Kebutuhan, potensi nilai deal, info tambahan..." />
          </div>

          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 8 }}>
            <button className="erp-btn" onClick={() => { clearDraft(); setForm({ ...emptyForm }); }}>Bersihkan Draft</button>
            <button className="erp-btn" onClick={() => router.push('/crm/leads')}>Batal</button>
            <button className="erp-btn erp-btn-primary" onClick={handleSave} disabled={saving}>
              <Save size={14} /> {saving ? 'Menyimpan...' : 'Simpan Lead'}
            </button>
          </div>
        </div>
      </div>

      <CrmConfirmModal
        isOpen={showDupConfirm}
        onClose={() => setShowDupConfirm(false)}
        onConfirm={executeSave}
        title="Peringatan Duplikat"
        message="Ditemukan lead dengan email atau telepon serupa yang sudah ada di database. Apakah Anda tetap ingin menyimpan lead baru ini?"
        confirmText="Tetap Simpan"
        type="warning"
        loading={saving}
      />
    </div>
  );
}
