'use client';

import StockCard from '@/components/inventory/StockCard';

const url = (id: string) => `/inventory/stock/${id}/card`;

export default function StockCardPage() {
  return <StockCard title="Kartu Stok" subtitle="Riwayat barang masuk, keluar, dan saldonya" url={url} />;
}
