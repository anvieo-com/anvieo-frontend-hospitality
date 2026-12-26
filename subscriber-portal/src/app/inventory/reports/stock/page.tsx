import StockTable from '@/components/inventory/StockTable';

export default function StockReportPage() {
  return <StockTable title="Laporan Stok" subtitle="Seluruh persediaan beserta nilainya" endpoint="/inventory/reports/stock" report />;
}
