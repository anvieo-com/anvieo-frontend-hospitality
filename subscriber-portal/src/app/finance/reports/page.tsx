'use client';

import Link from 'next/link';
import { usePerm } from '@/components/PermissionGate';

const reports = [
  ['trial-balance', 'Neraca Saldo', 'Mutasi debit, kredit, dan saldo per akun.'],
  ['buku-besar', 'Buku Besar', 'Saldo awal, setiap mutasi, dan saldo berjalan satu akun.'],
  ['laba-rugi', 'Laba Rugi', 'Pendapatan dan beban selama periode yang dipilih.'],
  ['neraca', 'Neraca', 'Posisi aset, kewajiban, dan ekuitas pada tanggal laporan.'],
  ['perubahan-ekuitas', 'Perubahan Ekuitas', 'Modal, laba, dan prive dari saldo awal sampai saldo akhir.'],
  ['arus-kas', 'Arus Kas', 'Kas dari operasi, investasi, dan pendanaan beserta saldonya.'],
  ['pajak', 'Rekap PPN Faktur', 'Nilai PPN pada faktur penjualan dan pembelian untuk rekonsiliasi internal.'],
] as const;

export default function ReportsOverviewPage() {
  const { canRead } = usePerm('/finance/reports');
  const taxes = [
    ['income', 'PPh & Pajak Daerah', 'Pajak terutang, setoran, dan bukti potong per masa pajak.', usePerm('/finance/taxes/income').canRead],
    ['annual', 'PPh Badan Tahunan', 'Kertas kerja SPT Tahunan: koreksi fiskal, kredit pajak, dan PPh 29.', usePerm('/finance/taxes/annual').canRead],
    ['coretax', 'Ekspor Data Pajak', 'Faktur keluaran dan rekap SPT Masa PPN.', usePerm('/finance/taxes/coretax').canRead],
  ] as const;

  return (
    <div className="erp-page">
      <header className="erp-topbar">
        <div>
          <h1 className="erp-topbar-title">Laporan Keuangan</h1>
          <p className="erp-topbar-sub">Pilih laporan dan periode yang ingin ditinjau</p>
        </div>
      </header>
      <div className="erp-scroll">
        {canRead ? (
          <div className="erp-card divide-y divide-[var(--border)]">
            {reports.map(([path, label, description]) => (
              <Link key={path} href={`/finance/reports/${path}`} className="block px-4 py-3 hover:bg-[var(--surface-hover)]">
                <span className="font-semibold">{label}</span>
                <span className="erp-topbar-sub block">{description}</span>
              </Link>
            ))}
            {taxes.filter(([, , , allowed]) => allowed).map(([path, label, description]) => (
              <Link key={path} href={`/finance/taxes/${path}`} className="block px-4 py-3 hover:bg-[var(--surface-hover)]">
                <span className="font-semibold">{label}</span>
                <span className="erp-topbar-sub block">{description}</span>
              </Link>
            ))}
          </div>
        ) : <p>Akses Laporan Keuangan diperlukan untuk membuka daftar laporan.</p>}
      </div>
    </div>
  );
}
