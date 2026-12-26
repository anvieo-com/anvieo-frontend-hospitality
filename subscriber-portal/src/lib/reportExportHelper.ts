import * as XLSX from 'xlsx';
import { CrystalReportDataResult } from './hotelReportCatalog';

// Helper to escape HTML characters for Word export
function escapeXml(unsafe: any): string {
  if (unsafe === null || unsafe === undefined) return '';
  const str = String(unsafe);
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

// Helper to trigger browser file download from Blob
function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, 200);
}

/**
 * Ekspor data laporan Crystal Report ke format Microsoft Excel (.xlsx)
 */
export function exportReportToExcel(
  reportData: CrystalReportDataResult,
  filename: string
) {
  const wb = XLSX.utils.book_new();
  const aoa: (string | number)[][] = [];

  // Metadata Header
  if (reportData.companyName) aoa.push([reportData.companyName]);
  if (reportData.title) aoa.push([reportData.title]);
  if (reportData.criteriaText) aoa.push([`Kriteria: ${reportData.criteriaText}`]);
  aoa.push([]); // blank separator

  // Headers
  if (reportData.headers && reportData.headers.length > 0) {
    aoa.push(reportData.headers);
  }

  // Rows or Sections
  if (reportData.sections && reportData.sections.length > 0) {
    reportData.sections.forEach(sec => {
      aoa.push([`--- ${sec.title} ---`]);
      sec.rows.forEach(r => aoa.push(r));
      if (sec.subtotal) {
        aoa.push([`Subtotal: ${sec.subtotal}`]);
      }
      aoa.push([]);
    });
  } else if (reportData.rows && reportData.rows.length > 0) {
    reportData.rows.forEach(r => aoa.push(r));
  }

  // Grand Total
  if (reportData.summary?.grandTotalValue) {
    aoa.push([]);
    const totalRow: (string | number)[] = [reportData.summary.grandTotalLabel || 'Grand Total:'];
    const colCount = reportData.headers?.length || 2;
    for (let i = 1; i < colCount - 1; i++) {
      totalRow.push('');
    }
    totalRow.push(reportData.summary.grandTotalValue);
    aoa.push(totalRow);
  }

  // Supplementary Summary Tables (e.g. Arrival, Departure & Stay Over)
  if (reportData.summaryTables && reportData.summaryTables.length > 0) {
    aoa.push([]);
    aoa.push([]);
    reportData.summaryTables.forEach(st => {
      aoa.push([`[ ${st.title} ]`]);
      aoa.push(st.headers);
      st.rows.forEach(r => aoa.push(r));
      if (st.totals) {
        aoa.push(st.totals);
      }
      aoa.push([]);
    });
  }

  const ws = XLSX.utils.aoa_to_sheet(aoa);

  // Auto-fit column widths
  const maxCols = Math.max(...aoa.map(r => r.length), 1);
  const colWidths = Array(maxCols).fill({ wch: 15 });
  for (let c = 0; c < maxCols; c++) {
    let maxLen = 12;
    for (let r = 0; r < aoa.length; r++) {
      const val = aoa[r]?.[c];
      if (val !== undefined && val !== null) {
        const len = String(val).length;
        if (len > maxLen) maxLen = Math.min(len, 40);
      }
    }
    colWidths[c] = { wch: maxLen + 2 };
  }
  ws['!cols'] = colWidths;

  const validName = filename.endsWith('.xlsx') ? filename : `${filename}.xlsx`;
  XLSX.utils.book_append_sheet(wb, ws, 'Laporan');
  XLSX.writeFile(wb, validName);
}

/**
 * Ekspor data laporan Crystal Report ke format Microsoft Word (.doc)
 * Dokumen HTML berstandar Office XML yang didukung Microsoft Word, LibreOffice, WPS, dan Google Docs.
 */
export function exportReportToWord(
  reportData: CrystalReportDataResult,
  filename: string,
  options?: {
    orientation?: 'portrait' | 'landscape';
    printedBy?: string;
    printDate?: string;
  }
) {
  const isLandscape = options?.orientation === 'landscape';
  const printedBy = options?.printedBy || 'OPERATOR HOTEL';
  const printDate = options?.printDate || new Date().toLocaleString('id-ID');
  const validFilename = filename.endsWith('.doc') ? filename : `${filename}.doc`;

  let tableContentHtml = '';

  // Main Headers
  tableContentHtml += '<thead><tr>';
  (reportData.headers || []).forEach((h, idx) => {
    tableContentHtml += `<th style="text-align: ${idx === 0 ? 'left' : 'right'};">${escapeXml(h)}</th>`;
  });
  tableContentHtml += '</tr></thead><tbody>';

  // Sections or Rows
  if (reportData.sections && reportData.sections.length > 0) {
    reportData.sections.forEach(sec => {
      tableContentHtml += `<tr style="background-color: #f1f5f9; font-weight: bold;"><td colspan="${reportData.headers.length}" style="padding: 6px 8px; color: #1e3a8a;">${escapeXml(sec.title)}</td></tr>`;
      sec.rows.forEach(r => {
        tableContentHtml += '<tr>';
        r.forEach((cell, cIdx) => {
          tableContentHtml += `<td style="text-align: ${cIdx === 0 ? 'left' : 'right'};">${escapeXml(cell)}</td>`;
        });
        tableContentHtml += '</tr>';
      });
      if (sec.subtotal) {
        tableContentHtml += `<tr style="background-color: #f8fafc; font-weight: bold; border-top: 1px solid #cbd5e1;"><td colspan="${reportData.headers.length}" style="text-align: right; padding: 6px 8px;">Subtotal: ${escapeXml(sec.subtotal)}</td></tr>`;
      }
    });
  } else if (reportData.rows && reportData.rows.length > 0) {
    reportData.rows.forEach(r => {
      tableContentHtml += '<tr>';
      r.forEach((cell, cIdx) => {
        tableContentHtml += `<td style="text-align: ${cIdx === 0 ? 'left' : 'right'};">${escapeXml(cell)}</td>`;
      });
      tableContentHtml += '</tr>';
    });
  } else {
    tableContentHtml += `<tr><td colspan="${reportData.headers.length}" style="text-align: center; color: #64748b; padding: 12px;">Tidak ada data laporan.</td></tr>`;
  }
  tableContentHtml += '</tbody>';

  // Grand Total
  if (reportData.summary?.grandTotalValue) {
    const halfCols = Math.max(1, Math.floor(reportData.headers.length / 2));
    const restCols = Math.max(1, reportData.headers.length - halfCols);
    tableContentHtml += `
      <tfoot>
        <tr style="border-top: 2pt solid #0f172a; border-bottom: 2pt solid #0f172a; font-weight: bold; background-color: #f1f5f9;">
          <td colspan="${halfCols}" style="padding: 8px 10px;">${escapeXml(reportData.summary.grandTotalLabel || 'Grand Total :')}</td>
          <td colspan="${restCols}" style="text-align: right; padding: 8px 10px;">${escapeXml(reportData.summary.grandTotalValue)}</td>
        </tr>
      </tfoot>
    `;
  }

  // Summary Tables (if any)
  let summaryTablesHtml = '';
  if (reportData.summaryTables && reportData.summaryTables.length > 0) {
    summaryTablesHtml += '<div style="margin-top: 24px;">';
    reportData.summaryTables.forEach(st => {
      summaryTablesHtml += `
        <h4 style="margin: 14px 0 6px 0; color: #1e3a8a; font-size: 10pt; font-weight: bold;">${escapeXml(st.title)}</h4>
        <table style="width: 100%; border-collapse: collapse; margin-bottom: 12px; font-size: 9pt;">
          <thead>
            <tr style="background-color: #f1f5f9; border-top: 1pt solid #0f172a; border-bottom: 1pt solid #0f172a;">
              ${st.headers.map((h, hIdx) => `<th style="padding: 5px 8px; text-align: ${hIdx === 0 ? 'left' : 'right'};">${escapeXml(h)}</th>`).join('')}
            </tr>
          </thead>
          <tbody>
            ${st.rows.map(row => `
              <tr style="border-bottom: 1px solid #e2e8f0;">
                ${row.map((cell, cIdx) => `<td style="padding: 4px 8px; text-align: ${cIdx === 0 ? 'left' : 'right'};">${escapeXml(cell)}</td>`).join('')}
              </tr>
            `).join('')}
            ${st.totals ? `
              <tr style="border-top: 1.5pt solid #0f172a; font-weight: bold; background-color: #f8fafc;">
                ${st.totals.map((t, tIdx) => `<td style="padding: 5px 8px; text-align: ${tIdx === 0 ? 'left' : 'right'};">${escapeXml(t)}</td>`).join('')}
              </tr>
            ` : ''}
          </tbody>
        </table>
      `;
    });
    summaryTablesHtml += '</div>';
  }

  const wordHtml = `
<html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
<head>
  <meta charset='utf-8'>
  <title>${escapeXml(reportData.title)}</title>
  <!--[if gte mso 9]>
  <xml>
    <w:WordDocument>
      <w:View>Print</w:View>
      <w:Zoom>100</w:Zoom>
      <w:DoNotOptimizeForBrowser/>
    </w:WordDocument>
  </xml>
  <![endif]-->
  <style>
    @page Section1 {
      size: ${isLandscape ? '297mm 210mm' : '210mm 297mm'};
      mso-page-orientation: ${isLandscape ? 'landscape' : 'portrait'};
      margin: 15mm 15mm 15mm 15mm;
      mso-header-margin: 10mm;
      mso-footer-margin: 10mm;
    }
    div.Section1 {
      page: Section1;
    }
    body {
      font-family: Arial, Helvetica, sans-serif;
      font-size: 9.5pt;
      color: #000000;
      line-height: 1.25;
    }
    .header-table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 14px;
      border-bottom: 1.5pt solid #000000;
      padding-bottom: 8px;
    }
    .header-table td {
      border: none !important;
      padding: 2px 4px;
      vertical-align: top;
    }
    .company {
      font-size: 13pt;
      font-weight: bold;
      text-transform: uppercase;
      text-align: center;
    }
    .title {
      font-size: 11pt;
      font-weight: bold;
      text-align: center;
      margin-top: 2px;
    }
    .criteria {
      font-size: 8.5pt;
      font-style: italic;
      color: #333333;
      margin-bottom: 8px;
    }
    table.data-table {
      width: 100%;
      border-collapse: collapse;
      margin-top: 8px;
      margin-bottom: 12px;
      font-size: 9pt;
    }
    table.data-table th {
      border-top: 1.5pt solid #000000;
      border-bottom: 1.5pt solid #000000;
      padding: 6px 6px;
      background-color: #f8fafc;
      font-weight: bold;
    }
    table.data-table td {
      border-bottom: 1px solid #e5e7eb;
      padding: 5px 6px;
    }
    .footer {
      margin-top: 24px;
      text-align: center;
      font-size: 8.5pt;
      color: #666666;
      border-top: 1px dashed #cccccc;
      padding-top: 6px;
    }
  </style>
</head>
<body>
  <div class="Section1">
    <table class="header-table">
      <tr>
        <td style="width: 30%; font-size: 8pt; color: #444444;">
          <div>Printed By: ${escapeXml(printedBy)}</div>
          <div>Printed Date: ${escapeXml(printDate)}</div>
        </td>
        <td style="width: 40%; text-align: center;">
          <div class="company">${escapeXml(reportData.companyName)}</div>
          <div class="title">${escapeXml(reportData.title)}</div>
        </td>
        <td style="width: 30%; text-align: right; font-size: 8pt; color: #444444;">
          <div>Hal: 1</div>
        </td>
      </tr>
    </table>

    ${reportData.criteriaText ? `<div class="criteria">Criteria: ${escapeXml(reportData.criteriaText)}</div>` : ''}

    <table class="data-table">
      ${tableContentHtml}
    </table>

    ${summaryTablesHtml}

    <div class="footer">
      *** END OF REPORT ***
    </div>
  </div>
</body>
</html>
  `;

  const blob = new Blob(['\ufeff' + wordHtml], { type: 'application/msword;charset=utf-8' });
  downloadBlob(blob, validFilename);
}

/**
 * Ekspor tabel generik ke format Microsoft Excel (.xlsx) untuk halaman laporan lainnya (Finance, Project, CRM, dll.)
 */
export function exportGenericTableToExcel(options: {
  filename: string;
  title: string;
  subtitle?: string;
  companyName?: string;
  headers: string[];
  rows: (string | number)[][];
  totals?: (string | number)[];
}) {
  const wb = XLSX.utils.book_new();
  const aoa: (string | number)[][] = [];

  if (options.companyName) aoa.push([options.companyName]);
  aoa.push([options.title]);
  if (options.subtitle) aoa.push([options.subtitle]);
  aoa.push([]);

  aoa.push(options.headers);
  options.rows.forEach(r => aoa.push(r));

  if (options.totals) {
    aoa.push([]);
    aoa.push(options.totals);
  }

  const ws = XLSX.utils.aoa_to_sheet(aoa);

  // Column widths
  const maxCols = Math.max(...aoa.map(r => r.length), 1);
  const colWidths = Array(maxCols).fill({ wch: 15 });
  for (let c = 0; c < maxCols; c++) {
    let maxLen = 12;
    for (let r = 0; r < aoa.length; r++) {
      const val = aoa[r]?.[c];
      if (val !== undefined && val !== null) {
        const len = String(val).length;
        if (len > maxLen) maxLen = Math.min(len, 35);
      }
    }
    colWidths[c] = { wch: maxLen + 2 };
  }
  ws['!cols'] = colWidths;

  const validName = options.filename.endsWith('.xlsx') ? options.filename : `${options.filename}.xlsx`;
  XLSX.utils.book_append_sheet(wb, ws, 'Data');
  XLSX.writeFile(wb, validName);
}

/**
 * Ekspor tabel generik ke format Microsoft Word (.doc) untuk halaman laporan lainnya (Finance, Project, CRM, dll.)
 */
export function exportGenericTableToWord(options: {
  filename: string;
  title: string;
  subtitle?: string;
  companyName?: string;
  headers: string[];
  rows: (string | number)[][];
  totals?: (string | number)[];
  orientation?: 'portrait' | 'landscape';
}) {
  const isLandscape = options.orientation === 'landscape';
  const validFilename = options.filename.endsWith('.doc') ? options.filename : `${options.filename}.doc`;

  const wordHtml = `
<html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
<head>
  <meta charset='utf-8'>
  <title>${escapeXml(options.title)}</title>
  <!--[if gte mso 9]>
  <xml>
    <w:WordDocument>
      <w:View>Print</w:View>
      <w:Zoom>100</w:Zoom>
    </w:WordDocument>
  </xml>
  <![endif]-->
  <style>
    @page Section1 {
      size: ${isLandscape ? '297mm 210mm' : '210mm 297mm'};
      mso-page-orientation: ${isLandscape ? 'landscape' : 'portrait'};
      margin: 15mm;
    }
    div.Section1 { page: Section1; }
    body { font-family: Arial, sans-serif; font-size: 10pt; color: #111827; }
    .company { font-size: 12pt; font-weight: bold; color: #475569; text-transform: uppercase; }
    .title { font-size: 14pt; font-weight: bold; color: #0f172a; margin-top: 2px; }
    .subtitle { font-size: 9pt; color: #64748b; margin-top: 4px; margin-bottom: 12px; }
    table { width: 100%; border-collapse: collapse; margin-top: 12px; font-size: 9pt; }
    th { background: #f1f5f9; border-top: 1.5pt solid #0f172a; border-bottom: 1.5pt solid #0f172a; padding: 6px 8px; font-weight: bold; }
    td { border-bottom: 1px solid #e2e8f0; padding: 5px 8px; }
    tr.total-row td { font-weight: bold; border-top: 2pt solid #0f172a; border-bottom: 2pt solid #0f172a; background: #f8fafc; }
  </style>
</head>
<body>
  <div class="Section1">
    ${options.companyName ? `<div class="company">${escapeXml(options.companyName)}</div>` : ''}
    <div class="title">${escapeXml(options.title)}</div>
    ${options.subtitle ? `<div class="subtitle">${escapeXml(options.subtitle)}</div>` : ''}
    <table>
      <thead>
        <tr>
          ${options.headers.map((h, i) => `<th style="text-align: ${i === 0 ? 'left' : 'right'};">${escapeXml(h)}</th>`).join('')}
        </tr>
      </thead>
      <tbody>
        ${options.rows.map(row => `
          <tr>
            ${row.map((cell, i) => `<td style="text-align: ${i === 0 ? 'left' : 'right'};">${escapeXml(cell)}</td>`).join('')}
          </tr>
        `).join('')}
      </tbody>
      ${options.totals ? `
        <tfoot>
          <tr class="total-row">
            ${options.totals.map((t, i) => `<td style="text-align: ${i === 0 ? 'left' : 'right'};">${escapeXml(t)}</td>`).join('')}
          </tr>
        </tfoot>
      ` : ''}
    </table>
  </div>
</body>
</html>
  `;

  const blob = new Blob(['\ufeff' + wordHtml], { type: 'application/msword;charset=utf-8' });
  downloadBlob(blob, validFilename);
}

/**
 * Ekspor elemen HTML secara langsung ke dokumen PDF (.pdf) dengan rasio presisi tinggi
 */
export async function exportElementToPdf(
  element: HTMLElement,
  filename: string,
  orientation: 'portrait' | 'landscape' = 'portrait'
) {
  const html2canvasModule = await import('html2canvas');
  const html2canvas = html2canvasModule.default || html2canvasModule;
  const { jsPDF } = await import('jspdf');

  const canvas = await html2canvas(element, {
    scale: 2,
    useCORS: true,
    logging: false,
    backgroundColor: '#ffffff',
    onclone: (_document, report) => {
      if (!report.querySelector('.erp-grid-scroll')) return;
      report.classList.add('erp-finance-export');
    },
  });

  const isLandscape = orientation === 'landscape';
  const pdfWidth = isLandscape ? 297 : 210;
  const pdfHeight = isLandscape ? 210 : 297;
  const margin = 5;
  const contentWidth = pdfWidth - (margin * 2);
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

  pdf.addImage(imgData, 'JPEG', margin, position, imgWidth, imgHeight, undefined, 'FAST');
  heightLeft -= pageContentHeight;

  while (heightLeft > 3) {
    position = position - pageContentHeight;
    pdf.addPage('a4', isLandscape ? 'landscape' : 'portrait');
    pdf.addImage(imgData, 'JPEG', margin, position, imgWidth, imgHeight, undefined, 'FAST');
    heightLeft -= pageContentHeight;
  }

  const validName = filename.endsWith('.pdf') ? filename : `${filename}.pdf`;
  pdf.save(validName);
}

