'use client';

import React, { useState, useEffect, useMemo, useRef, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  Download, RefreshCw,
  Star, X, CheckCircle2, AlertTriangle, Eye, FileText, FileSpreadsheet, ZoomIn, ZoomOut
} from 'lucide-react';

import styles from './hotel-reports.module.css';
import LoadingOverlay from '@/components/LoadingOverlay';
import { api, apiErrorMessage } from '@/lib/api';
import {
  HOTEL_REPORT_CATEGORIES,
  ALL_HOTEL_REPORTS,
  getReportByIdOrCode,
  generateReportData
} from '@/lib/hotelReportCatalog';
import { exportReportToExcel, exportReportToWord } from '@/lib/reportExportHelper';
import {
  defaultHotelReportFilters, getHotelReportSpec, hotelReportQuery, shiftReportDate,
  type HotelReportFilters, type HotelReportMetadata, type HotelReportPayload
} from '@/lib/hotelReportData';

const RESERVATION_STATUSES = [
  ['confirmed', 'Confirmed'], ['in_house', 'Checked In'], ['checked_out', 'Checked Out'],
  ['cancelled', 'Cancelled'], ['no_show', 'No Show']
];

const MONTH_NAMES = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
];

function HotelReportsView() {
  const searchParams = useSearchParams();

  // URL query parameters
  const paramCategory = searchParams.get('category');
  const paramReport = searchParams.get('report') || searchParams.get('id');

  // Active Report directly derived from URL query parameters
  const activeReport = useMemo(() => {
    if (paramReport) {
      const found = getReportByIdOrCode(paramReport);
      if (found) return found;
    }
    if (paramCategory) {
      const cat = HOTEL_REPORT_CATEGORIES.find(c => c.id === paramCategory);
      if (cat && cat.reports.length > 0) return cat.reports[0];
    }
    return getReportByIdOrCode('06_Departure_List') || ALL_HOTEL_REPORTS[0];
  }, [paramCategory, paramReport]);

  const [filterValues, setFilterValues] = useState<HotelReportFilters>(() => defaultHotelReportFilters(''));
  const [refresh, setRefresh] = useState(0);
  const setFilterField = <Key extends keyof HotelReportFilters>(key: Key, value: HotelReportFilters[Key]) => {
    setFilterValues(prev => ({ ...prev, [key]: value }));
  };

  useEffect(() => {
    setFilterValues(prev => ({ ...prev, orderBy: '' }));
  }, [activeReport.id]);

  // Favorites & Bookmarks
  const [favorites, setFavorites] = useState<string[]>([]);
  useEffect(() => {
    const loadFavs = () => {
      try {
        const stored = localStorage.getItem('anvieo_hotel_favorite_reports');
        if (stored) {
          setFavorites(JSON.parse(stored));
        } else {
          const defaults = ['6', '5', '3', '4', '20', '29'];
          setFavorites(defaults);
          localStorage.setItem('anvieo_hotel_favorite_reports', JSON.stringify(defaults));
        }
      } catch {}
    };

    loadFavs();

    const onStorage = () => loadFavs();
    window.addEventListener('storage', onStorage);
    window.addEventListener('favorite_reports_changed', onStorage);

    return () => {
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('favorite_reports_changed', onStorage);
    };
  }, []);

  const toggleFavorite = (repId: string, e?: React.MouseEvent) => {
    if (e) {
      e.stopPropagation();
      e.preventDefault();
    }
    let updated: string[];
    if (favorites.includes(repId)) {
      updated = favorites.filter(id => id !== repId);
      notify('Laporan dihapus dari favorit.');
    } else {
      updated = [...favorites, repId];
      notify('Laporan ditambahkan ke favorit.');
    }
    setFavorites(updated);
    try {
      localStorage.setItem('anvieo_hotel_favorite_reports', JSON.stringify(updated));
      window.dispatchEvent(new CustomEvent('favorite_reports_changed', { detail: updated }));
    } catch {}
  };

  const [metadata, setMetadata] = useState<HotelReportMetadata>();
  const [metadataError, setMetadataError] = useState('');
  const [result, setResult] = useState<{ key: string; data?: HotelReportPayload; error?: string }>();
  const [printTime, setPrintTime] = useState<Date>();
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);
  const notify = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3000);
  };

  useEffect(() => {
    const controller = new AbortController();
    api.get<HotelReportMetadata>('/hotel/reports/real-data?metadata_only=true', { signal: controller.signal })
      .then(value => {
        if (controller.signal.aborted) return;
        if (!value.success || value.report_version !== 2 || !value.reference_date) {
          throw new Error('Versi API laporan belum mendukung filter dan sumber data baru.');
        }
        setMetadata(value);
        setMetadataError('');
        setFilterValues(defaultHotelReportFilters(value.reference_date));
      })
      .catch(error => {
        if (!controller.signal.aborted) setMetadataError(apiErrorMessage(error, 'Konfigurasi laporan gagal dimuat.'));
      });
    return () => controller.abort();
  }, [refresh]);

  const reportSpec = getHotelReportSpec(activeReport);
  const query = metadata ? hotelReportQuery(activeReport, filterValues) : '';
  const requestKey = `${query}:${refresh}`;
  useEffect(() => {
    if (!query) return;
    const controller = new AbortController();
    api.get<HotelReportPayload>(`/hotel/reports/real-data?${query}`, { signal: controller.signal })
      .then(value => {
        if (controller.signal.aborted) return;
        if (!value.success || value.report_version !== 2) throw new Error('Data laporan tidak dapat diverifikasi.');
        setResult({ key: requestKey, data: value });
      })
      .catch(error => {
        if (!controller.signal.aborted) {
          setResult({ key: requestKey, error: apiErrorMessage(error, 'Data laporan gagal dimuat.') });
        }
      });
    return () => controller.abort();
  }, [query, requestKey]);

  useEffect(() => {
    setPrintTime(new Date());
  }, [activeReport.id, requestKey]);

  const hotelName = metadata?.property?.name || metadata?.tenant_name || 'Hotel';
  const printedBy = metadata?.printed_by || '–';
  const printDateLabel = printTime?.toLocaleDateString('id-ID') ?? '';
  const printTimeLabel = printTime?.toLocaleTimeString('id-ID') ?? '';
  const currentResult = query && result?.key === requestKey ? result : undefined;
  const isLoadingData = (!metadata && !metadataError) || Boolean(query && !currentResult);
  const dataError = metadataError || currentResult?.error;
  const reportData = useMemo(() => generateReportData(activeReport, filterValues, hotelName, currentResult?.data ?? null),
    [activeReport, filterValues, hotelName, currentResult?.data]);
  const emptyMessage = isLoadingData ? 'Memuat data laporan...' :
    dataError || reportData.emptyMessage || 'Tidak ada data untuk kriteria ini.';
  const canExport = !isLoadingData && !dataError && reportData.rows.length > 0;

  const applyPreset = (preset: 'today' | 'yesterday' | 'last7' | 'thisMonth') => {
    if (!metadata) return;
    const reference = metadata.reference_date;
    const target = preset === 'yesterday' ? shiftReportDate(reference, -1) : reference;
    const next = defaultHotelReportFilters(target);
    if (preset === 'last7') next.startDate = shiftReportDate(reference, -6);
    if (preset === 'thisMonth') {
      next.startDate = `${reference.slice(0, 7)}-01`;
      const last = new Date(`${next.startDate}T00:00:00Z`);
      last.setUTCMonth(last.getUTCMonth() + 1, 0);
      next.endDate = last.toISOString().slice(0, 10);
    }
    setFilterValues(prev => ({ ...prev, asOnDate: next.asOnDate, startDate: next.startDate,
      endDate: next.endDate, month: next.month, year: next.year }));
  };

  // PDF 90% Slider Drawer State
  const [isPdfSliderOpen, setIsPdfSliderOpen] = useState(false);
  const [pdfZoom, setPdfZoom] = useState(100);
  const [pdfOrientation, setPdfOrientation] = useState<'portrait' | 'landscape'>('portrait');
  const [manualOrientation, setManualOrientation] = useState<boolean>(false);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const pdfPaperRef = useRef<HTMLDivElement>(null);

  // Reset manual orientation when active report changes
  useEffect(() => {
    setManualOrientation(false);
  }, [activeReport?.id]);

  // Auto-detect orientation based on number of columns
  useEffect(() => {
    if (manualOrientation) return;
    if (reportData.headers && reportData.headers.length > 8) {
      setPdfOrientation('landscape');
    } else {
      setPdfOrientation('portrait');
    }
  }, [reportData.headers, manualOrientation]);

  // Handle ESC key to close PDF slider
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsPdfSliderOpen(false);
    };
    if (isPdfSliderOpen) {
      document.body.style.overflow = 'hidden';
      window.addEventListener('keydown', handleKeyDown);
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isPdfSliderOpen]);

  const handlePreview = () => setIsPdfSliderOpen(true);

  // Helper to generate clean export filename:
  // - No leading numbers (e.g. '16_', '05_')
  // - Suffix with timestamp: tgl (DD), bulan (MM), tahun (YYYY), jam (HH), menit (mm), detik (ss)
  const getExportFilename = (ext: 'pdf' | 'xlsx' | 'doc'): string => {
    const rawCode = activeReport.code || activeReport.name || 'hotel_report';
    const cleanCode = rawCode
      .replace(/^\d+[\s_-]*/, '')
      .replace(/[^\w\s-]/g, '')
      .trim()
      .replace(/\s+/g, '_')
      .replace(/_+/g, '_');

    const now = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    const d = pad(now.getDate());
    const m = pad(now.getMonth() + 1);
    const y = now.getFullYear();
    const hh = pad(now.getHours());
    const mm = pad(now.getMinutes());
    const ss = pad(now.getSeconds());

    const timestamp = `${d}${m}${y}_${hh}${mm}${ss}`;
    return `${cleanCode}_${timestamp}.${ext}`;
  };

  const handleDownloadPdf = async () => {
    if (!canExport || isExportingPdf) return;
    setIsExportingPdf(true);
    if (!pdfPaperRef.current) {
      setIsPdfSliderOpen(true);
      await new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
    }
    const paperEl = pdfPaperRef.current;
    if (!paperEl) {
      setIsExportingPdf(false);
      notify('Preview PDF belum siap.', false);
      return;
    }
    notify('Sedang menyusun dokumen PDF...');

    const originalTransform = paperEl.style.transform;
    const originalTransition = paperEl.style.transition;

    try {
      const pdfFilename = getExportFilename('pdf');
      const isLandscape = pdfOrientation === 'landscape';

      // Reset transform temporarily for high-fidelity canvas capture
      paperEl.style.transform = 'none';
      paperEl.style.transition = 'none';

      const html2canvasModule = await import('html2canvas');
      const html2canvas = html2canvasModule.default || html2canvasModule;
      const { jsPDF } = await import('jspdf');

      const canvas = await html2canvas(paperEl, {
        scale: 2,
        useCORS: true,
        logging: false,
        backgroundColor: '#ffffff'
      });

      // Restore original styling in DOM
      paperEl.style.transform = originalTransform;
      paperEl.style.transition = originalTransition;

      // A4 dimensions in mm: Landscape = 297 x 210, Portrait = 210 x 297
      const pdfWidth = isLandscape ? 297 : 210;
      const pdfHeight = isLandscape ? 210 : 297;
      const margin = 4; // 4mm margin
      const contentWidth = pdfWidth - (margin * 2);

      // Scaled height of image on PDF page
      const imgWidth = contentWidth;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;

      const pdf = new jsPDF({
        orientation: isLandscape ? 'landscape' : 'portrait',
        unit: 'mm',
        format: 'a4'
      });

      const imgData = canvas.toDataURL('image/jpeg', 0.98);

      const pageContentHeight = pdfHeight - (margin * 2);
      let heightLeft = imgHeight;
      let position = margin;

      // First page
      pdf.addImage(imgData, 'JPEG', margin, position, imgWidth, imgHeight, undefined, 'FAST');
      heightLeft -= pageContentHeight;

      // Additional pages if content overflows
      while (heightLeft > 3) {
        position = position - pageContentHeight;
        pdf.addPage('a4', isLandscape ? 'landscape' : 'portrait');
        pdf.addImage(imgData, 'JPEG', margin, position, imgWidth, imgHeight, undefined, 'FAST');
        heightLeft -= pageContentHeight;
      }

      pdf.save(pdfFilename);
      notify(`Dokumen PDF "${pdfFilename}" (${isLandscape ? 'Landscape' : 'Portrait'}) berhasil diunduh!`);
    } catch (err: any) {
      console.error('Failed to download PDF directly:', err);
      if (paperEl) {
        paperEl.style.transform = originalTransform;
        paperEl.style.transition = originalTransition;
      }
      notify('Gagal membuat file PDF langsung.');
    } finally {
      setIsExportingPdf(false);
    }
  };

  const handleExportExcel = () => {
    if (!canExport) return;
    try {
      const filename = getExportFilename('xlsx');
      exportReportToExcel(reportData, filename);
      notify(`Dokumen Excel "${filename}" berhasil diunduh!`);
    } catch (err: any) {
      console.error('Failed to export Excel:', err);
      notify('Gagal membuat file Excel.');
    }
  };

  const handleExportWord = () => {
    if (!canExport) return;
    try {
      const filename = getExportFilename('doc');
      exportReportToWord(reportData, filename, {
        orientation: pdfOrientation,
        printedBy,
        printDate: `${printDateLabel} ${printTimeLabel}`
      });
      notify(`Dokumen Word "${filename}" berhasil diunduh!`);
    } catch (err: any) {
      console.error('Failed to export Word:', err);
      notify('Gagal membuat file Word.');
    }
  };

  const handleResetFilters = () => {
    setMetadata(undefined);
    setMetadataError('');
    setResult(undefined);
    setRefresh(previous => previous + 1);
  };

  return (
    <div className={styles.container}>
      {/* Dynamic Print Stylesheet for Report Orientation */}
      <style dangerouslySetInnerHTML={{ __html: `
        @media print {
          @page {
            size: A4 ${pdfOrientation};
            margin: 6mm;
          }
          ${isPdfSliderOpen ? `
            .${styles.documentContainer},
            .${styles.reportSheet} {
              display: none !important;
            }
          ` : ''}
        }
      `}} />

      {/* Toast Notification */}
      {toast && (
        <div
          style={{
            position: 'fixed',
            top: 20,
            right: 24,
            zIndex: 99999,
            background: toast.ok ? '#0f172a' : '#ef4444',
            color: '#ffffff',
            padding: '10px 16px',
            borderRadius: 8,
            boxShadow: '0 8px 24px rgba(0,0,0,0.18)',
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            fontSize: 12,
            fontWeight: 600
          }}
        >
          {toast.ok ? <CheckCircle2 size={15} color="#10b981" /> : <AlertTriangle size={15} color="#fff" />}
          <span>{toast.msg}</span>
        </div>
      )}

      {/* Main Workspace */}
      <main className={styles.rightPanel}>
        {/* Unified Workspace Header (Title, Actions & Integrated Filters) */}
        <div className={styles.workspaceHeader}>
          {/* Top Row: Breadcrumb, Title & Action Toolbar */}
          <div className={styles.workspaceTopRow}>
            <div className={styles.workspaceTitleWrap}>
              <div className={styles.reportHeading}>
                <div className={styles.reportBreadcrumb}>
                  <span>Front Desk</span>
                  <span>&rsaquo;</span>
                  <span>Laporan</span>
                  <span>&rsaquo;</span>
                  <span style={{ color: 'var(--brand)', fontWeight: 600 }}>{activeReport.categoryName}</span>
                </div>
                <div className={styles.reportMainTitle}>
                  <span>{reportData.title}</span>
                  <button
                    type="button"
                    className={`${styles.starBtn} ${favorites.includes(activeReport?.id) ? styles.starBtnStarred : ''}`}
                    onClick={(e) => toggleFavorite(activeReport.id, e)}
                    title="Bookmark favorit"
                  >
                    <Star size={16} fill={favorites.includes(activeReport?.id) ? '#f59e0b' : 'none'} />
                  </button>
                </div>
              </div>
            </div>

            {/* Action Toolbar */}
            <div className={styles.actionToolbar}>
              <button
                type="button"
                className={`${styles.actionBtn} ${styles.actionBtnPrimary}`}
                onClick={handlePreview} disabled={isLoadingData}
                title="Preview data laporan dalam bentuk PDF di slider 90%"
              >
                <Eye size={13} />
                <span>Preview PDF (90%)</span>
              </button>

              <button
                type="button"
                className={styles.actionBtn}
                onClick={handleDownloadPdf}
                disabled={!canExport || isExportingPdf}
                title="Unduh laporan dalam format PDF"
              >
                <Download size={13} className={isExportingPdf ? 'animate-spin' : ''} />
                <span>{isExportingPdf ? 'Menyiapkan PDF...' : 'Unduh PDF'}</span>
              </button>

              <button
                type="button"
                className={styles.actionBtn}
                onClick={handleExportWord} disabled={!canExport}
                title="Unduh laporan dalam format Microsoft Word (.doc)"
              >
                <FileText size={13} />
                <span>Unduh Word</span>
              </button>

              <button
                type="button"
                className={styles.actionBtn}
                onClick={handleExportExcel} disabled={!canExport}
                title="Unduh laporan dalam format Microsoft Excel (.xlsx)"
              >
                <FileSpreadsheet size={13} />
                <span>Unduh Excel</span>
              </button>

              <button
                type="button"
                className={styles.actionBtn}
                onClick={handleResetFilters}
                title="Reset seluruh filter parameter"
              >
                <span>Reset</span>
              </button>
            </div>
          </div>

          {/* Integrated Filter Controls Row inside Header */}
          {reportSpec && <div className={styles.workspaceFilterRow}>
            {/* Quick Presets */}
            <div className={styles.headerPresetsWrap}>
              <span className={styles.presetLabel}>Preset:</span>
              <button type="button" className={styles.presetBtn} disabled={!metadata} onClick={() => applyPreset('today')}>Hari Ini</button>
              <button type="button" className={styles.presetBtn} disabled={!metadata} onClick={() => applyPreset('yesterday')}>Kemarin</button>
              {reportData.searchType === 'date_range' && (
                <button type="button" className={styles.presetBtn} disabled={!metadata} onClick={() => applyPreset('last7')}>7 Hari</button>
              )}
              {reportData.searchType !== 'single_date' && reportData.searchType !== 'year' && (
                <button type="button" className={styles.presetBtn} disabled={!metadata} onClick={() => applyPreset('thisMonth')}>Bulan Ini</button>
              )}
            </div>

            <div className={styles.filterDivider} />

            {/* 1. Date Controls */}
            {reportData.searchType === 'single_date' && (
              <div className={styles.filterField}>
                <label className={styles.filterLabel}>Date As On:</label>
                <input
                  type="date"
                  className={styles.filterControlInput}
                  value={filterValues.asOnDate}
                  onChange={e => setFilterField('asOnDate', e.target.value)}
                />
              </div>
            )}

            {reportData.searchType === 'date_range' && (
              <>
                <div className={styles.filterField}>
                  <label className={styles.filterLabel}>From:</label>
                  <input
                    type="date"
                    className={styles.filterControlInput}
                    value={filterValues.startDate}
                    onChange={e => setFilterField('startDate', e.target.value)}
                  />
                </div>
                <div className={styles.filterField}>
                  <label className={styles.filterLabel}>To:</label>
                  <input
                    type="date"
                    className={styles.filterControlInput}
                    value={filterValues.endDate}
                    onChange={e => setFilterField('endDate', e.target.value)}
                  />
                </div>
              </>
            )}

            {reportData.searchType === 'month_year' && (
              <label className={styles.filterField}>
                <span className={styles.filterLabel}>Bulan:</span>
                <select className={styles.filterControlInput} value={filterValues.month || ''}
                  onChange={e => setFilterField('month', Number(e.target.value))}>
                  <option value="">Pilih Bulan</option>
                  {MONTH_NAMES.map((name, index) => <option key={name} value={index + 1}>{name}</option>)}
                </select>
              </label>
            )}
            {(reportData.searchType === 'month_year' || reportData.searchType === 'year') && (
              <label className={styles.filterField}>
                <span className={styles.filterLabel}>Tahun:</span>
                <input type="number" min={1} max={9998} className={styles.filterControlInput}
                  value={filterValues.year || ''} onChange={e => setFilterField('year', Number(e.target.value))} />
              </label>
            )}

            {reportData.rows.length > 0 && (
              <label className={styles.filterField}>
                <span className={styles.filterLabel}>Order By:</span>
                <select className={styles.filterControlInput} value={filterValues.orderBy}
                  onChange={e => setFilterField('orderBy', e.target.value)}>
                  <option value="">Standar</option>
                  {[...new Set(reportData.headers)].map(header => <option key={header} value={header}>{header}</option>)}
                </select>
              </label>
            )}
            {reportSpec?.filters?.includes('bookingStatus') && (
              <label className={styles.filterField}>
                <span className={styles.filterLabel}>Status:</span>
                <select className={styles.filterControlInput} value={filterValues.bookingStatus}
                  onChange={e => setFilterField('bookingStatus', e.target.value)}>
                  <option value="">Semua Status</option>
                  {RESERVATION_STATUSES.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
                </select>
              </label>
            )}
            {reportSpec?.filters?.includes('roomType') && (
              <label className={styles.filterField}>
                <span className={styles.filterLabel}>Room Type:</span>
                <select className={styles.filterControlInput} value={filterValues.roomType}
                  onChange={e => setFilterField('roomType', e.target.value)}>
                  <option value="">Semua Tipe Kamar</option>
                  {metadata?.room_types.map(type => <option key={type.id} value={type.id}>{type.name}</option>)}
                </select>
              </label>
            )}
            {reportSpec?.filters?.includes('businessSource') && (
              <label className={styles.filterField}>
                <span className={styles.filterLabel}>Source:</span>
                <select className={styles.filterControlInput} value={filterValues.businessSource}
                  onChange={e => setFilterField('businessSource', e.target.value)}>
                  <option value="">Semua Sumber</option>
                  {metadata?.business_sources.map(source => <option key={source} value={source}>{source}</option>)}
                </select>
              </label>
            )}
          </div>}
        </div>

        {/* ════════ OFFICIAL CRYSTAL REPORT PAPER DOCUMENT ════════ */}
        <div className={styles.documentContainer} style={{ position: 'relative' }}>
          <LoadingOverlay loading={isLoadingData} text="Memuat data laporan..." />
          <div className={`${styles.reportSheet} dark-keep-bg`} data-keep-color="true" data-paper>
            {/* Crystal Reports 3-Column Header */}
            <div className={styles.crystalHeader}>
              <div className={styles.crystalHeaderLeft}>
                <div>Printed By : {printedBy}</div>
                <div>Printed Date : {printDateLabel} {printTimeLabel}</div>
              </div>
              <div className={styles.crystalHeaderCenter}>
                <div className={styles.crystalCompany}>{hotelName}</div>
                <div className={styles.crystalTitle}>{reportData.title}</div>
              </div>
              <div className={styles.crystalHeaderRight}>
                <div>Page : 1</div>
              </div>
            </div>

            {/* Crystal Reports Criteria Box */}
            <div className={styles.crystalCriteriaBox}>
              <span>{reportData.criteriaText}</span>
            </div>

            {/* Crystal Reports Main Data Section (Specialized Non-Table or Standard Table) */}
            {reportData.layoutType === 'room_status_buckets' ? (
              <div className={styles.roomBucketsContainer}>
                <div className={styles.roomBucketsGrid}>
                  {reportData.roomBuckets?.map((bucket, bIdx) => (
                    <div key={bIdx} className={styles.roomBucketCard}>
                      <div className={styles.roomBucketHeader}>
                        <span className={styles.roomBucketTitle}>{bucket.category}</span>
                        <span className={styles.roomBucketCount}>({bucket.count})</span>
                      </div>
                      <div className={styles.roomBucketPills}>
                        {bucket.rooms.length > 0 ? (
                          bucket.rooms.map((rm, rmIdx) => (
                            <span key={rmIdx} className={styles.roomPill}>{rm}</span>
                          ))
                        ) : (
                          <span className={styles.roomEmptyText}>- None -</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : reportData.layoutType === 'rate_card_nested' ? (
              <div className={styles.rateCardsContainer}>
                {reportData.nestedCards?.map((card, cIdx) => (
                  <div key={cIdx} className={styles.rateCardBox}>
                    <div className={styles.rateCardHeader}>
                      <div className={styles.rateCardTitle}>{card.title}</div>
                      <div className={styles.rateCardMeta}>
                        {Object.entries(card.meta).map(([mKey, mVal]) => (
                          <span key={mKey} className={styles.rateCardMetaItem}>
                            <strong>{mKey}:</strong> {mVal}
                          </span>
                        ))}
                      </div>
                    </div>
                    <table className={styles.rateCardTable}>
                      <thead>
                        <tr>
                          {card.headers.map((h, hIdx) => (
                            <th key={hIdx} className={hIdx > 0 ? styles.alignRight : ''}>{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {card.rows.map((row, rIdx) => (
                          <tr key={rIdx}>
                            {row.map((cell, cellIdx) => (
                              <td key={cellIdx} className={cellIdx > 0 ? styles.alignRight : ''}>{cell}</td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ))}
              </div>
            ) : reportData.layoutType === 'daily_flash_t_account' ? (
              <div className={styles.tAccountWrap}>
                <div className={styles.tAccountCol}>
                  <div className={styles.tAccountTitle}>{reportData.tAccount?.left.title}</div>
                  <table className={styles.tAccountTable}>
                    <thead>
                      <tr>
                        <th>Description</th>
                        <th className={styles.alignRight}>Dr.</th>
                      </tr>
                    </thead>
                    <tbody>
                      {reportData.tAccount?.left.rows.map((r, rIdx) => (
                        <tr key={rIdx}>
                          <td>{r.desc}</td>
                          <td className={styles.alignRight}>{r.amount}</td>
                        </tr>
                      ))}
                      <tr className={styles.tAccountTotalRow}>
                        <td><strong>{reportData.tAccount?.left.totalLabel}</strong></td>
                        <td className={styles.alignRight}><strong>{reportData.tAccount?.left.total}</strong></td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <div className={styles.tAccountCol}>
                  <div className={styles.tAccountTitle}>{reportData.tAccount?.right.title}</div>
                  <table className={styles.tAccountTable}>
                    <thead>
                      <tr>
                        <th>Description</th>
                        <th className={styles.alignRight}>Cr.</th>
                        <th className={styles.alignRight}>Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {reportData.tAccount?.right.rows.map((r, rIdx) => (
                        <tr key={rIdx}>
                          <td>{r.desc}</td>
                          <td className={styles.alignRight}>{r.amount}</td>
                          <td className={styles.alignRight}>{r.total || r.amount}</td>
                        </tr>
                      ))}
                      <tr className={styles.tAccountTotalRow}>
                        <td colSpan={2}><strong>{reportData.tAccount?.right.totalLabel}</strong></td>
                        <td className={styles.alignRight}><strong>{reportData.tAccount?.right.total}</strong></td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            ) : reportData.layoutType === 'banquet_order_sheet' ? (
              <div className={styles.banquetOrderSheet}>
                {/* 6-Row Meta Grid */}
                <div className={styles.banquetMetaGrid}>
                  {reportData.banquetOrderSheet?.metaGrid.map((row, rIdx) => (
                    <div key={rIdx} className={styles.banquetMetaRow}>
                      {row.map((cell, cIdx) => (
                        <div key={cIdx} className={styles.banquetMetaCell}>
                          <span className={styles.banquetMetaLabel}>{cell.label}</span>
                          <span className={styles.banquetMetaSeparator}>:</span>
                          <span className={styles.banquetMetaValue}>{cell.value}</span>
                        </div>
                      ))}
                    </div>
                  ))}
                </div>

                {/* 4-Box Remarks Grid */}
                <div className={styles.banquetRemarksGrid}>
                  {reportData.banquetOrderSheet?.remarksGrid.map((box, bIdx) => (
                    <div key={bIdx} className={styles.banquetRemarkBox}>
                      <div className={styles.banquetRemarkTitle}>{box.title}</div>
                      <div className={styles.banquetRemarkContent}>{box.content}</div>
                    </div>
                  ))}
                </div>

                {/* Grouped Menu Items Table */}
                <div className={styles.banquetMenuTableWrap}>
                  <table className={styles.banquetMenuTable}>
                    <thead>
                      <tr>
                        <th>Menu Items</th>
                        <th className={styles.alignCenter}>Quantity</th>
                        <th className={styles.alignRight}>Rate</th>
                        <th className={styles.alignRight}>Disc. Amount</th>
                        <th className={styles.alignRight}>Total</th>
                        <th className={styles.alignRight}>Tax Amount</th>
                      </tr>
                    </thead>
                    <tbody>
                      {reportData.banquetOrderSheet?.menuSections.map((sec, sIdx) => (
                        <React.Fragment key={sIdx}>
                          <tr className={styles.banquetGroupHeaderRow}>
                            <td colSpan={6}>{sec.groupTitle}</td>
                          </tr>
                          {sec.items.map((item, iIdx) => (
                            <tr key={iIdx}>
                              <td>{item.itemName}</td>
                              <td className={styles.alignCenter}>{item.quantity}</td>
                              <td className={styles.alignRight}>{item.rate}</td>
                              <td className={styles.alignRight}>{item.discountAmount}</td>
                              <td className={styles.alignRight}>{item.total}</td>
                              <td className={styles.alignRight}>{item.taxAmount}</td>
                            </tr>
                          ))}
                          <tr className={styles.banquetSubTotalRow}>
                            <td colSpan={4}><strong>Sub Group Total :</strong></td>
                            <td className={styles.alignRight}><strong>{sec.subGroupTotal}</strong></td>
                            <td className={styles.alignRight}><strong>{sec.subGroupTax || ''}</strong></td>
                          </tr>
                        </React.Fragment>
                      ))}
                      <tr className={styles.banquetGroupTotalRow}>
                        <td colSpan={4}><strong>Group Total :</strong></td>
                        <td className={styles.alignRight}><strong>{reportData.banquetOrderSheet?.groupTotal}</strong></td>
                        <td className={styles.alignRight}><strong>{reportData.banquetOrderSheet?.taxTotal}</strong></td>
                      </tr>
                      <tr className={styles.banquetGrandTotalRow}>
                        <td colSpan={4}><strong>Grand Total :</strong></td>
                        <td colSpan={2} className={styles.alignRight}><strong>Rp {reportData.banquetOrderSheet?.grandTotal} (Nett)</strong></td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            ) : (
              <div className={styles.tableWrapper}>
                <table className={`${styles.dataTable} ${reportData.layoutType === 'matrix_grid' ? styles.matrixTable : ''}`}>
                  <thead>
                    {reportData.multiTierHeaders ? (
                      <>
                        <tr>
                          {reportData.multiTierHeaders.topRow.map((th, idx) => (
                            <th
                              key={idx}
                              rowSpan={th.rowSpan || 1}
                              colSpan={th.colSpan || 1}
                              className={`${styles.alignCenter} ${th.colSpan && th.colSpan > 1 ? styles.multiTierGroupHeader : ''}`}
                            >
                              {th.label}
                            </th>
                          ))}
                        </tr>
                        {reportData.multiTierHeaders.secondRow && (
                          <tr>
                            {reportData.multiTierHeaders.secondRow.map((th, idx) => (
                              <th key={idx} className={styles.alignCenter}>
                                {th.label}
                              </th>
                            ))}
                          </tr>
                        )}
                      </>
                    ) : (
                      <tr>
                        {reportData.headers.map((h, hIdx) => {
                          const hLow = h.toLowerCase();
                          const isDayCol = Boolean(reportData.matrixSubheaders && reportData.matrixSubheaders.length > 0 && !isNaN(Number(h)) && h.trim() !== '');
                          const rowSpan = (reportData.matrixSubheaders && reportData.matrixSubheaders.length > 0 && !isDayCol) ? 2 : 1;
                          const isNum =
                            !isDayCol && (
                              hLow.includes('rate') ||
                              hLow.includes('tariff') ||
                              hLow.includes('bill') ||
                              hLow.includes('deposit') ||
                              hLow.includes('balance') ||
                              hLow.includes('revenue') ||
                              hLow.includes('amount') ||
                              hLow.includes('discount') ||
                              hLow.includes('today') ||
                              hLow.includes('ptd') ||
                              hLow.includes('ytd') ||
                              hLow.includes('total') ||
                              hLow === 'debit' ||
                              hLow === 'credit'
                            );
                          const isCenter =
                            isDayCol ||
                            hLow.includes('no') ||
                            hLow.includes('date') ||
                            hLow.includes('pax') ||
                            hLow.includes('time') ||
                            hLow.includes('nights') ||
                            hLow.includes('status');
                          return (
                            <th
                              key={hIdx}
                              rowSpan={rowSpan}
                              className={`${isNum ? styles.alignRight : isCenter ? styles.alignCenter : ''} ${isDayCol ? styles.matrixDayHeader : ''} ${rowSpan === 2 ? styles.matrixMergedHeader : ''}`}
                            >
                              {h}
                            </th>
                          );
                        })}
                      </tr>
                    )}
                    {reportData.matrixSubheaders && reportData.matrixSubheaders.length > 0 && (
                      <tr className={styles.matrixSubheaderRow}>
                        {reportData.matrixSubheaders.map((sub, sIdx) => (
                          <th key={sIdx} className={`${styles.alignCenter} ${styles.matrixDaySubheader}`}>
                            {sub}
                          </th>
                        ))}
                      </tr>
                    )}
                  </thead>
                  <tbody>
                    {reportData.sections && reportData.sections.length > 0 ? (
                      reportData.sections.map((sec, sIdx) => (
                        <React.Fragment key={sIdx}>
                          <tr className={styles.sectionHeaderRow}>
                            <td colSpan={reportData.headers.length}>{sec.title}</td>
                          </tr>
                          {sec.rows.map((r, rIdx) => (
                            <tr key={rIdx}>
                              {r.map((val, cIdx) => {
                                const hLow = reportData.headers[cIdx]?.toLowerCase() || '';
                                const isNum =
                                  hLow.includes('rate') ||
                                  hLow.includes('tariff') ||
                                  hLow.includes('bill') ||
                                  hLow.includes('deposit') ||
                                  hLow.includes('balance') ||
                                  hLow.includes('revenue') ||
                                  hLow.includes('amount') ||
                                  hLow.includes('discount') ||
                                  hLow.includes('today') ||
                                  hLow.includes('ptd') ||
                                  hLow.includes('ytd') ||
                                  hLow.includes('total') ||
                                  hLow === 'debit' ||
                                  hLow === 'credit';
                                const isCenter =
                                  hLow.includes('no') ||
                                  hLow.includes('date') ||
                                  hLow.includes('pax') ||
                                  hLow.includes('time') ||
                                  hLow.includes('nights') ||
                                  hLow.includes('status');
                                return (
                                  <td
                                    key={cIdx}
                                    className={isNum ? styles.alignRight : isCenter ? styles.alignCenter : ''}
                                  >
                                    {val}
                                  </td>
                                );
                              })}
                            </tr>
                          ))}
                          {sec.subtotal && (
                            <tr className={styles.subtotalRow}>
                              <td colSpan={reportData.headers.length}>{sec.subtotal}</td>
                            </tr>
                          )}
                        </React.Fragment>
                      ))
                    ) : reportData.rows.length === 0 ? (
                      <tr>
                        <td colSpan={reportData.headers.length} style={{ textAlign: 'center', padding: 24, color: '#64748b' }}>
                          {emptyMessage}
                        </td>
                      </tr>
                    ) : (
                      reportData.rows.map((r, rIdx) => (
                        <tr key={rIdx}>
                          {r.map((val, cIdx) => {
                            const h = reportData.headers[cIdx] || '';
                            const hLow = h.toLowerCase();
                            const isDayCol = Boolean(reportData.matrixSubheaders && reportData.matrixSubheaders.length > 0 && !isNaN(Number(h)) && h.trim() !== '');
                            const isNum =
                              !isDayCol && (
                                hLow.includes('rate') ||
                                hLow.includes('tariff') ||
                                hLow.includes('bill') ||
                                hLow.includes('deposit') ||
                                hLow.includes('balance') ||
                                hLow.includes('revenue') ||
                                hLow.includes('amount') ||
                                hLow.includes('discount') ||
                                hLow.includes('today') ||
                                hLow.includes('ptd') ||
                                hLow.includes('ytd') ||
                                hLow.includes('total') ||
                                hLow === 'debit' ||
                                hLow === 'credit'
                              );
                            const isCenter =
                              isDayCol ||
                              hLow.includes('no') ||
                              hLow.includes('date') ||
                              hLow.includes('pax') ||
                              hLow.includes('time') ||
                              hLow.includes('nights') ||
                              hLow.includes('status');

                            let extraClass = '';
                            if (isDayCol) {
                              extraClass = styles.matrixDayCell;
                              if (val === 'C') extraClass += ` ${styles.matrixCellInHouse}`;
                              else if (val === 'R') extraClass += ` ${styles.matrixCellReserved}`;
                              else if (val === 'B') extraClass += ` ${styles.matrixCellBlocked}`;
                              else if (val === '-') extraClass += ` ${styles.matrixCellAvailable}`;
                            }

                            return (
                              <td
                                key={cIdx}
                                className={`${isNum ? styles.alignRight : isCenter ? styles.alignCenter : ''} ${extraClass}`}
                              >
                                {val}
                              </td>
                            );
                          })}
                        </tr>
                      ))
                    )}

                    {/* Crystal Reports Grand Total Row */}
                    {reportData.summary.grandTotalValue && (
                      <tr className={styles.grandTotalRow}>
                        <td colSpan={Math.max(1, Math.floor(reportData.headers.length / 2))}>
                          <strong>{reportData.summary.grandTotalLabel || 'Grand Total :'}</strong>
                        </td>
                        <td
                          colSpan={Math.max(1, reportData.headers.length - Math.floor(reportData.headers.length / 2))}
                          className={styles.alignRight}
                        >
                          <strong>{reportData.summary.grandTotalValue}</strong>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}

            {/* Supplementary Summary Tables (e.g. Arrival, Departure & Stay Over) */}
            {reportData.summaryTables && reportData.summaryTables.length > 0 && (
              <div className={styles.summaryTablesWrap}>
                {reportData.summaryTables.map((st, idx) => (
                  <div key={idx} className={styles.summaryTableBox}>
                    <div className={styles.summaryTableTitle}>{st.title}</div>
                    <table className={styles.summaryTable}>
                      <thead>
                        <tr>
                          {st.headers.map((h, hIdx) => (
                            <th key={hIdx} className={hIdx > 0 ? styles.alignRight : ''}>{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {st.rows.map((row, rIdx) => (
                          <tr key={rIdx}>
                            {row.map((cell, cIdx) => (
                              <td key={cIdx} className={cIdx > 0 ? styles.alignRight : ''}>{cell}</td>
                            ))}
                          </tr>
                        ))}
                        {st.totals && (
                          <tr className={styles.summaryTableTotalRow}>
                            {st.totals.map((cell, tIdx) => (
                              <td key={tIdx} className={tIdx > 0 ? styles.alignRight : ''}>
                                <strong>{cell}</strong>
                              </td>
                            ))}
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </main>

      {/* 90% SLIDER DRAWER: PREVIEW PDF */}
      {isPdfSliderOpen && (
        <div className={styles.pdfSliderBackdrop}>
          {/* Backdrop click area to close */}
          <div
            style={{ position: 'absolute', inset: 0, cursor: 'pointer' }}
            onClick={() => setIsPdfSliderOpen(false)}
            title="Klik di luar untuk menutup slider preview PDF"
          />

          {/* 90% Width Drawer Container */}
          <div className={styles.pdfSliderDrawer}>
            {/* Header Control Bar */}
            <div className={styles.pdfSliderHeader}>
              <div className={styles.pdfSliderTitleGroup}>
                <span className={styles.pdfSliderBadge}>
                  <FileText size={12} />
                  <span>PDF</span>
                </span>
                <div className={styles.pdfSliderTitleWrap}>
                  <span className={styles.pdfSliderTitle}>
                    Preview Dokumen PDF: {reportData.title}
                  </span>
                  <span className={styles.pdfSliderSubtitle}>
                    {activeReport.categoryName} &bull; {reportData.criteriaText}
                  </span>
                </div>
              </div>

              {/* Slider Controls: Zoom, Orientation, Download, Print, Close */}
              <div className={styles.pdfSliderControls}>
                {/* Orientation Selector */}
                <div className={styles.pdfControlBtnGroup}>
                  <button
                    type="button"
                    className={`${styles.pdfControlBtnSegment} ${pdfOrientation === 'portrait' ? styles.pdfControlBtnSegmentActive : ''}`}
                    onClick={() => {
                      setManualOrientation(true);
                      setPdfOrientation('portrait');
                    }}
                    title="Tata letak Portrait (A4 Tegak: 210mm × 297mm)"
                  >
                    Portrait
                  </button>
                  <button
                    type="button"
                    className={`${styles.pdfControlBtnSegment} ${pdfOrientation === 'landscape' ? styles.pdfControlBtnSegmentActive : ''}`}
                    onClick={() => {
                      setManualOrientation(true);
                      setPdfOrientation('landscape');
                    }}
                    title="Tata letak Landscape (A4 Lebar: 297mm × 210mm)"
                  >
                    Landscape
                  </button>
                </div>

                {/* Zoom Controls */}
                <div className={styles.pdfControlBtnGroup}>
                  <button
                    type="button"
                    className={styles.pdfControlBtnSegment}
                    onClick={() => setPdfZoom(prev => Math.max(50, prev - 10))}
                    title="Perkecil (Zoom Out)"
                  >
                    <ZoomOut size={13} />
                  </button>
                  <span style={{ fontSize: '11px', fontWeight: 600, color: '#f8fafc', padding: '0 8px' }}>
                    {pdfZoom}%
                  </span>
                  <button
                    type="button"
                    className={styles.pdfControlBtnSegment}
                    onClick={() => setPdfZoom(prev => Math.min(150, prev + 10))}
                    title="Perbesar (Zoom In)"
                  >
                    <ZoomIn size={13} />
                  </button>
                  <button
                    type="button"
                    className={styles.pdfControlBtnSegment}
                    onClick={() => setPdfZoom(100)}
                    title="Reset Zoom ke 100%"
                  >
                    100%
                  </button>
                </div>

                {/* Action Buttons: Unduh PDF, Unduh Word, Unduh Excel */}
                <button
                  type="button"
                  className={styles.pdfControlBtnPrimary}
                  onClick={handleDownloadPdf}
                  disabled={!canExport || isExportingPdf}
                  title="Unduh dokumen dalam format PDF"
                >
                  <Download size={13} className={isExportingPdf ? 'animate-spin' : ''} />
                  <span>{isExportingPdf ? 'Membuat PDF...' : 'Unduh PDF'}</span>
                </button>

                <button
                  type="button"
                  className={styles.pdfControlBtn}
                  onClick={handleExportWord} disabled={!canExport}
                  title="Unduh dokumen dalam format Microsoft Word (.doc)"
                >
                  <FileText size={13} />
                  <span>Unduh Word</span>
                </button>

                <button
                  type="button"
                  className={styles.pdfControlBtn}
                  onClick={handleExportExcel} disabled={!canExport}
                  title="Unduh data dalam format Microsoft Excel (.xlsx)"
                >
                  <FileSpreadsheet size={13} />
                  <span>Unduh Excel</span>
                </button>

                <button
                  type="button"
                  className={styles.pdfCloseBtn}
                  onClick={() => setIsPdfSliderOpen(false)}
                  title="Tutup slider (Esc)"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {/* Slider Body: Dark Canvas with A4 Paper Sheet */}
            <div className={styles.pdfSliderBody}>
              <div
                ref={pdfPaperRef}
                className={`${styles.pdfA4Paper} ${pdfOrientation === 'landscape' ? styles.pdfA4PaperLandscape : styles.pdfA4PaperPortrait}`}
                style={{
                  transform: `scale(${pdfZoom / 100})`,
                }}
              >
                {/* Authentic Crystal Reports Header */}
                <div className={styles.crystalHeader}>
                  <div className={styles.crystalHeaderLeft}>
                    <div>Printed By : {printedBy}</div>
                    <div>Printed Date : {printDateLabel} {printTimeLabel}</div>
                  </div>
                  <div className={styles.crystalHeaderCenter}>
                    <div className={styles.crystalCompany}>{hotelName}</div>
                    <div className={styles.crystalTitle}>{reportData.title}</div>
                  </div>
                  <div className={styles.crystalHeaderRight}>
                    <div>Page : 1</div>
                  </div>
                </div>

                {/* Crystal Criteria Box */}
                {reportData.criteriaText && (
                  <div className={styles.crystalCriteriaBox}>
                    {reportData.criteriaText}
                  </div>
                )}

                {/* Crystal Reports Main Data Section (Specialized Non-Table or Standard Table) */}
                {reportData.layoutType === 'room_status_buckets' ? (
                  <div className={styles.roomBucketsContainer}>
                    <div className={styles.roomBucketsGrid}>
                      {reportData.roomBuckets?.map((bucket, bIdx) => (
                        <div key={bIdx} className={styles.roomBucketCard}>
                          <div className={styles.roomBucketHeader}>
                            <span className={styles.roomBucketTitle}>{bucket.category}</span>
                            <span className={styles.roomBucketCount}>({bucket.count})</span>
                          </div>
                          <div className={styles.roomBucketPills}>
                            {bucket.rooms.length > 0 ? (
                              bucket.rooms.map((rm, rmIdx) => (
                                <span key={rmIdx} className={styles.roomPill}>{rm}</span>
                              ))
                            ) : (
                              <span className={styles.roomEmptyText}>- None -</span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : reportData.layoutType === 'rate_card_nested' ? (
                  <div className={styles.rateCardsContainer}>
                    {reportData.nestedCards?.map((card, cIdx) => (
                      <div key={cIdx} className={styles.rateCardBox}>
                        <div className={styles.rateCardHeader}>
                          <div className={styles.rateCardTitle}>{card.title}</div>
                          <div className={styles.rateCardMeta}>
                            {Object.entries(card.meta).map(([mKey, mVal]) => (
                              <span key={mKey} className={styles.rateCardMetaItem}>
                                <strong>{mKey}:</strong> {mVal}
                              </span>
                            ))}
                          </div>
                        </div>
                        <table className={styles.rateCardTable}>
                          <thead>
                            <tr>
                              {card.headers.map((h, hIdx) => (
                                <th key={hIdx} className={hIdx > 0 ? styles.alignRight : ''}>{h}</th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {card.rows.map((row, rIdx) => (
                              <tr key={rIdx}>
                                {row.map((cell, cellIdx) => (
                                  <td key={cellIdx} className={cellIdx > 0 ? styles.alignRight : ''}>{cell}</td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ))}
                  </div>
                ) : reportData.layoutType === 'daily_flash_t_account' ? (
                  <div className={styles.tAccountWrap}>
                    <div className={styles.tAccountCol}>
                      <div className={styles.tAccountTitle}>{reportData.tAccount?.left.title}</div>
                      <table className={styles.tAccountTable}>
                        <thead>
                          <tr>
                            <th>Description</th>
                            <th className={styles.alignRight}>Dr.</th>
                          </tr>
                        </thead>
                        <tbody>
                          {reportData.tAccount?.left.rows.map((r, rIdx) => (
                            <tr key={rIdx}>
                              <td>{r.desc}</td>
                              <td className={styles.alignRight}>{r.amount}</td>
                            </tr>
                          ))}
                          <tr className={styles.tAccountTotalRow}>
                            <td><strong>{reportData.tAccount?.left.totalLabel}</strong></td>
                            <td className={styles.alignRight}><strong>{reportData.tAccount?.left.total}</strong></td>
                          </tr>
                        </tbody>
                      </table>
                    </div>

                    <div className={styles.tAccountCol}>
                      <div className={styles.tAccountTitle}>{reportData.tAccount?.right.title}</div>
                      <table className={styles.tAccountTable}>
                        <thead>
                          <tr>
                            <th>Description</th>
                            <th className={styles.alignRight}>Cr.</th>
                            <th className={styles.alignRight}>Total</th>
                          </tr>
                        </thead>
                        <tbody>
                          {reportData.tAccount?.right.rows.map((r, rIdx) => (
                            <tr key={rIdx}>
                              <td>{r.desc}</td>
                              <td className={styles.alignRight}>{r.amount}</td>
                              <td className={styles.alignRight}>{r.total || r.amount}</td>
                            </tr>
                          ))}
                          <tr className={styles.tAccountTotalRow}>
                            <td colSpan={2}><strong>{reportData.tAccount?.right.totalLabel}</strong></td>
                            <td className={styles.alignRight}><strong>{reportData.tAccount?.right.total}</strong></td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </div>
                ) : reportData.layoutType === 'banquet_order_sheet' ? (
                  <div className={styles.banquetOrderSheet}>
                    {/* 6-Row Meta Grid */}
                    <div className={styles.banquetMetaGrid}>
                      {reportData.banquetOrderSheet?.metaGrid.map((row, rIdx) => (
                        <div key={rIdx} className={styles.banquetMetaRow}>
                          {row.map((cell, cIdx) => (
                            <div key={cIdx} className={styles.banquetMetaCell}>
                              <span className={styles.banquetMetaLabel}>{cell.label}</span>
                              <span className={styles.banquetMetaSeparator}>:</span>
                              <span className={styles.banquetMetaValue}>{cell.value}</span>
                            </div>
                          ))}
                        </div>
                      ))}
                    </div>

                    {/* 4-Box Remarks Grid */}
                    <div className={styles.banquetRemarksGrid}>
                      {reportData.banquetOrderSheet?.remarksGrid.map((box, bIdx) => (
                        <div key={bIdx} className={styles.banquetRemarkBox}>
                          <div className={styles.banquetRemarkTitle}>{box.title}</div>
                          <div className={styles.banquetRemarkContent}>{box.content}</div>
                        </div>
                      ))}
                    </div>

                    {/* Grouped Menu Items Table */}
                    <div className={styles.banquetMenuTableWrap}>
                      <table className={styles.banquetMenuTable}>
                        <thead>
                          <tr>
                            <th>Menu Items</th>
                            <th className={styles.alignCenter}>Quantity</th>
                            <th className={styles.alignRight}>Rate</th>
                            <th className={styles.alignRight}>Disc. Amount</th>
                            <th className={styles.alignRight}>Total</th>
                            <th className={styles.alignRight}>Tax Amount</th>
                          </tr>
                        </thead>
                        <tbody>
                          {reportData.banquetOrderSheet?.menuSections.map((sec, sIdx) => (
                            <React.Fragment key={sIdx}>
                              <tr className={styles.banquetGroupHeaderRow}>
                                <td colSpan={6}>{sec.groupTitle}</td>
                              </tr>
                              {sec.items.map((item, iIdx) => (
                                <tr key={iIdx}>
                                  <td>{item.itemName}</td>
                                  <td className={styles.alignCenter}>{item.quantity}</td>
                                  <td className={styles.alignRight}>{item.rate}</td>
                                  <td className={styles.alignRight}>{item.discountAmount}</td>
                                  <td className={styles.alignRight}>{item.total}</td>
                                  <td className={styles.alignRight}>{item.taxAmount}</td>
                                </tr>
                              ))}
                              <tr className={styles.banquetSubTotalRow}>
                                <td colSpan={4}><strong>Sub Group Total :</strong></td>
                                <td className={styles.alignRight}><strong>{sec.subGroupTotal}</strong></td>
                                <td className={styles.alignRight}><strong>{sec.subGroupTax || ''}</strong></td>
                              </tr>
                            </React.Fragment>
                          ))}
                          <tr className={styles.banquetGroupTotalRow}>
                            <td colSpan={4}><strong>Group Total :</strong></td>
                            <td className={styles.alignRight}><strong>{reportData.banquetOrderSheet?.groupTotal}</strong></td>
                            <td className={styles.alignRight}><strong>{reportData.banquetOrderSheet?.taxTotal}</strong></td>
                          </tr>
                          <tr className={styles.banquetGrandTotalRow}>
                            <td colSpan={4}><strong>Grand Total :</strong></td>
                            <td colSpan={2} className={styles.alignRight}><strong>Rp {reportData.banquetOrderSheet?.grandTotal} (Nett)</strong></td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </div>
                ) : (
                  <table className={`${styles.dataTable} ${reportData.layoutType === 'matrix_grid' ? styles.matrixTable : ''}`}>
                    <thead>
                      {reportData.multiTierHeaders ? (
                        <>
                          <tr>
                            {reportData.multiTierHeaders.topRow.map((th, idx) => (
                              <th
                                key={idx}
                                rowSpan={th.rowSpan || 1}
                                colSpan={th.colSpan || 1}
                                className={`${styles.alignCenter} ${th.colSpan && th.colSpan > 1 ? styles.multiTierGroupHeader : ''}`}
                              >
                                {th.label}
                              </th>
                            ))}
                          </tr>
                          {reportData.multiTierHeaders.secondRow && (
                            <tr>
                              {reportData.multiTierHeaders.secondRow.map((th, idx) => (
                                <th key={idx} className={styles.alignCenter}>
                                  {th.label}
                                </th>
                              ))}
                            </tr>
                          )}
                        </>
                      ) : (
                        <tr>
                          {reportData.headers.map((h, i) => {
                            const hLow = h.toLowerCase();
                            const isDayCol = Boolean(reportData.matrixSubheaders && reportData.matrixSubheaders.length > 0 && !isNaN(Number(h)) && h.trim() !== '');
                            const rowSpan = (reportData.matrixSubheaders && reportData.matrixSubheaders.length > 0 && !isDayCol) ? 2 : 1;
                            const isNum =
                              !isDayCol && (
                                hLow.includes('rate') ||
                                hLow.includes('tariff') ||
                                hLow.includes('bill') ||
                                hLow.includes('deposit') ||
                                hLow.includes('balance') ||
                                hLow.includes('revenue') ||
                                hLow.includes('amount') ||
                                hLow.includes('discount') ||
                                hLow.includes('today') ||
                                hLow.includes('ptd') ||
                                hLow.includes('ytd') ||
                                hLow.includes('total') ||
                                hLow === 'debit' ||
                                hLow === 'credit'
                              );
                            const isCenter =
                              isDayCol ||
                              hLow.includes('no') ||
                              hLow.includes('date') ||
                              hLow.includes('pax') ||
                              hLow.includes('time') ||
                              hLow.includes('nights') ||
                              hLow.includes('status');
                            return (
                              <th
                                key={i}
                                rowSpan={rowSpan}
                                className={`${isNum ? styles.alignRight : isCenter ? styles.alignCenter : ''} ${isDayCol ? styles.matrixDayHeader : ''} ${rowSpan === 2 ? styles.matrixMergedHeader : ''}`}
                              >
                                {h}
                              </th>
                            );
                          })}
                        </tr>
                      )}
                      {reportData.matrixSubheaders && reportData.matrixSubheaders.length > 0 && (
                        <tr className={styles.matrixSubheaderRow}>
                          {reportData.matrixSubheaders.map((sub, sIdx) => (
                            <th key={sIdx} className={`${styles.alignCenter} ${styles.matrixDaySubheader}`}>
                              {sub}
                            </th>
                          ))}
                        </tr>
                      )}
                    </thead>
                    <tbody>
                      {reportData.sections && reportData.sections.length > 0 ? (
                        reportData.sections.map((section, sIdx) => (
                          <React.Fragment key={sIdx}>
                            <tr className={styles.sectionHeaderRow}>
                              <td colSpan={reportData.headers.length} className={styles.sectionTitleCell}>
                                {section.title}
                              </td>
                            </tr>
                            {section.rows.map((row, rIdx) => (
                              <tr key={rIdx}>
                                {row.map((cell, cIdx) => (
                                  <td key={cIdx}>{cell}</td>
                                ))}
                              </tr>
                            ))}
                            {section.subtotal && (
                              <tr className={styles.subtotalRow}>
                                <td colSpan={reportData.headers.length} className={styles.subtotalCell}>
                                  {section.subtotal}
                                </td>
                              </tr>
                            )}
                          </React.Fragment>
                        ))
                      ) : reportData.rows.length === 0 ? (
                        <tr>
                          <td colSpan={reportData.headers.length} style={{ textAlign: 'center', padding: 24, color: '#64748b' }}>
                            {emptyMessage}
                          </td>
                        </tr>
                      ) : (
                        reportData.rows.map((row, rIdx) => (
                          <tr key={rIdx}>
                            {row.map((cell, cIdx) => {
                              const h = reportData.headers[cIdx] || '';
                              const hLow = h.toLowerCase();
                              const isDayCol = Boolean(reportData.matrixSubheaders && reportData.matrixSubheaders.length > 0 && !isNaN(Number(h)) && h.trim() !== '');
                              const isNum =
                                !isDayCol && (
                                  hLow.includes('rate') ||
                                  hLow.includes('tariff') ||
                                  hLow.includes('bill') ||
                                  hLow.includes('deposit') ||
                                  hLow.includes('balance') ||
                                  hLow.includes('revenue') ||
                                  hLow.includes('amount') ||
                                  hLow.includes('discount') ||
                                  hLow.includes('today') ||
                                  hLow.includes('ptd') ||
                                  hLow.includes('ytd') ||
                                  hLow.includes('total') ||
                                  hLow === 'debit' ||
                                  hLow === 'credit'
                                );
                              const isCenter =
                                isDayCol ||
                                hLow.includes('no') ||
                                hLow.includes('date') ||
                                hLow.includes('pax') ||
                                hLow.includes('time') ||
                                hLow.includes('nights') ||
                                hLow.includes('status');

                              let extraClass = '';
                              if (isDayCol) {
                                extraClass = styles.matrixDayCell;
                                if (cell === 'C') extraClass += ` ${styles.matrixCellInHouse}`;
                                else if (cell === 'R') extraClass += ` ${styles.matrixCellReserved}`;
                                else if (cell === 'B') extraClass += ` ${styles.matrixCellBlocked}`;
                                else if (cell === '-') extraClass += ` ${styles.matrixCellAvailable}`;
                              }

                              return (
                                <td
                                  key={cIdx}
                                  className={`${isNum ? styles.alignRight : isCenter ? styles.alignCenter : ''} ${extraClass}`}
                                >
                                  {cell}
                                </td>
                              );
                            })}
                          </tr>
                        ))
                      )}
                    </tbody>
                    {reportData.summary.grandTotalValue && (
                      <tfoot>
                        <tr className={styles.grandTotalRow}>
                          <td colSpan={Math.max(1, Math.floor(reportData.headers.length / 2))}>
                            <strong>{reportData.summary.grandTotalLabel || 'Grand Total :'}</strong>
                          </td>
                          <td
                            colSpan={Math.max(1, reportData.headers.length - Math.floor(reportData.headers.length / 2))}
                            className={styles.alignRight}
                          >
                            <strong>{reportData.summary.grandTotalValue}</strong>
                          </td>
                        </tr>
                      </tfoot>
                    )}
                  </table>
                )}

                {/* Supplementary Summary Tables (e.g. Arrival, Departure & Stay Over) */}
                {reportData.summaryTables && reportData.summaryTables.length > 0 && (
                  <div className={styles.summaryTablesWrap}>
                    {reportData.summaryTables.map((st, idx) => (
                      <div key={idx} className={styles.summaryTableBox}>
                        <div className={styles.summaryTableTitle}>{st.title}</div>
                        <table className={styles.summaryTable}>
                          <thead>
                            <tr>
                              {st.headers.map((h, hIdx) => (
                                <th key={hIdx} className={hIdx > 0 ? styles.alignRight : ''}>{h}</th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {st.rows.map((row, rIdx) => (
                              <tr key={rIdx}>
                                {row.map((cell, cIdx) => (
                                  <td key={cIdx} className={cIdx > 0 ? styles.alignRight : ''}>{cell}</td>
                                ))}
                              </tr>
                            ))}
                            {st.totals && (
                              <tr className={styles.summaryTableTotalRow}>
                                {st.totals.map((cell, tIdx) => (
                                  <td key={tIdx} className={tIdx > 0 ? styles.alignRight : ''}>
                                    <strong>{cell}</strong>
                                  </td>
                                ))}
                              </tr>
                            )}
                          </tbody>
                        </table>
                      </div>
                    ))}
                  </div>
                )}

                {/* End of Report notice */}
                <div className={styles.pdfFooterInfo}>
                  *** END OF REPORT ***
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function HotelReportsPage() {
  return (
    <Suspense fallback={<div className="erp-loading"><RefreshCw className="animate-spin" /> Memuat Laporan...</div>}>
      <HotelReportsView />
    </Suspense>
  );
}
