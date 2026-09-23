'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { 
  Globe, Layers, Package, ShoppingBag, Wrench, ExternalLink, 
  CheckCircle2, AlertCircle, RefreshCw, Save, Ship, DollarSign, 
  Sliders, ArrowUpRight, Copy, Check, Eye
} from 'lucide-react';
import { api } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';
import StorefrontSlidePreview from '@/components/commerce/StorefrontSlidePreview';

export default function StorefrontOverviewPage() {
  const [store, setStore] = useState<any>(null);
  const [templates, setTemplates] = useState<any[]>([]);
  const [stats, setStats] = useState({ products: 0, orders: 0, keys: 0 });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);
  const [copiedKey, setCopiedKey] = useState(false);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);

  // Edit Store Settings state
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState<any>({
    store_name: '',
    store_tagline: '',
    business_type: 'export_import',
    base_currency: 'USD',
    incoterms_enabled: true,
    rfq_enabled: true,
    contact_email: '',
    contact_phone: '',
    contact_whatsapp: '',
    address_country: 'Indonesia',
    address_city: '',
    address_full: '',
    seo_title: '',
    seo_description: '',
  });

  const notify = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3500);
  };

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [storeRes, tplRes, prodRes, ordRes, keyRes] = await Promise.all([
        api.get('/commerce/store').catch(() => null),
        api.get('/commerce/templates').catch(() => []),
        api.get('/commerce/products').catch(() => []),
        api.get('/commerce/orders').catch(() => []),
        api.get('/commerce/developer/keys').catch(() => []),
      ]);

      if (storeRes) {
        setStore(storeRes);
        setFormData({
          store_name: storeRes.store_name || '',
          store_tagline: storeRes.store_tagline || '',
          business_type: storeRes.business_type || 'export_import',
          base_currency: storeRes.base_currency || 'USD',
          incoterms_enabled: storeRes.incoterms_enabled ?? true,
          rfq_enabled: storeRes.rfq_enabled ?? true,
          contact_email: storeRes.contact_email || '',
          contact_phone: storeRes.contact_phone || '',
          contact_whatsapp: storeRes.contact_whatsapp || '',
          address_country: storeRes.address_country || 'Indonesia',
          address_city: storeRes.address_city || '',
          address_full: storeRes.address_full || '',
          seo_title: storeRes.seo_title || '',
          seo_description: storeRes.seo_description || '',
        });
      }

      setTemplates(Array.isArray(tplRes) ? tplRes : []);
      setStats({
        products: Array.isArray(prodRes) ? prodRes.length : 0,
        orders: Array.isArray(ordRes) ? ordRes.length : 0,
        keys: Array.isArray(keyRes) ? keyRes.length : 0,
      });
    } catch (err: any) {
      notify(err?.message || 'Gagal memuat profil storefront', false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await api.put('/commerce/store', formData);
      setStore(updated);
      setIsEditing(false);
      notify('Pengaturan storefront berhasil disimpan!');
    } catch (err: any) {
      notify(err?.message || 'Gagal menyimpan pengaturan', false);
    } finally {
      setSaving(false);
    }
  };

  const activeTemplate = templates.find((t) => t.code === store?.template_code) || {
    name: store?.template_code || 'Export-Import B2B',
    category: 'Export-Import & Trade',
    thumbnail_url: 'https://images.unsplash.com/photo-1578575437130-527eed3abbec?w=800&auto=format&fit=crop&q=80',
    description: 'Template aktif toko ekspor impor',
    features: ['Incoterms FOB/CIF', 'Multi-currency', 'RFQ Inquiries'],
  };

  return (
    <div className="erp-page" style={{ height: '100%', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      <LoadingOverlay loading={loading} text="Memuat Storefront..." />

      {toast && (
        <div
          className={`erp-toast ${toast.ok ? 'success' : 'error'}`}
          style={{
            position: 'fixed',
            top: 24,
            right: 24,
            zIndex: 9999,
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '12px 18px',
            borderRadius: '8px',
            background: toast.ok ? '#10b981' : '#ef4444',
            color: '#fff',
            boxShadow: '0 4px 14px rgba(0,0,0,0.15)',
            fontWeight: 600,
            fontSize: '13px',
          }}
        >
          {toast.ok ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
          <span>{toast.msg}</span>
        </div>
      )}

      <div className="erp-scroll" style={{ flex: 1, overflowY: 'auto', padding: '24px', width: '100%' }}>
        <div style={{ maxWidth: '1400px', margin: '0 auto' }}>
          {/* TOPBAR HEADER */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <h1 style={{ fontSize: '24px', fontWeight: 800, margin: 0, color: 'var(--text-main, #0f172a)' }}>
              Storefront Overview
            </h1>
            <span style={{
              background: '#dcfce7',
              color: '#16a34a',
              fontSize: '11px',
              fontWeight: 700,
              padding: '2px 8px',
              borderRadius: '999px',
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
            }}>
              ● Online & Live
            </span>
          </div>
          <p style={{ fontSize: '13px', color: 'var(--text-faint, #64748b)', margin: '4px 0 0' }}>
            Kelola tampilan toko online ekspor-impor dan ritel domestik Anda
          </p>
        </div>

        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          <button
            onClick={() => setIsPreviewOpen(true)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              padding: '9px 18px',
              borderRadius: '8px',
              background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
              color: '#ffffff',
              fontSize: '13px',
              fontWeight: 700,
              border: 'none',
              cursor: 'pointer',
              boxShadow: '0 2px 10px rgba(16, 185, 129, 0.3)',
              transition: 'all 0.15s',
            }}
          >
            <Eye size={16} />
            <span>Live Preview Web (95% Slider)</span>
          </button>

          <Link
            href="/commerce/developer"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              padding: '9px 16px',
              borderRadius: '8px',
              background: '#0f172a',
              color: '#ffffff',
              fontSize: '13px',
              fontWeight: 600,
              textDecoration: 'none',
            }}
          >
            <Wrench size={15} />
            <span>Developer & Source Code</span>
          </Link>

          <Link
            href="/commerce/templates"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              padding: '9px 16px',
              borderRadius: '8px',
              background: '#2563eb',
              color: '#ffffff',
              fontSize: '13px',
              fontWeight: 600,
              textDecoration: 'none',
            }}
          >
            <Layers size={15} />
            <span>Ganti Template ({templates.length} Tersedia)</span>
          </Link>
        </div>
      </div>

      {/* QUICK STATS CARDS */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px', marginBottom: '24px' }}>
        <div style={{
          background: 'var(--bg-card, #ffffff)',
          border: '1px solid var(--border, #e2e8f0)',
          borderRadius: '12px',
          padding: '18px',
          boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: '#64748b', fontSize: '12px', fontWeight: 600 }}>
            <span>Katalog Produk</span>
            <Package size={16} color="#2563eb" />
          </div>
          <div style={{ fontSize: '26px', fontWeight: 800, margin: '8px 0 4px', color: '#0f172a' }}>{stats.products}</div>
          <Link href="/commerce/products" style={{ fontSize: '12px', color: '#2563eb', fontWeight: 600, textDecoration: 'none' }}>
            Kelola katalog & harga ekspor →
          </Link>
        </div>

        <div style={{
          background: 'var(--bg-card, #ffffff)',
          border: '1px solid var(--border, #e2e8f0)',
          borderRadius: '12px',
          padding: '18px',
          boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: '#64748b', fontSize: '12px', fontWeight: 600 }}>
            <span>Pesanan & RFQ Masuk</span>
            <ShoppingBag size={16} color="#16a34a" />
          </div>
          <div style={{ fontSize: '26px', fontWeight: 800, margin: '8px 0 4px', color: '#0f172a' }}>{stats.orders}</div>
          <Link href="/commerce/orders" style={{ fontSize: '12px', color: '#16a34a', fontWeight: 600, textDecoration: 'none' }}>
            Lihat pesanan & inquiry RFQ →
          </Link>
        </div>

        <div style={{
          background: 'var(--bg-card, #ffffff)',
          border: '1px solid var(--border, #e2e8f0)',
          borderRadius: '12px',
          padding: '18px',
          boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: '#64748b', fontSize: '12px', fontWeight: 600 }}>
            <span>Developer API Keys</span>
            <Wrench size={16} color="#d97706" />
          </div>
          <div style={{ fontSize: '26px', fontWeight: 800, margin: '8px 0 4px', color: '#0f172a' }}>{stats.keys}</div>
          <Link href="/commerce/developer" style={{ fontSize: '12px', color: '#d97706', fontWeight: 600, textDecoration: 'none' }}>
            Kelola token & download zip →
          </Link>
        </div>

        <div style={{
          background: 'var(--bg-card, #ffffff)',
          border: '1px solid var(--border, #e2e8f0)',
          borderRadius: '12px',
          padding: '18px',
          boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: '#64748b', fontSize: '12px', fontWeight: 600 }}>
            <span>Mata Uang Basis</span>
            <DollarSign size={16} color="#8b5cf6" />
          </div>
          <div style={{ fontSize: '26px', fontWeight: 800, margin: '8px 0 4px', color: '#0f172a' }}>{store?.base_currency || 'USD'}</div>
          <span style={{ fontSize: '12px', color: '#64748b' }}>
            {store?.supported_currencies?.join(', ') || 'USD, IDR, EUR'}
          </span>
        </div>
      </div>

      {/* MAIN CONTENT GRID */}
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(300px, 420px) 1fr', gap: '24px', alignItems: 'start' }}>
        {/* ACTIVE TEMPLATE SHOWCASE CARD */}
        <div style={{
          background: 'var(--bg-card, #ffffff)',
          border: '1px solid var(--border, #e2e8f0)',
          borderRadius: '14px',
          overflow: 'hidden',
          boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
        }}>
          <div style={{ position: 'relative', height: '180px', background: '#0f172a' }}>
            <img
              src={activeTemplate.thumbnail_url || 'https://images.unsplash.com/photo-1578575437130-527eed3abbec?w=800&auto=format&fit=crop&q=80'}
              alt={activeTemplate.name}
              style={{ width: '100%', height: '100%', objectFit: 'cover', opacity: 0.8 }}
            />
            <div style={{
              position: 'absolute',
              top: '12px',
              left: '12px',
              background: '#2563eb',
              color: '#ffffff',
              padding: '4px 10px',
              borderRadius: '6px',
              fontSize: '11px',
              fontWeight: 700,
            }}>
              TEMPLATE AKTIF TENANT
            </div>
            <div style={{
              position: 'absolute',
              bottom: '12px',
              left: '12px',
              right: '12px',
              color: '#ffffff',
              textShadow: '0 2px 4px rgba(0,0,0,0.8)',
            }}>
              <div style={{ fontSize: '18px', fontWeight: 800 }}>{activeTemplate.name}</div>
              <div style={{ fontSize: '12px', opacity: 0.9 }}>{activeTemplate.category}</div>
            </div>
          </div>

          <div style={{ padding: '20px' }}>
            <p style={{ fontSize: '13px', color: '#64748b', lineHeight: 1.5, marginBottom: '16px' }}>
              {activeTemplate.description}
            </p>

            <div style={{ marginBottom: '18px' }}>
              <div style={{ fontSize: '12px', fontWeight: 700, color: '#0f172a', marginBottom: '8px' }}>Fitur Bawaan:</div>
              <div style={{ display: 'grid', gap: '6px' }}>
                {(activeTemplate.features || []).map((f: string, i: number) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', color: '#334155' }}>
                    <CheckCircle2 size={14} color="#10b981" />
                    <span>{f}</span>
                  </div>
                ))}
              </div>
            </div>

            <button
              onClick={() => setIsPreviewOpen(true)}
              style={{
                width: '100%',
                marginBottom: '12px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                color: '#ffffff',
                border: 'none',
                padding: '11px',
                borderRadius: '8px',
                fontSize: '13px',
                fontWeight: 700,
                cursor: 'pointer',
                boxShadow: '0 2px 8px rgba(16, 185, 129, 0.25)',
              }}
            >
              <Eye size={16} />
              <span>Buka Live Web Preview (Slider 95%)</span>
            </button>

            <div style={{ borderTop: '1px solid #e2e8f0', paddingTop: '16px', display: 'flex', gap: '8px' }}>
              <Link
                href="/commerce/templates"
                style={{
                  flex: 1,
                  textAlign: 'center',
                  background: '#f1f5f9',
                  color: '#0f172a',
                  border: 'none',
                  padding: '10px',
                  borderRadius: '8px',
                  fontSize: '12px',
                  fontWeight: 700,
                  textDecoration: 'none',
                }}
              >
                Ganti Template
              </Link>

              <Link
                href="/commerce/developer"
                style={{
                  flex: 1,
                  textAlign: 'center',
                  background: '#0f172a',
                  color: '#ffffff',
                  border: 'none',
                  padding: '10px',
                  borderRadius: '8px',
                  fontSize: '12px',
                  fontWeight: 700,
                  textDecoration: 'none',
                }}
              >
                Download Source
              </Link>
            </div>
          </div>
        </div>

        {/* STORE PROFILE & TRADING PREFERENCES */}
        <div style={{
          background: 'var(--bg-card, #ffffff)',
          border: '1px solid var(--border, #e2e8f0)',
          borderRadius: '14px',
          padding: '24px',
          boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
            <div>
              <h2 style={{ fontSize: '16px', fontWeight: 800, margin: 0, color: '#0f172a' }}>
                Profil Toko & Ketentuan Perdagangan
              </h2>
              <p style={{ fontSize: '12px', color: '#64748b', margin: '2px 0 0' }}>
                Data ini tersimpan di skema tenant Anda dan langsung tampil pada web storefront
              </p>
            </div>
            <button
              onClick={() => setIsEditing(!isEditing)}
              style={{
                background: isEditing ? '#f1f5f9' : '#2563eb',
                color: isEditing ? '#0f172a' : '#ffffff',
                border: 'none',
                padding: '7px 14px',
                borderRadius: '6px',
                fontSize: '12px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              {isEditing ? 'Batal' : 'Edit Pengaturan'}
            </button>
          </div>

          {isEditing ? (
            <form onSubmit={handleSaveSettings} style={{ display: 'grid', gap: '16px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                <div>
                  <label style={{ fontSize: '12px', fontWeight: 600, color: '#334155' }}>Nama Toko / Storefront *</label>
                  <input
                    required
                    type="text"
                    value={formData.store_name}
                    onChange={(e) => setFormData({ ...formData, store_name: e.target.value })}
                    style={{
                      width: '100%',
                      padding: '8px 12px',
                      borderRadius: '8px',
                      border: '1px solid #cbd5e1',
                      marginTop: '4px',
                      fontSize: '13px',
                    }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '12px', fontWeight: 600, color: '#334155' }}>Tagline / Slogan</label>
                  <input
                    type="text"
                    value={formData.store_tagline}
                    onChange={(e) => setFormData({ ...formData, store_tagline: e.target.value })}
                    style={{
                      width: '100%',
                      padding: '8px 12px',
                      borderRadius: '8px',
                      border: '1px solid #cbd5e1',
                      marginTop: '4px',
                      fontSize: '13px',
                    }}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                <div>
                  <label style={{ fontSize: '12px', fontWeight: 600, color: '#334155' }}>Jenis Perdagangan</label>
                  <select
                    value={formData.business_type}
                    onChange={(e) => setFormData({ ...formData, business_type: e.target.value })}
                    style={{
                      width: '100%',
                      padding: '8px 12px',
                      borderRadius: '8px',
                      border: '1px solid #cbd5e1',
                      marginTop: '4px',
                      fontSize: '13px',
                    }}
                  >
                    <option value="export_import">Ekspor-Impor & Global Trade</option>
                    <option value="domestic">Domestik Retail & D2C</option>
                    <option value="b2b_wholesale">B2B Wholesale & Manufaktur</option>
                  </select>
                </div>

                <div>
                  <label style={{ fontSize: '12px', fontWeight: 600, color: '#334155' }}>Mata Uang Utama</label>
                  <select
                    value={formData.base_currency}
                    onChange={(e) => setFormData({ ...formData, base_currency: e.target.value })}
                    style={{
                      width: '100%',
                      padding: '8px 12px',
                      borderRadius: '8px',
                      border: '1px solid #cbd5e1',
                      marginTop: '4px',
                      fontSize: '13px',
                    }}
                  >
                    <option value="USD">USD ($) - Disarankan untuk Ekspor</option>
                    <option value="IDR">IDR (Rp) - Disarankan untuk Domestik</option>
                    <option value="EUR">EUR (€)</option>
                    <option value="CNY">CNY (¥)</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '10px' }}>
                  <input
                    type="checkbox"
                    id="incoterms_cb"
                    checked={formData.incoterms_enabled}
                    onChange={(e) => setFormData({ ...formData, incoterms_enabled: e.target.checked })}
                  />
                  <label htmlFor="incoterms_cb" style={{ fontSize: '13px', fontWeight: 600 }}>
                    Aktifkan Incoterms (FOB, CIF, EXW)
                  </label>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '10px' }}>
                  <input
                    type="checkbox"
                    id="rfq_cb"
                    checked={formData.rfq_enabled}
                    onChange={(e) => setFormData({ ...formData, rfq_enabled: e.target.checked })}
                  />
                  <label htmlFor="rfq_cb" style={{ fontSize: '13px', fontWeight: 600 }}>
                    Aktifkan Formulir RFQ (Request for Quotation)
                  </label>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '14px' }}>
                <div>
                  <label style={{ fontSize: '12px', fontWeight: 600 }}>Email Kontak</label>
                  <input
                    type="email"
                    value={formData.contact_email}
                    onChange={(e) => setFormData({ ...formData, contact_email: e.target.value })}
                    placeholder="sales@company.com"
                    style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', marginTop: '4px' }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '12px', fontWeight: 600 }}>No. Telepon</label>
                  <input
                    type="text"
                    value={formData.contact_phone}
                    onChange={(e) => setFormData({ ...formData, contact_phone: e.target.value })}
                    placeholder="+62 21 890123"
                    style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', marginTop: '4px' }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '12px', fontWeight: 600 }}>WhatsApp Resmi</label>
                  <input
                    type="text"
                    value={formData.contact_whatsapp}
                    onChange={(e) => setFormData({ ...formData, contact_whatsapp: e.target.value })}
                    placeholder="+62 812 3456 7890"
                    style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', marginTop: '4px' }}
                  />
                </div>
              </div>

              <div>
                <label style={{ fontSize: '12px', fontWeight: 600 }}>Alamat Gudang / Kantor Ekspor</label>
                <textarea
                  rows={2}
                  value={formData.address_full}
                  onChange={(e) => setFormData({ ...formData, address_full: e.target.value })}
                  placeholder="Kawasan Industri & Pergudangan Marunda Center, Jakarta Utara..."
                  style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', marginTop: '4px' }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  style={{ padding: '8px 16px', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#ffffff', cursor: 'pointer' }}
                >
                  Batal
                </button>
                <button
                  disabled={saving}
                  type="submit"
                  style={{
                    padding: '8px 20px',
                    borderRadius: '8px',
                    border: 'none',
                    background: '#2563eb',
                    color: '#ffffff',
                    fontWeight: 700,
                    cursor: saving ? 'not-allowed' : 'pointer',
                  }}
                >
                  {saving ? 'Menyimpan...' : 'Simpan Perubahan'}
                </button>
              </div>
            </form>
          ) : (
            <div style={{ display: 'grid', gap: '14px', fontSize: '13px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '180px 1fr', paddingBottom: '10px', borderBottom: '1px solid #f1f5f9' }}>
                <span style={{ color: '#64748b' }}>Nama Storefront:</span>
                <span style={{ fontWeight: 700, color: '#0f172a' }}>{store?.store_name}</span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '180px 1fr', paddingBottom: '10px', borderBottom: '1px solid #f1f5f9' }}>
                <span style={{ color: '#64748b' }}>Tagline / Deskripsi:</span>
                <span>{store?.store_tagline || '-'}</span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '180px 1fr', paddingBottom: '10px', borderBottom: '1px solid #f1f5f9' }}>
                <span style={{ color: '#64748b' }}>Jenis Bisnis:</span>
                <span style={{ fontWeight: 600 }}>
                  {store?.business_type === 'export_import' ? '🚢 Ekspor-Impor & Global Trade' : '🛍️ Domestik Retail'}
                </span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '180px 1fr', paddingBottom: '10px', borderBottom: '1px solid #f1f5f9' }}>
                <span style={{ color: '#64748b' }}>Incoterms Trade Terms:</span>
                <span style={{ fontWeight: 600, color: store?.incoterms_enabled ? '#16a34a' : '#64748b' }}>
                  {store?.incoterms_enabled ? 'Aktif (FOB, CIF, EXW, CFR)' : 'Tidak Aktif'}
                </span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '180px 1fr', paddingBottom: '10px', borderBottom: '1px solid #f1f5f9' }}>
                <span style={{ color: '#64748b' }}>Sistem RFQ Penawaran:</span>
                <span style={{ fontWeight: 600, color: store?.rfq_enabled ? '#16a34a' : '#64748b' }}>
                  {store?.rfq_enabled ? 'Aktif (Menerima Inquiry Kontainer & Tender)' : 'Tidak Aktif'}
                </span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '180px 1fr' }}>
                <span style={{ color: '#64748b' }}>Kontak & WhatsApp:</span>
                <span>{store?.contact_whatsapp || store?.contact_phone || 'Belum diatur'} • {store?.contact_email || '-'}</span>
              </div>
            </div>
          )}
        </div>
      </div>
        </div>
      </div>

      {/* 95% SLIDE-OVER WEB PREVIEW */}
      <StorefrontSlidePreview
        isOpen={isPreviewOpen}
        onClose={() => setIsPreviewOpen(false)}
        initialTemplateCode={store?.template_code || 'export-import-b2b'}
        storeData={store}
        onTemplateApplied={(newCode) => {
          fetchData();
          notify(`Template berhasil diganti menjadi ${newCode}!`);
        }}
      />
    </div>
  );
}
