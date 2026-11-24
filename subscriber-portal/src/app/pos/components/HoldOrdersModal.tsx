'use client';

import React, { useState, useEffect } from 'react';
import { 
  X, Clock, ShoppingCart, Trash2, ArrowRight, 
  AlertTriangle, RefreshCw, Layers 
} from 'lucide-react';
import { dataApi as api } from '@/lib/dataApi';
import styles from '../pos.module.css';

export interface DraftOrderItem {
  id: string;
  draft_name?: string;
  customer_name?: string;
  subtotal: number;
  notes?: string;
  created_at?: string;
  items_count: number;
}

interface HoldOrdersModalProps {
  isOpen: boolean;
  onClose: () => void;
  warehouseId?: string;
  onRecallOrder: (draftData: any) => void;
  onDraftsUpdated?: () => void;
}

export default function HoldOrdersModal({
  isOpen,
  onClose,
  warehouseId,
  onRecallOrder,
  onDraftsUpdated,
}: HoldOrdersModalProps) {
  const [drafts, setDrafts] = useState<DraftOrderItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [recallingId, setRecallingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const formatRupiah = (val: number) => `Rp ${Number(val || 0).toLocaleString('id-ID')}`;

  const fetchDrafts = async () => {
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const endpoint = warehouseId ? `/pos/drafts?warehouse_id=${warehouseId}` : '/pos/drafts';
      const res = await api.get(endpoint);
      const list = res?.data || (Array.isArray(res) ? res : []);
      setDrafts(list);
    } catch (err: any) {
      setErrorMsg(err.message || 'Gagal memuat daftar pesanan ditahan');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchDrafts();
    }
  }, [isOpen, warehouseId]);

  if (!isOpen) return null;

  // Handle Recall
  const handleRecall = async (draftId: string) => {
    setRecallingId(draftId);
    setErrorMsg(null);
    try {
      const res = await api.post(`/pos/drafts/${draftId}/recall`);
      const draftData = res?.data || res;
      onRecallOrder(draftData);
      onDraftsUpdated?.();
      onClose();
    } catch (err: any) {
      setErrorMsg(err.message || 'Gagal mengambil kembali pesanan ditahan');
    } finally {
      setRecallingId(null);
    }
  };

  // Handle Delete / Discard
  const handleDelete = async (draftId: string) => {
    if (!window.confirm('Yakin ingin membatalkan dan menghapus antrian pesanan ini?')) {
      return;
    }
    setDeletingId(draftId);
    setErrorMsg(null);
    try {
      await api.delete(`/pos/drafts/${draftId}`);
      await fetchDrafts();
      onDraftsUpdated?.();
    } catch (err: any) {
      setErrorMsg(err.message || 'Gagal menghapus pesanan ditahan');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className={styles.modalBackdrop} onClick={onClose}>
      <div 
        className={styles.modalDialog} 
        style={{ maxWidth: '600px' }} 
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className={styles.modalHeader}>
          <div className={styles.modalTitle}>
            <Layers size={20} className="text-emerald-600" />
            <span>Antrian Pesanan Ditahan (Hold Orders)</span>
          </div>
          <button 
            type="button" 
            className={styles.navIconButton} 
            onClick={onClose}
            aria-label="Tutup daftar tahan"
          >
            <X size={18} />
          </button>
        </div>

        {/* Error notification */}
        {errorMsg && (
          <div style={{ margin: '12px 20px 0', padding: '10px 14px', borderRadius: '8px', backgroundColor: '#fef2f2', border: '1px solid #fecaca', color: '#b91c1c', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <AlertTriangle size={16} />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Modal Body */}
        <div className={styles.modalBody} style={{ minHeight: '260px' }}>
          {isLoading ? (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '200px', color: '#64748b', gap: '8px' }}>
              <RefreshCw size={24} className="animate-spin text-emerald-600" />
              <span style={{ fontSize: '13px' }}>Memuat daftar pesanan...</span>
            </div>
          ) : drafts.length === 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '200px', color: '#94a3b8', gap: '10px', textAlign: 'center' }}>
              <ShoppingCart size={36} strokeWidth={1.5} />
              <div>
                <p style={{ margin: 0, fontWeight: 600, color: '#475569', fontSize: '14px' }}>
                  Tidak Ada Pesanan Ditahan
                </p>
                <p style={{ margin: '4px 0 0', fontSize: '12px' }}>
                  Gunakan tombol "Tahan (F4)" di keranjang kasir jika pelanggan menunda pembayaran.
                </p>
              </div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {drafts.map((d) => (
                <div
                  key={d.id}
                  style={{
                    backgroundColor: '#ffffff',
                    border: '1px solid #e2e8f0',
                    borderRadius: '10px',
                    padding: '14px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '12px',
                    boxShadow: '0 1px 2px rgba(0,0,0,0.03)',
                  }}
                >
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span style={{ fontWeight: 700, fontSize: '14px', color: '#0f172a' }}>
                        {d.draft_name || d.customer_name || 'Pesanan Pelanggan'}
                      </span>
                      <span style={{ 
                        fontSize: '11px', 
                        backgroundColor: '#f1f5f9', 
                        padding: '2px 6px', 
                        borderRadius: '4px', 
                        color: '#475569', 
                        fontWeight: 600 
                      }}>
                        {d.items_count} item
                      </span>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginTop: '6px', fontSize: '12px', color: '#64748b' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <Clock size={13} />
                        <span>
                          {d.created_at ? new Date(d.created_at).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) : '-'}
                        </span>
                      </div>
                      {d.notes && <span>&bull; {d.notes}</span>}
                    </div>

                    <div style={{ marginTop: '6px', fontFamily: 'monospace', fontWeight: 700, fontSize: '15px', color: '#059669' }}>
                      {formatRupiah(d.subtotal)}
                    </div>
                  </div>

                  {/* Actions */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <button
                      type="button"
                      disabled={deletingId === d.id || recallingId === d.id}
                      onClick={() => handleDelete(d.id)}
                      style={{
                        padding: '8px',
                        border: '1px solid #fecaca',
                        borderRadius: '6px',
                        backgroundColor: '#fef2f2',
                        color: '#dc2626',
                        cursor: 'pointer',
                      }}
                      title="Hapus antrian"
                    >
                      <Trash2 size={16} />
                    </button>

                    <button
                      type="button"
                      disabled={recallingId === d.id}
                      onClick={() => handleRecall(d.id)}
                      className={styles.btnPrimaryEmerald}
                      style={{ padding: '8px 14px', fontSize: '13px' }}
                    >
                      {recallingId === d.id ? (
                        'Mengambil...'
                      ) : (
                        <>
                          <span>Buka Kasir</span>
                          <ArrowRight size={14} />
                        </>
                      )}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className={styles.modalFooter}>
          <button type="button" className={styles.btnSecondary} onClick={onClose}>
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
}
