'use client';

import { createPortal } from 'react-dom';
import type { HotelIdentity } from '@/lib/hotelIdentity';
import React, { useEffect } from 'react';
import { X, Printer, Building2 } from 'lucide-react';
import { hotelContactLine, hotelTitle, useHotelIdentity } from '@/lib/hotelIdentity';

/**
 * Preview + cetak Registration Card / Reservation Voucher.
 *
 * Menggantikan `window.print()` polos yang tidak mem-print apa pun juga —
 * markup sebelumnya tidak memiliki area cetak khusus, sehingga browser mencetak
 * seluruh halaman (termasuk timeline) dan menghasilkan dokumen tidak berguna.
 *
 * Semua elemen di dalam `.rc-print-area` dicetak; sisanya disembunyikan saat print
 * lewat aturan global di bawah.
 */
export interface ReservationPrintData {
  reservationNo?: string;
  voucherNo?: string;
  guestName: string;
  guestPhone?: string;
  roomNumber: string;
  roomTypeName?: string;
  checkInDate: string;
  checkOutDate: string;
  nights?: number;
  adults?: number;
  children?: number;
  bookingSource?: string;
  status?: string;
  nightlyRate?: number;
  grandTotal?: number;
  depositAmount?: number;
  specialRequests?: string;
  arrivalTime?: string;
  departureTime?: string;
  folioNo?: string;
  showRate?: boolean;
  postedBalance?: number;
  saved?: boolean;
}

interface ReservationPrintPreviewProps {
  open: boolean;
  data: ReservationPrintData | null;
  onClose: () => void;
  onPrinted?: () => void;
  hotelIdentity?: HotelIdentity;
}

const fmt = (n: number | string | undefined | null) =>
  new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0 }).format(Number(n || 0));

const fmtDateIndo = (iso?: string) => {
  if (!iso) return '-';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
};

const fmtDateTimeIndo = (iso?: string) => {
  if (!iso) return '-';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  return d.toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const nightsBetween = (a?: string, b?: string) => {
  if (!a || !b) return 0;
  const d1 = new Date(a);
  const d2 = new Date(b);
  if (Number.isNaN(d1.getTime()) || Number.isNaN(d2.getTime())) return 0;
  return Math.max(1, Math.round((d2.getTime() - d1.getTime()) / 86400000));
};

const Field: React.FC<{ label: string; value: React.ReactNode; span?: number }> = ({ label, value, span }) => (
  <div style={{ gridColumn: span ? `span ${span}` : 'span 1', minWidth: 0 }}>
    <div style={{ fontSize: 8, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: 0.4 }}>
      {label}
    </div>
    <div style={{ fontSize: 11, fontWeight: 600, color: '#0f172a', marginTop: 2, wordBreak: 'break-word' }}>
      {value || '-'}
    </div>
  </div>
);

export default function ReservationPrintPreview({ open, data, onClose, onPrinted, hotelIdentity }: ReservationPrintPreviewProps) {
  const configuredHotel = useHotelIdentity();
  const hotel = hotelIdentity || configuredHotel;
  // Tandai body saat print agar aturan @media print di globals.css aktif scoped
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.body.classList.add('rc-print-open');
    return () => {
      document.body.style.overflow = prevOverflow;
      document.body.classList.remove('rc-print-open');
    };
  }, [open]);

  // Escape untuk menutup
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open || !data) return null;

  const nights = data.nights && data.nights > 0 ? data.nights : nightsBetween(data.checkInDate, data.checkOutDate);
  const nightly = Number(data.nightlyRate || 0);
  const total = Number(data.grandTotal || 0);
  const deposit = Number(data.depositAmount || 0);
  const balance = data.postedBalance ?? total - deposit;

  if (typeof document === "undefined") return null;
  return createPortal(
    <div className="reservation-print-root">
      <style dangerouslySetInnerHTML={{ __html: `
        @media print {
          @page {
            size: A4 portrait;
            margin: 12mm;
          }
          body.rc-print-open > :not(.reservation-print-root) {display:none!important}
          body.rc-print-open .reservation-print-root, body.rc-print-open .reservation-print-overlay,
          body.rc-print-open .reservation-print-shell, body.rc-print-open .reservation-print-scroll {
            display:block!important;position:static!important;width:auto!important;height:auto!important;max-height:none!important;
            overflow:visible!important;background:white!important;padding:0!important;border:0!important;box-shadow:none!important;backdrop-filter:none!important;
          }
          body.rc-print-open .rc-print-area {position:static!important;width:auto!important;max-width:none!important}
        }
        @keyframes reservation-print-slide {from{transform:translateX(100%)}to{transform:translateX(0)}}
        @media(max-width:720px){.reservation-print-shell{width:100vw!important}}
      `}} />
      <div className="reservation-print-overlay"
        style={{
          position: 'fixed',
        inset: 0,
        background: 'rgba(15, 23, 42, 0.7)',
        backdropFilter: 'blur(4px)',
        zIndex: 11000,
        display: 'flex',
        alignItems: 'stretch',
        justifyContent: 'flex-end',
      }}
      onClick={onClose}
    >
      <div
        className="reservation-print-shell"
        role="dialog"
        aria-modal="true"
        aria-label="Pratinjau Cetak Registration Card"
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '90vw',
          maxWidth: '100%',
          height: '100vh',
          animation: 'reservation-print-slide .22s ease-out',
          display: 'flex',
          flexDirection: 'column',
          background: 'var(--surface)',
          border: '1px solid var(--border)',
          borderRadius: 0,
          boxShadow: '0 24px 60px rgba(0,0,0,0.4)',
          overflow: 'hidden',
        }}
      >
        {/* Toolbar — tidak ikut dicetak */}
        <div
          className="rc-no-print"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            padding: '14px 18px',
            borderBottom: '1px solid var(--border)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Printer size={16} style={{ color: 'var(--brand)' }} />
            <div>
              <div style={{ fontSize: 13.5, fontWeight: 800, color: 'var(--text-main)' }}>
                Pratinjau Registration Card
              </div>
              <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>
                Periksa data sebelum mencetak. Area di bawah ini yang akan dicetak.
              </div>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button
              type="button"
              className="erp-btn erp-btn-primary"
              onClick={() => {
                window.print();
                onPrinted?.();
              }}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
            >
              <Printer size={14} />
              Cetak
            </button>
            <button type="button" className="erp-btn-icon" onClick={onClose} title="Tutup pratinjau">
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Area cetak */}
        <div className="reservation-print-scroll" style={{ flex: 1, minHeight: 0, overflowY: 'auto', padding: 20, background: 'var(--bg)' }}>
          <div
            className="rc-print-area"
            data-paper data-keep-color
            style={{
              background: '#ffffff',
              maxWidth: 794, margin: '0 auto',
              color: '#0f172a',
              padding: '28px 32px',
              borderRadius: 8,
              border: '1px solid var(--border)',
              fontFamily: 'Inter, system-ui, sans-serif',
            }}
          >
            {/* Header hotel */}
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                gap: 16,
                paddingBottom: 12,
                borderBottom: '2px solid #0f172a',
              }}
            >
              <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                {hotel.logo_base64 && <img src={hotel.logo_base64} alt="Logo hotel" style={{ maxWidth: 90, maxHeight: 60, objectFit: 'contain' }} />}
                <div>
                  <div style={{ fontSize: 16, fontWeight: 900, letterSpacing: 0.3 }}>
                    {hotelTitle(hotel)}
                  </div>
                  <div style={{ fontSize: 10, color: '#475569' }}>
                    {hotel.address}
                    {hotel.address && <br />}
                    {hotelContactLine(hotel)}
                  </div>
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: 13, fontWeight: 900, letterSpacing: 1 }}>REGISTRATION CARD</div>
                <div style={{ fontSize: 9, color: '#64748b', marginTop: 2 }}>
                  Dicetak {fmtDateTimeIndo(new Date().toISOString())}
                </div>
              </div>
            </div>

            {/* Nomor dokumen */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(4, 1fr)',
                gap: 10,
                margin: '14px 0',
                padding: '10px 12px',
                background: '#f8fafc',
                border: '1px solid #e2e8f0',
                borderRadius: 6,
              }}
            >
              <Field label="No. Reservasi" value={data.reservationNo} />
              <Field label="No. Voucher" value={data.voucherNo} />
              <Field label="No. Folio" value={data.folioNo} />
              <Field label="Status" value={String(data.status || '-').toUpperCase()} />
            </div>

            {/* Data tamu & kamar */}
            <SectionTitle>Data Tamu & Penginapan</SectionTitle>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10, marginBottom: 6 }}>
              <Field label="Nama Tamu" value={data.guestName} span={2} />
              <Field label="Telepon" value={data.guestPhone} />
              <Field label="Nomor Kamar" value={data.roomNumber} />
              <Field label="Tipe Kamar" value={data.roomTypeName} />
              <Field label="Jumlah Malam" value={`${nights} Malam`} />
              <Field label="Check-In" value={fmtDateIndo(data.checkInDate)} />
              <Field label="Check-Out" value={fmtDateIndo(data.checkOutDate)} />
              <Field label="Jam Tiba" value={data.arrivalTime || '-'} />
              <Field label="Jam Berangkat" value={data.departureTime || '-'} />
              <Field label="Dewasa / Anak" value={`${data.adults ?? '-'} / ${data.children ?? '-'}`} />
              <Field label="Sumber Booking" value={data.bookingSource} />
            </div>

            {/* Ringkasan tagihan */}
            {data.saved === false && <div style={{ fontSize: 12, fontWeight: 700, color: "#b45309", marginBottom: 10 }}>DRAFT — belum disimpan, bukan bukti reservasi.</div>}
            {data.showRate !== false && <>
            <SectionTitle>Ringkasan Tagihan</SectionTitle>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11, marginBottom: 6 }}>
              <thead>
                <tr style={{ background: '#f1f5f9' }}>
                  <Th align="left">Keterangan</Th>
                  <Th align="right">Jumlah</Th>
                </tr>
              </thead>
              <tbody>
                <Tr>
                  <Td align="left">Tarif kamar per malam ({nights} malam)</Td>
                  <Td align="right">Rp {fmt(nightly)}</Td>
                </Tr>
                <Tr>
                  <Td align="left">{data.saved !== false ? "Pembayaran tercatat" : "Deposit (draft)"}</Td>
                  <Td align="right">Rp {fmt(deposit)}</Td>
                </Tr>
                <Tr strong>
                  <Td align="left">{data.postedBalance !== undefined ? "Saldo folio aktual" : "Estimasi sisa tagihan"}</Td>
                  <Td align="right">Rp {fmt(balance)}</Td>
                </Tr>
                {total > 0 && (
                  <Tr>
                    <Td align="left">Estimasi total reservasi</Td>
                    <Td align="right">Rp {fmt(total)}</Td>
                  </Tr>
                )}
              </tbody>
            </table>

            </>}
            {/* Permintaan khusus */}
            {data.specialRequests && (
              <>
                <SectionTitle>Permintaan Khusus</SectionTitle>
                <div
                  style={{
                    fontSize: 11,
                    lineHeight: 1.5,
                    padding: '8px 10px',
                    border: '1px dashed #cbd5e1',
                    borderRadius: 5,
                }}
                >
                  {data.specialRequests}
                </div>
              </>
            )}

            {/* Tanda tangan */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(2, 1fr)',
                gap: 32,
                marginTop: 40,
              }}
            >
              <SignatureBox label="Tanda Tamu" />
              <SignatureBox label="Tanda Front Office" />
            </div>

            <div
              style={{
                marginTop: 22,
                paddingTop: 8,
                borderTop: '1px solid #e2e8f0',
                fontSize: 8,
                color: '#94a3b8',
                textAlign: 'center',
              }}
            >
              Dokumen ini dihasilkan otomatis oleh sistem Anvieo ERP. Mohon simpan sebagai bukti pendaftaran.
            </div>
          </div>
        </div>
      </div>
    </div>
    </div>, document.body
  );
}

const SectionTitle: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div
    style={{
      fontSize: 9,
      fontWeight: 800,
      textTransform: 'uppercase',
      letterSpacing: 0.8,
      color: '#0f172a',
      margin: '14px 0 6px',
      paddingBottom: 3,
      borderBottom: '1px solid #e2e8f0',
    }}
  >
    {children}
  </div>
);

const SignatureBox: React.FC<{ label: string }> = ({ label }) => (
  <div>
    <div style={{ height: 52, borderBottom: '1px solid #0f172a' }} />
    <div style={{ fontSize: 9, color: '#475569', marginTop: 4, textAlign: 'center' }}>{label}</div>
  </div>
);

const Th: React.FC<{ children: React.ReactNode; align: 'left' | 'right' }> = ({ children, align }) => (
  <th
    style={{
      textAlign: align,
      padding: '6px 8px',
      fontSize: 9,
      fontWeight: 800,
      textTransform: 'uppercase',
      letterSpacing: 0.4,
      color: '#0f172a',
      borderBottom: '1px solid #cbd5e1',
    }}
  >
    {children}
  </th>
);

const Td: React.FC<{ children: React.ReactNode; align: 'left' | 'right'; strong?: boolean }> = ({
  children,
  align,
  strong,
}) => (
  <td
    style={{
      textAlign: align,
      padding: '6px 8px',
      fontSize: 11,
      fontWeight: strong ? 800 : 500,
      color: '#0f172a',
      borderBottom: '1px solid #e2e8f0',
    }}
  >
    {children}
  </td>
);

const Tr: React.FC<{ children: React.ReactNode; strong?: boolean }> = ({ children, strong }) => (
  <tr style={{ background: strong ? '#f8fafc' : 'transparent' }}>{children}</tr>
);
