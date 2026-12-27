import StockTable from '@/components/inventory/StockTable';

export default function StockPage() {
  return <StockTable title="Stok Saat Ini" subtitle="Persediaan setiap barang di setiap gudang" endpoint="/inventory/stock" />;
}
