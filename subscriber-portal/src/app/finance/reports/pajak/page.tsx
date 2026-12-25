"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { ArrowLeft, Layers, RefreshCw, Calendar, AlertCircle, Download, FileText, FileSpreadsheet } from "lucide-react";
import { api } from "@/lib/accountingApi";
import { exportGenericTableToExcel, exportGenericTableToWord, exportElementToPdf } from "@/lib/reportExportHelper";

export default function ReportsPajakPage() {
  const [startDate, setStartDate] = useState(new Date(new Date().getFullYear(), 0, 1).toISOString().split("T")[0]);
  const [endDate, setEndDate] = useState(new Date().toISOString().split("T")[0]);
  const [data, setData] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadReport();
  }, []);

  async function loadReport() {
    setLoading(true);
    setError(null);
    try {
      const res = await api.getEFakturExport(startDate, endDate);
      setData(res);
    } catch (err: any) {
      setError(err.message || "Gagal memuat Rekap Pajak e-Faktur");
    } finally {
      setLoading(false);
    }
  }

  function handleExportCsv() {
    if (!data) return;
    let csv = "Tipe Faktur,Nomor Faktur,Tanggal,Nama Lawan Transaksi,NPWP,DPP,PPN 11%\n";
    (data.output_tax_invoices || []).forEach((inv: any) => {
      csv += `Keluaran,${inv.invoice_number},${inv.date},"${inv.partner_name}",${inv.partner_tax_id},${inv.taxable_amount},${inv.vat_amount}\n`;
    });
    (data.input_tax_invoices || []).forEach((inv: any) => {
      csv += `Masukan,${inv.invoice_number},${inv.date},"${inv.partner_name}",${inv.partner_tax_id},${inv.taxable_amount},${inv.vat_amount}\n`;
    });

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `rekap_pajak_efaktur_${startDate}_${endDate}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  function handleExportExcel() {
    if (!data) return;
    const headers = ['Tipe Faktur', 'Nomor Faktur', 'Tanggal', 'Nama Lawan Transaksi', 'NPWP', 'DPP (Rp)', 'PPN 11% (Rp)'];
    const rows: (string | number)[][] = [];

    (data.output_tax_invoices || []).forEach((inv: any) => {
      rows.push(['Keluaran', inv.invoice_number, inv.date, inv.partner_name, inv.partner_tax_id, parseFloat(inv.taxable_amount || 0), parseFloat(inv.vat_amount || 0)]);
    });
    (data.input_tax_invoices || []).forEach((inv: any) => {
      rows.push(['Masukan', inv.invoice_number, inv.date, inv.partner_name, inv.partner_tax_id, parseFloat(inv.taxable_amount || 0), parseFloat(inv.vat_amount || 0)]);
    });

    exportGenericTableToExcel({
      filename: `Rekap_Pajak_eFaktur_${startDate}_${endDate}`,
      title: 'REKAP PAJAK E-FAKTUR 11% & CORETAX DJP',
      subtitle: `Periode: ${startDate} s/d ${endDate}`,
      headers,
      rows
    });
  }

  function handleExportWord() {
    if (!data) return;
    const headers = ['Tipe Faktur', 'Nomor Faktur', 'Tanggal', 'Nama Lawan Transaksi', 'NPWP', 'DPP (Rp)', 'PPN 11% (Rp)'];
    const rows: (string | number)[][] = [];

    (data.output_tax_invoices || []).forEach((inv: any) => {
      rows.push(['Keluaran', inv.invoice_number, inv.date, inv.partner_name, inv.partner_tax_id, parseFloat(inv.taxable_amount || 0).toLocaleString('id-ID'), parseFloat(inv.vat_amount || 0).toLocaleString('id-ID')]);
    });
    (data.input_tax_invoices || []).forEach((inv: any) => {
      rows.push(['Masukan', inv.invoice_number, inv.date, inv.partner_name, inv.partner_tax_id, parseFloat(inv.taxable_amount || 0).toLocaleString('id-ID'), parseFloat(inv.vat_amount || 0).toLocaleString('id-ID')]);
    });

    exportGenericTableToWord({
      filename: `Rekap_Pajak_eFaktur_${startDate}_${endDate}`,
      title: 'REKAP PAJAK E-FAKTUR 11% & CORETAX DJP',
      subtitle: `Periode: ${startDate} s/d ${endDate}`,
      headers,
      rows
    });
  }

  function handleExportPdf() {
    const el = document.getElementById('report-canvas');
    if (el) {
      exportElementToPdf(el, `Rekap_Pajak_eFaktur_${startDate}_${endDate}`, 'portrait');
    }
  }

  return (
    <div className="erp-page">
      <div className="erp-topbar print:hidden">
        <div>
          <h1 className="text-sm font-bold text-[var(--text-main)] flex items-center gap-2">
            <Link href="/finance/reports" className="text-[var(--text-muted)] hover:text-primary transition">
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <Layers className="w-4 h-4 text-amber-500" />
            <span>Rekap Pajak e-Faktur 11% & Coretax DJP</span>
          </h1>
          <p className="text-xs text-[var(--text-muted)]">
            Rekonsiliasi PPN Keluaran vs PPN Masukan dan ekspor berkas data SPT Masa PPN 1111
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={handleExportPdf} className="erp-btn erp-btn-secondary text-xs" title="Unduh PDF">
            <Download className="w-3.5 h-3.5 mr-1" />
            Unduh PDF
          </button>
          <button onClick={handleExportWord} className="erp-btn erp-btn-secondary text-xs" title="Unduh Word (.doc)">
            <FileText className="w-3.5 h-3.5 mr-1" />
            Unduh Word
          </button>
          <button onClick={handleExportExcel} className="erp-btn erp-btn-secondary text-xs" title="Unduh Excel (.xlsx)">
            <FileSpreadsheet className="w-3.5 h-3.5 mr-1" />
            Unduh Excel
          </button>
          <button onClick={loadReport} className="erp-btn erp-btn-secondary text-xs" title="Refresh">
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      <div className="erp-scroll p-6 space-y-6">
        {/* Filter bar */}
        <div className="erp-card p-4 flex flex-wrap items-center justify-between gap-3 print:hidden">
          <div className="flex items-center gap-3">
            <Calendar className="w-4 h-4 text-primary" />
            <div className="flex items-center gap-2 text-xs">
              <span className="text-[var(--text-muted)]">Masa Pajak:</span>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="erp-input text-xs py-1"
              />
              <span className="text-[var(--text-muted)]">s/d</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="erp-input text-xs py-1"
              />
            </div>
          </div>
          <button onClick={loadReport} className="erp-btn erp-btn-primary text-xs">
            Terapkan Filter
          </button>
        </div>

        {error && (
          <div className="p-3 rounded-lg border border-red-500/20 bg-red-500/10 text-red-600 dark:text-red-400 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Summary Card */}
        <div id="report-canvas" className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="erp-card p-4">
            <span className="text-xs text-[var(--text-muted)] font-medium">Total PPN Keluaran (Penjualan)</span>
            <div className="text-xl font-bold font-mono text-emerald-600 dark:text-emerald-400 mt-1">
              Rp {parseFloat(data?.total_output_vat || 0).toLocaleString("id-ID")}
            </div>
            <span className="text-[10px] text-[var(--text-muted)] mt-1 block">
              Pajak dipungut dari tamu / pembeli
            </span>
          </div>

          <div className="erp-card p-4">
            <span className="text-xs text-[var(--text-muted)] font-medium">Total PPN Masukan (Pembelian)</span>
            <div className="text-xl font-bold font-mono text-primary mt-1">
              Rp {parseFloat(data?.total_input_vat || 0).toLocaleString("id-ID")}
            </div>
            <span className="text-[10px] text-[var(--text-muted)] mt-1 block">
              Pajak dibayar ke vendor / supplier
            </span>
          </div>

          <div className="erp-card p-4">
            <span className="text-xs text-[var(--text-muted)] font-medium">Status SPT Masa PPN 1111</span>
            <div className={`text-xl font-bold font-mono mt-1 ${
              Number(data?.net_vat_payable || 0) >= 0 ? "text-amber-500" : "text-blue-500"
            }`}>
              {Number(data?.net_vat_payable || 0) >= 0 ? "Kurang Bayar" : "Lebih Bayar"}
            </div>
            <span className="text-[10px] text-[var(--text-muted)] mt-1 block font-mono">
              Rp {Math.abs(parseFloat(data?.net_vat_payable || 0)).toLocaleString("id-ID")}
            </span>
          </div>
        </div>

        {/* Invoices Tables */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Pajak Keluaran */}
          <div className="erp-card p-5">
            <h3 className="text-xs font-bold text-[var(--text-main)] uppercase tracking-wider mb-3 pb-2 border-b border-[var(--border)]">
              Faktur Pajak Keluaran (Penjualan)
            </h3>
            <div className="erp-table-container">
              <table className="erp-table erp-table-compact">
                <thead>
                  <tr>
                    <th>NO. FAKTUR</th>
                    <th>PELANGGAN</th>
                    <th className="text-right">PPN 11%</th>
                  </tr>
                </thead>
                <tbody>
                  {(data?.output_tax_invoices || []).length === 0 ? (
                    <tr>
                      <td colSpan={3} className="text-center py-4 text-xs text-[var(--text-muted)]">
                        Tidak ada faktur pajak keluaran.
                      </td>
                    </tr>
                  ) : (
                    (data?.output_tax_invoices || []).map((inv: any, idx: number) => (
                      <tr key={idx}>
                        <td className="font-mono text-xs font-bold text-primary">{inv.invoice_number}</td>
                        <td className="text-xs text-[var(--text-main)]">{inv.partner_name}</td>
                        <td className="text-right font-mono font-bold text-xs text-emerald-600 dark:text-emerald-400">
                          Rp {parseFloat(inv.vat_amount || 0).toLocaleString("id-ID")}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Pajak Masukan */}
          <div className="erp-card p-5">
            <h3 className="text-xs font-bold text-[var(--text-main)] uppercase tracking-wider mb-3 pb-2 border-b border-[var(--border)]">
              Faktur Pajak Masukan (Pembelian)
            </h3>
            <div className="erp-table-container">
              <table className="erp-table erp-table-compact">
                <thead>
                  <tr>
                    <th>NO. FAKTUR</th>
                    <th>PEMASOK</th>
                    <th className="text-right">PPN 11%</th>
                  </tr>
                </thead>
                <tbody>
                  {(data?.input_tax_invoices || []).length === 0 ? (
                    <tr>
                      <td colSpan={3} className="text-center py-4 text-xs text-[var(--text-muted)]">
                        Tidak ada faktur pajak masukan.
                      </td>
                    </tr>
                  ) : (
                    (data?.input_tax_invoices || []).map((inv: any, idx: number) => (
                      <tr key={idx}>
                        <td className="font-mono text-xs font-bold text-primary">{inv.invoice_number}</td>
                        <td className="text-xs text-[var(--text-main)]">{inv.partner_name}</td>
                        <td className="text-right font-mono font-bold text-xs text-primary">
                          Rp {parseFloat(inv.vat_amount || 0).toLocaleString("id-ID")}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
        </div>
      </div>
    </div>
  );
}
