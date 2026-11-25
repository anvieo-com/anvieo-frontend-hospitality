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

  // Synchronize signer name when modal opens
  useEffect(() => {
    if (isOpen) {
      setSignerName(customerName);
      setErrorMessage(null);
      setHasDrawn(false);
      // Wait for DOM paint then initialize canvas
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

    // Support High-DPI screens
    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;

    ctx.scale(dpr, dpr);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#0f172a'; // Crisp Navy/Slate ink

    // Fill white paper background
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
      // Export as Base64 PNG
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-xs animate-in fade-in duration-150">
      <div 
        className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-400">
              <PenLine size={18} />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white leading-tight">
                Tanda Tangan Digital Penyewa
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {contractNumber ? `Kontrak: ${contractNumber}` : 'Persetujuan Perjanjian Sewa'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-800 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Form Body */}
        <div className="p-6 space-y-4">
          {errorMessage && (
            <div className="flex items-center gap-2 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-400 text-xs">
              <AlertCircle size={16} className="shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Signer Full Name */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Nama Lengkap Penandatangan (Sesuai KTP)
            </label>
            <input
              type="text"
              value={signerName}
              onChange={(e) => setSignerName(e.target.value)}
              placeholder="Contoh: Bpk. Hendra Gunawan"
              className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          {/* Canvas Signature Pad Container */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Goreskan Tanda Tangan di Kolom Bawah
              </label>
              <button
                type="button"
                onClick={clearCanvas}
                className="flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400 transition-colors"
              >
                <Eraser size={13} />
                <span>Bersihkan Kanvas</span>
              </button>
            </div>

            <div className="relative w-full h-52 rounded-xl border-2 border-dashed border-slate-300 dark:border-slate-600 bg-white overflow-hidden shadow-inner cursor-crosshair">
              {/* Watermark text when canvas is pristine */}
              {!hasDrawn && (
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-slate-300 select-none">
                  <PenLine size={24} className="mb-1 opacity-40" />
                  <span className="text-xs font-medium">Sentuh / Gunakan mouse untuk tanda tangan di sini</span>
                </div>
              )}

              {/* Dotted Signing Base Line */}
              <div className="absolute bottom-8 left-8 right-8 border-b border-dashed border-slate-200 pointer-events-none" />

              <canvas
                ref={canvasRef}
                onMouseDown={startDrawing}
                onMouseMove={draw}
                onMouseUp={stopDrawing}
                onMouseLeave={stopDrawing}
                onTouchStart={startDrawing}
                onTouchMove={draw}
                onTouchEnd={stopDrawing}
                className="relative z-10 w-full h-full block"
              />
            </div>
            <p className="text-[10px] text-slate-400 dark:text-slate-500">
              Mendukung sentuhan layar HP, tablet, maupun trackpad/mouse komputer.
            </p>
          </div>

          {/* Legal Compliance Disclaimer */}
          <div className="flex items-start gap-2.5 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 text-[11px] text-slate-600 dark:text-slate-400">
            <ShieldCheck size={16} className="text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
            <span>
              Dengan menandatangani secara digital, penyewa menyetujui seluruh syarat sewa, pemeliharaan unit, dan kewenangan penahanan jaminan deposit jika terjadi kerusakan.
            </span>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 rounded-xl transition-colors"
          >
            Batal
          </button>

          <button
            type="button"
            onClick={handleSaveSignature}
            disabled={isSubmitting || !hasDrawn}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSubmitting ? (
              <>
                <Loader2 size={14} className="animate-spin" />
                <span>Menyimpan...</span>
              </>
            ) : (
              <>
                <Check size={14} />
                <span>Simpan Tanda Tangan</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
