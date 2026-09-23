"use client";

import { Loader2 } from "lucide-react";

/**
 * Standar loader seluruh aplikasi (semua modul & halaman).
 *
 * Desain: kotak modal di tengah layar/kontainer — spinner di KIRI,
 * teks keterangan di KANAN. Backdrop semi-transparan yang memblokir
 * seluruh interaksi sehingga proses loading tidak terinterupsi.
 *
 * Warna memakai CSS variables (--surface/--border/--brand/--text-main)
 * sehingga otomatis konsisten pada light & dark mode.
 */
interface LoadingOverlayProps {
  loading?: boolean;
  text?: string;
  fullScreen?: boolean;
  className?: string;
}

export default function LoadingOverlay({
  loading = true,
  text = "Memuat data...",
  fullScreen = false,
  className = "",
}: LoadingOverlayProps) {
  if (!loading) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className={`${
        fullScreen ? "fixed inset-0 z-[9999]" : "absolute inset-0 z-40"
      } flex items-center justify-center ${className}`}
      style={{
        background: "rgba(15, 23, 42, 0.45)",
        backdropFilter: "blur(3px)",
        WebkitBackdropFilter: "blur(3px)",
      }}
    >
      <div
        className="flex items-center gap-5 rounded-2xl"
        style={{
          background: "var(--surface)",
          border: "1px solid var(--border)",
          boxShadow:
            "0 24px 48px -12px rgba(0, 0, 0, 0.35), 0 4px 16px -4px rgba(0, 0, 0, 0.15)",
          minWidth: "340px",
          padding: "28px 36px",
        }}
      >
        <div
          style={{
            width: "56px",
            height: "56px",
            borderRadius: "16px",
            background: "var(--brand-light)",
            border: "1px solid var(--brand-muted)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
          }}
        >
          <Loader2
            className="h-8 w-8 animate-spin"
            size={32}
            strokeWidth={2.5}
            style={{ color: "var(--brand)" }}
          />
        </div>
        <div className="flex flex-col gap-1">
          <span
            className="text-[15px] font-bold whitespace-nowrap tracking-tight"
            style={{ color: "var(--text-main)" }}
          >
            {text}
          </span>
          <span
            className="text-xs font-medium"
            style={{ color: "var(--text-sub)" }}
          >
            Mohon tunggu sebentar...
          </span>
        </div>
      </div>
    </div>
  );
}
