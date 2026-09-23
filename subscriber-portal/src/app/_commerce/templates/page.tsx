'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { 
  Layers, CheckCircle2, AlertCircle, Eye, ArrowRight, Check, 
  Sparkles, Globe, Ship, ShieldCheck, X, RefreshCw
} from 'lucide-react';
import { api } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';
import StorefrontSlidePreview from '@/components/commerce/StorefrontSlidePreview';

export default function TemplateShowcasePage() {
  const [templates, setTemplates] = useState<any[]>([]);
  const [currentStore, setCurrentStore] = useState<any>(null);
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [loading, setLoading] = useState(true);
  const [selectingCode, setSelectingCode] = useState<string | null>(null);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);
  const [isSlidePreviewOpen, setIsSlidePreviewOpen] = useState(false);
  const [previewTemplateCode, setPreviewTemplateCode] = useState('export-import-b2b');

  const notify = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3500);
  };

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [tplRes, storeRes] = await Promise.all([
        api.get('/commerce/templates'),
        api.get('/commerce/store'),
      ]);
      setTemplates(Array.isArray(tplRes) ? tplRes : []);
      setCurrentStore(storeRes);
    } catch (err: any) {
      notify(err?.message || 'Gagal memuat daftar template', false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleSelectTemplate = async (templateCode: string) => {
    setSelectingCode(templateCode);
    try {
      const updatedStore = await api.post('/commerce/store/choose-template', {
        template_code: templateCode,
        apply_default_theme: true,
      });
      setCurrentStore(updatedStore);
      notify(`Berhasil! Template '${templateCode}' telah diaktifkan untuk storefront Anda.`);
    } catch (err: any) {
      notify(err?.message || 'Gagal memilih template', false);
    } finally {
      setSelectingCode(null);
    }
  };

  const categories = [
    { id: 'all', label: 'Semua Template (6)' },
    { id: 'Export-Import & B2B', label: 'Ekspor-Impor & Global Trade' },
    { id: 'General & Retail', label: 'Basic & Retail Umum' },
    { id: 'Domestic Retail', label: 'Domestik D2C' },
    { id: 'Industrial & Machinery', label: 'Mesin Industri' },
    { id: 'Agriculture & FMCG', label: 'Agro & Komoditas' },
    { id: 'Luxury & Fashion', label: 'Luxury & Heritage' },
  ];

  const filteredTemplates = templates.filter((tpl) => {
    if (activeCategory === 'all') return true;
    return tpl.category === activeCategory;
  });

  return (
    <div className="erp-page" style={{ height: '100%', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      <LoadingOverlay loading={loading} text="Memuat Galeri Template..." />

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
          {/* HEADER */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Layers size={22} color="#2563eb" />
            <h1 style={{ fontSize: '24px', fontWeight: 800, margin: 0, color: 'var(--text-main, #0f172a)' }}>
              Template Showcase & Selection
            </h1>
          </div>
          <p style={{ fontSize: '13px', color: 'var(--text-faint, #64748b)', margin: '4px 0 0' }}>
            Template disimpan di skema <strong>public</strong> milik admin. Pilih template untuk diterapkan ke skema tenant Anda.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          <button
            onClick={() => {
              setPreviewTemplateCode(currentStore?.template_code || 'export-import-b2b');
              setIsSlidePreviewOpen(true);
            }}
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
            <span>Live Web Preview (95% Slider)</span>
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
            <span>Buka Developer Page</span>
            <ArrowRight size={14} />
          </Link>
        </div>
      </div>

      {/* CATEGORY FILTER TABS */}
      <div style={{
        display: 'flex',
        gap: '8px',
        overflowX: 'auto',
        paddingBottom: '12px',
        marginBottom: '24px',
      }}>
        {categories.map((c) => (
          <button
            key={c.id}
            onClick={() => setActiveCategory(c.id)}
            style={{
              padding: '8px 16px',
              borderRadius: '999px',
              border: 'none',
              background: activeCategory === c.id ? '#2563eb' : '#f1f5f9',
              color: activeCategory === c.id ? '#ffffff' : '#334155',
              fontSize: '13px',
              fontWeight: 600,
              cursor: 'pointer',
              whiteSpace: 'nowrap',
              transition: 'all 0.2s',
            }}
          >
            {c.label}
          </button>
        ))}
      </div>

      {/* TEMPLATE CARDS GRID */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(360px, 1fr))',
        gap: '24px',
      }}>
        {filteredTemplates.map((tpl) => {
          const isSelected = currentStore?.template_code === tpl.code;
          const isProcessing = selectingCode === tpl.code;

          return (
            <div
              key={tpl.code}
              style={{
                background: 'var(--bg-card, #ffffff)',
                border: isSelected ? '2px solid #2563eb' : '1px solid var(--border, #e2e8f0)',
                borderRadius: '16px',
                overflow: 'hidden',
                display: 'flex',
                flexDirection: 'column',
                boxShadow: isSelected ? '0 8px 24px rgba(37, 99, 235, 0.12)' : '0 2px 8px rgba(0,0,0,0.04)',
                position: 'relative',
                transition: 'all 0.2s ease',
              }}
            >
              {/* Active Badge */}
              {isSelected && (
                <div style={{
                  position: 'absolute',
                  top: '14px',
                  right: '14px',
                  zIndex: 10,
                  background: '#16a34a',
                  color: '#ffffff',
                  padding: '4px 12px',
                  borderRadius: '999px',
                  fontSize: '11px',
                  fontWeight: 800,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.2)',
                }}>
                  <Check size={13} />
                  <span>SEDANG AKTIF</span>
                </div>
              )}

              {/* Thumbnail */}
              <div
                onClick={() => {
                  setPreviewTemplateCode(tpl.code);
                  setIsSlidePreviewOpen(true);
                }}
                style={{ height: '210px', position: 'relative', background: '#0f172a', cursor: 'pointer' }}
                title="Klik untuk membuka Live Web Preview (Slider 95%)"
              >
                <img
                  src={tpl.thumbnail_url}
                  alt={tpl.name}
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
                <div style={{
                  position: 'absolute',
                  top: '12px',
                  left: '12px',
                  background: 'rgba(15, 23, 42, 0.9)',
                  color: '#38bdf8',
                  padding: '3px 9px',
                  borderRadius: '6px',
                  fontSize: '11px',
                  fontWeight: 800,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                  backdropFilter: 'blur(4px)',
                }}>
                  <Eye size={12} />
                  <span>Preview 95%</span>
                </div>
                <div style={{
                  position: 'absolute',
                  bottom: '12px',
                  left: '12px',
                  background: 'rgba(15, 23, 42, 0.85)',
                  color: '#ffffff',
                  padding: '3px 10px',
                  borderRadius: '6px',
                  fontSize: '11px',
                  fontWeight: 700,
                  backdropFilter: 'blur(4px)',
                }}>
                  {tpl.category}
                </div>
              </div>

              {/* Body */}
              <div style={{ padding: '20px', flex: 1, display: 'flex', flexDirection: 'column' }}>
                <h3
                  onClick={() => {
                    setPreviewTemplateCode(tpl.code);
                    setIsSlidePreviewOpen(true);
                  }}
                  style={{ fontSize: '18px', fontWeight: 800, marginBottom: '8px', color: '#0f172a', cursor: 'pointer' }}
                  title="Klik untuk preview template ini"
                >
                  {tpl.name}
                </h3>

                <p style={{ fontSize: '13px', color: '#64748b', lineHeight: 1.5, marginBottom: '16px', flex: 1 }}>
                  {tpl.description}
                </p>

                {/* Features List */}
                <div style={{ marginBottom: '20px', display: 'grid', gap: '6px' }}>
                  {(tpl.features || []).slice(0, 4).map((f: string, i: number) => (
                    <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: '#334155' }}>
                      <CheckCircle2 size={13} color="#2563eb" />
                      <span>{f}</span>
                    </div>
                  ))}
                </div>

                {/* Action Buttons */}
                <div style={{ display: 'grid', gridTemplateColumns: '130px 1fr', gap: '10px' }}>
                  <button
                    onClick={() => {
                      setPreviewTemplateCode(tpl.code);
                      setIsSlidePreviewOpen(true);
                    }}
                    style={{
                      background: '#eff6ff',
                      color: '#1d4ed8',
                      border: '1px solid #bfdbfe',
                      padding: '10px',
                      borderRadius: '8px',
                      fontSize: '12px',
                      fontWeight: 700,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '6px',
                      transition: 'all 0.15s',
                    }}
                    title="Buka live web preview slider 95%"
                  >
                    <Eye size={14} />
                    <span>Preview 95%</span>
                  </button>

                  <button
                    disabled={isSelected || isProcessing}
                    onClick={() => handleSelectTemplate(tpl.code)}
                    style={{
                      background: isSelected ? '#e2e8f0' : '#2563eb',
                      color: isSelected ? '#64748b' : '#ffffff',
                      border: 'none',
                      padding: '10px',
                      borderRadius: '8px',
                      fontSize: '13px',
                      fontWeight: 700,
                      cursor: isSelected || isProcessing ? 'default' : 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '6px',
                    }}
                  >
                    {isProcessing ? (
                      <span>Mengaktifkan...</span>
                    ) : isSelected ? (
                      <>
                        <Check size={16} />
                        <span>Template Aktif</span>
                      </>
                    ) : (
                      <>
                        <Sparkles size={14} />
                        <span>Pilih Template Ini</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
        </div>
      </div>

      {/* 95% SLIDE-OVER WEB PREVIEW */}
      <StorefrontSlidePreview
        isOpen={isSlidePreviewOpen}
        onClose={() => setIsSlidePreviewOpen(false)}
        initialTemplateCode={previewTemplateCode}
        storeData={currentStore}
        onTemplateApplied={(newCode) => {
          fetchData();
          notify(`Template berhasil diganti menjadi ${newCode}!`);
        }}
      />
    </div>
  );
}
