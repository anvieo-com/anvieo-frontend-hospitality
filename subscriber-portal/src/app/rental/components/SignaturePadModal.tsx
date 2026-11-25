'use client';

import React, { useRef, useState, useEffect } from 'react';
import { X, Eraser, Check, PenLine, AlertCircle, Loader2, ShieldCheck } from 'lucide-react';
import { dataApi as api } from '@/lib/dataApi';

interface SignaturePadModalProps {
  isOpen: boolean;
  onClose: () => void;
  contractId: string;
  contractNumber?: string;
  customerName?: string;
  onSuccess: (updatedContract: any) => void;
}

export default function SignaturePadModal({
  isOpen,
  onClose,
  contractId,
  contractNumber,
  customerName = '',
  onSuccess,
}: SignaturePadModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [hasDrawn, setHasDrawn] = useState(false);
  const [signerName, setSignerName] = useState(customerName);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setSignerName(customerName);
      setErrorMessage(null);
      setHasDrawn(false);
      setTimeout(() => {
        initCanvas();
      }, 60);
    }
  }, [isOpen, customerName]);

  const initCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;

    ctx.scale(dpr, dpr);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#0f172a';

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, rect.width, rect.height);
    setHasDrawn(false);
  };

  const getCoordinates = (
    e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>
  ): { x: number; y: number } | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();

    if ('touches' in e) {
      if (e.touches.length === 0) return null;
      return {
        x: e.touches[0].clientX - rect.left,
        y: e.touches[0].clientY - rect.top,
      };
    } else {
      return {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
      };
    }
  };

  const startDrawing = (
    e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>
  ) => {
    e.preventDefault();
    const coords = getCoordinates(e);
    if (!coords) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    setIsDrawing(true);
    setHasDrawn(true);
    ctx.beginPath();
    ctx.moveTo(coords.x, coords.y);
  };

  const draw = (
    e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>
  ) => {
    if (!isDrawing) return;
    e.preventDefault();

    const coords = getCoordinates(e);
    if (!coords) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.lineTo(coords.x, coords.y);
    ctx.stroke();
  };

  const stopDrawing = () => {
    setIsDrawing(false);
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, rect.width, rect.height);
    setHasDrawn(false);
    setErrorMessage(null);
  };

  const handleSaveSignature = async () => {
    if (!hasDrawn) {
      setErrorMessage('Silakan bubuhkan tanda tangan di area kanvas terlebih dahulu.');
      return;
    }

    if (!signerName.trim()) {
      setErrorMessage('Nama penandatangan harus diisi.');
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;

    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const signatureBase64 = canvas.toDataURL('image/png');
      const payload = {
        signature: signatureBase64,
        signed_name: signerName.trim(),
      };

      const res = await api.post(`/rental/contracts/${contractId}/sign`, payload);
      onSuccess(res?.data || res);
      onClose();
    } catch (err: any) {
      setErrorMessage(
        err?.message || 'Gagal menyimpan tanda tangan digital. Pastikan koneksi server aktif.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="erp-modal-overlay" onClick={onClose}>
      <div 
        className="erp-modal" 
        style={{ maxWidth: 520 }} 
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="erp-modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 36, height: 36, borderRadius: 8, background: 'rgba(37,99,235,0.1)', color: 'var(--brand, #2563eb)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <PenLine size={18} />
            </div>
            <div>
              <div className="erp-modal-title" style={{ fontSize: 15 }}>
                Tanda Tangan Digital Penyewa
              </div>
              <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>
                {contractNumber ? `Kontrak: ${contractNumber}` : 'Persetujuan Perjanjian Sewa'}
              </div>
            </div>
          </div>
          <button type="button" className="erp-modal-close" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        {/* Body */}
        <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {errorMessage && (
            <div className="chip chip-danger" style={{ padding: '8px 12px', borderRadius: 8, fontSize: 12, display: 'flex', alignItems: 'center', gap: 6 }}>
              <AlertCircle size={14} />
              <span>{errorMessage}</span>
            </div>
          )}

          <div className="erp-field">
            <label className="erp-label">
              Nama Lengkap Penandatangan (Sesuai KTP)
            </label>
            <input
              type="text"
              className="erp-input"
              value={signerName}
              onChange={(e) => setSignerName(e.target.value)}
              placeholder="Contoh: Bpk. Hendra Gunawan"
            />
          </div>

          <div className="erp-field">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
              <label className="erp-label">
                Goreskan Tanda Tangan di Bawah
              </label>
              <button
                type="button"
                onClick={clearCanvas}
                className="erp-btn erp-btn-secondary erp-btn-sm"
                style={{ height: 24, padding: '0 8px', fontSize: 11 }}
              >
                <Eraser size={12} />
                <span>Bersihkan</span>
              </button>
            </div>

            <div 
              style={{
                position: 'relative',
                width: '100%',
                height: 200,
                borderRadius: 8,
                border: '1px dashed var(--border)',
                background: '#ffffff',
                overflow: 'hidden',
                cursor: 'crosshair',
              }}
            >
              {!hasDrawn && (
                <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', pointerEvents: 'none', color: '#cbd5e1' }}>
                  <PenLine size={24} style={{ opacity: 0.5, marginBottom: 4 }} />
                  <span style={{ fontSize: 11 }}>Sentuh / Gunakan mouse untuk tanda tangan di sini</span>
                </div>
              )}

              <div style={{ position: 'absolute', bottom: 30, left: 24, right: 24, borderBottom: '1px dashed #e2e8f0', pointerEvents: 'none' }} />

              <canvas
                ref={canvasRef}
                onMouseDown={startDrawing}
                onMouseMove={draw}
                onMouseUp={stopDrawing}
                onMouseLeave={stopDrawing}
                onTouchStart={startDrawing}
                onTouchMove={draw}
                onTouchEnd={stopDrawing}
                style={{ width: '100%', height: '100%', display: 'block' }}
              />
            </div>
            <span className="erp-hint">Mendukung sentuhan layar HP, tablet, maupun trackpad/mouse komputer.</span>
          </div>

          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8, padding: 10, background: 'var(--surface-hover)', border: '1px solid var(--border)', borderRadius: 8, fontSize: 11, color: 'var(--text-sub)' }}>
            <ShieldCheck size={16} color="var(--brand)" style={{ flexShrink: 0, marginTop: 1 }} />
            <span>
              Dengan menandatangani secara digital, penyewa menyetujui seluruh syarat sewa fasilitas dan kewenangan penahanan jaminan deposit jika terjadi kerusakan.
            </span>
          </div>
        </div>

        {/* Footer */}
        <div className="erp-modal-footer">
          <button
            type="button"
            className="erp-btn erp-btn-secondary"
            onClick={onClose}
            disabled={isSubmitting}
          >
            Batal
          </button>
          <button
            type="button"
            className="erp-btn erp-btn-primary"
            onClick={handleSaveSignature}
            disabled={isSubmitting || !hasDrawn}
          >
            {isSubmitting ? <Loader2 size={14} className="erp-spin" /> : <Check size={14} />}
            <span>Simpan Tanda Tangan</span>
          </button>
        </div>
      </div>
    </div>
  );
}
