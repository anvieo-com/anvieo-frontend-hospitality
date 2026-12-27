'use client';

import StockCard from '@/components/inventory/StockCard';

const url = (id: string) => `/inventory/reports/movement?product_id=${id}`;

export default function MovementReportPage() {
  return <StockCard title="Laporan Pergerakan Stok" subtitle="Mutasi satu barang dalam rentang tanggal" url={url} />;
}
