'use client';

import type { StayTariff } from '@/lib/useStayTariff';

/** Keterangan asal tarif di bawah kolom Rate */
export default function TariffNote({ tariff }: { tariff: StayTariff }) {
  if (!tariff.active) return null;
  const { quote } = tariff;
  let text = '';
  if (tariff.typed) text = 'Tarif diisi sendiri.';
  else if (tariff.failed) text = 'Tarif hotel gagal dimuat. Periksa tarifnya sebelum menyimpan.';
  else if (quote) {
    text = [
      quote.from_matrix ? 'Dari matriks tarif' : 'Harga dasar tipe kamar',
      ...quote.seasons,
      new Set(quote.nights.map((n) => n.rate)).size > 1 ? 'berbeda tiap malam, lihat Rate Information' : ''
    ].filter(Boolean).join(' · ');
  }
  if (!text) return null;
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 11, color: tariff.failed && !tariff.typed ? '#b45309' : 'var(--text-sub)' }}>
      <span>{text}</span>
      {tariff.typed && (
        <button
          type="button"
          onClick={tariff.reset}
          style={{ background: 'none', border: 'none', color: 'var(--brand)', cursor: 'pointer', fontSize: 11, fontWeight: 600 }}
        >
          Pakai tarif hotel
        </button>
      )}
    </div>
  );
}
