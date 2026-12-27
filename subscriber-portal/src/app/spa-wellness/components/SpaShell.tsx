'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Building2, Plus, RefreshCw, Save, ShieldAlert, Sparkles } from 'lucide-react';
import { dataApi as api } from '@/lib/dataApi';
import LoadingOverlay from '@/components/LoadingOverlay';
import { usePerm } from '@/components/PermissionGate';
import { SpaOutlet, extractErrorMessage } from './spaTypes';
import {
  ErpField,
  FeedbackBanner,
  SimpleModal,
  btnPrimaryCls,
  btnSecondaryCls,
  inputCls,
  selectCls,
} from './SpaPrimitives';

const OUTLET_STORAGE_KEY = 'anvieo_spa_selected_outlet_id';

// Penanda agar daftar yang belum selesai dimuat atau gagal dimuat tidak dianggap "belum ada outlet".
const WAITING: SpaOutlet[] = [];
const FAILED: SpaOutlet[] = [];

export function useSpaOutlets() {
  const [outlets, setOutlets] = useState<SpaOutlet[]>(WAITING);
  const [selectedOutletId, setSelectedOutletId] = useState<string>('');
  const [loadingOutlets, setLoadingOutlets] = useState(true);
  const [outletError, setOutletError] = useState<string | null>(null);

  const refreshOutlets = useCallback(async () => {
    setLoadingOutlets(true);
    setOutletError(null);
    try {
      const list = await api.get<SpaOutlet[]>('/spa-wellness/outlets');
      setOutlets(list || []);
      const saved =
        typeof window !== 'undefined' ? window.localStorage.getItem(OUTLET_STORAGE_KEY) : null;
      const validSaved = list?.find((o) => o.id === saved);
      const preferred = validSaved || list?.find((o) => o.is_default) || list?.[0];
      if (preferred) {
        setSelectedOutletId(preferred.id);
        if (typeof window !== 'undefined') {
          window.localStorage.setItem(OUTLET_STORAGE_KEY, preferred.id);
        }
      }
    } catch (e) {
      setOutletError(extractErrorMessage(e));
      setOutlets(list => list.length ? list : FAILED);
    } finally {
      setLoadingOutlets(false);
    }
  }, []);

  useEffect(() => {
    refreshOutlets();
  }, [refreshOutlets]);

  const selectOutlet = (id: string) => {
    setSelectedOutletId(id);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(OUTLET_STORAGE_KEY, id);
    }
  };

  return {
    outlets,
    selectedOutletId,
    selectedOutlet: outlets.find((o) => o.id === selectedOutletId) || null,
    selectOutlet,
    loadingOutlets,
    outletError,
    refreshOutlets,
  };
}

export function SpaShell({
  title,
  subtitle,
  loading = false,
  outlets,
  selectedOutletId,
  onSelectOutlet,
  onRefreshOutlets,
  onRefreshPage,
  actions,
  fit = false,
  children,
}: {
  title: string;
  subtitle?: string;
  loading?: boolean;
  outlets?: SpaOutlet[];
  selectedOutletId?: string;
  onSelectOutlet?: (id: string) => void;
  onRefreshOutlets?: () => Promise<void> | void;
  onRefreshPage?: () => void;
  actions?: React.ReactNode;
  /** Isi halaman mengikuti tinggi layar; bagian yang panjang menggulir di dalamnya sendiri. */
  fit?: boolean;
  children: React.ReactNode;
}) {
  const { canCreate: canAddOutlet } = usePerm('/spa-wellness/settings');
  const [showOutletModal, setShowOutletModal] = useState(false);
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [qrisId, setQrisId] = useState('');
  const [saving, setSaving] = useState(false);
  const [modalErr, setModalErr] = useState<string | null>(null);

  const handleCreateOutlet = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setModalErr(null);
    try {
      const created = await api.post<SpaOutlet>('/spa-wellness/outlets', {
        code: code.trim().toUpperCase(),
        name: name.trim(),
        address: address.trim() || null,
        qris_merchant_id: qrisId.trim() || null,
        is_default: !outlets || outlets.length === 0,
      });
      setShowOutletModal(false);
      setCode('');
      setName('');
      setAddress('');
      setQrisId('');
      if (onRefreshOutlets) await onRefreshOutlets();
      if (onSelectOutlet && created?.id) onSelectOutlet(created.id);
    } catch (err) {
      setModalErr(extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading || outlets === WAITING} text="Memuat data Spa & Wellnes..." />

      {/* Pinned Top Bar (Anvieo ERP Standard 64px) */}
      <div className="erp-topbar" style={{ height: 'auto', minHeight: 64, paddingBlock: 8, gap: 12, flexWrap: 'wrap' }}>
        <div style={{ minWidth: 0, flex: '1 1 220px' }}>
          <div className="erp-topbar-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Sparkles size={18} color="var(--brand)" />
            <span>{title}</span>
          </div>
          <div className="erp-topbar-sub">
            Spa &amp; Wellnes {subtitle ? `· ${subtitle}` : ''}
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          {outlets && onSelectOutlet && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <Building2 size={14} style={{ color: 'var(--text-faint)' }} />
              <select
                value={selectedOutletId || ''}
                onChange={(e) => onSelectOutlet(e.target.value)}
                className={selectCls}
                style={{ width: 200 }}
                aria-label="Pilih Outlet Spa & Wellnes"
              >
                {outlets.length === 0 ? (
                  <option value="">{outlets === WAITING ? 'Memuat outlet…' : outlets === FAILED ? 'Outlet gagal dimuat' : 'Belum ada outlet'}</option>
                ) : (
                  outlets.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.code} — {o.name}
                    </option>
                  ))
                )}
              </select>
              {canAddOutlet && <button
                type="button"
                onClick={() => setShowOutletModal(true)}
                className="erp-btn-icon"
                title="Tambah Outlet Baru"
                aria-label="Tambah Outlet Baru"
              >
                <Plus size={15} />
              </button>}
            </div>
          )}

          {onRefreshPage && (
            <button
              type="button"
              onClick={onRefreshPage}
              className="erp-btn-icon"
              title="Muat Ulang Data (Refresh)"
              aria-label="Muat Ulang Data"
            >
              <RefreshCw size={15} />
            </button>
          )}

          {actions}
        </div>
      </div>

      {/* Scrollable Main Area */}
      <div className="erp-scroll" style={fit ? { display: 'flex', flexDirection: 'column', minHeight: 0, padding: 16 } : undefined}>
        {outlets && outlets.length === 0 && outlets !== WAITING && (
          <div
            className="erp-card"
            style={{
              padding: '12px 16px',
              marginBottom: 16,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
              flexWrap: 'wrap',
              borderColor: 'var(--warning)',
              background: 'var(--warning-light)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5, fontWeight: 600, color: 'var(--warning)' }}>
              <ShieldAlert size={16} />
              <span>
                {outlets === FAILED ? 'Daftar outlet tidak dapat dimuat.' : 'Belum ada outlet spa. Buat outlet pertama untuk mulai memakai modul ini.'}
              </span>
            </div>
            {outlets === FAILED ? <button type="button" onClick={() => onRefreshOutlets?.()} className={btnSecondaryCls}>
              <RefreshCw size={14} /> Coba lagi
            </button> : canAddOutlet && <button type="button" onClick={() => setShowOutletModal(true)} className={btnPrimaryCls}>
              <Plus size={14} /> Buat outlet pertama
            </button>}
          </div>
        )}

        {children}
      </div>

      <SimpleModal
        open={showOutletModal}
        title="Tambah Outlet Spa & Wellnes"
        onClose={() => setShowOutletModal(false)}
      >
        <form onSubmit={handleCreateOutlet} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <FeedbackBanner error={modalErr} onClear={() => setModalErr(null)} />
          <div className="erp-form-row">
            <ErpField label="Kode Outlet *">
              <input
                required
                placeholder="OUTLET-JKT1"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className={inputCls}
              />
            </ErpField>
            <ErpField label="Nama Outlet *">
              <input
                required
                placeholder="Annathayu Kemang Flagship"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className={inputCls}
              />
            </ErpField>
          </div>
          <ErpField label="Alamat Outlet">
            <input
              placeholder="Jl. Kemang Raya No. 88"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className={inputCls}
            />
          </ErpField>
          <ErpField label="Merchant ID QRIS Outlet" hint="Dana QRIS dinamis wajib langsung masuk rekening outlet.">
            <input
              placeholder="QRIS-OUTLET-001"
              value={qrisId}
              onChange={(e) => setQrisId(e.target.value)}
              className={inputCls}
            />
          </ErpField>
          <div className="erp-modal-footer" style={{ margin: '8px -24px -24px', padding: '14px 24px' }}>
            <button type="button" onClick={() => setShowOutletModal(false)} className={btnSecondaryCls}>
              Batal
            </button>
            <button type="submit" disabled={saving} className={btnPrimaryCls}>
              <Save size={14} /> {saving ? 'Menyimpan...' : 'Simpan Outlet Baru'}
            </button>
          </div>
        </form>
      </SimpleModal>
    </div>
  );
}
