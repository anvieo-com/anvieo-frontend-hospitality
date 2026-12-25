"use client";

import React, { useState, useEffect } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import {
  Sparkles, MessageSquare, FileText, CheckCircle2, X, Send,
  Bot, RefreshCw, Upload, ArrowRight, Share2, PhoneCall, ShieldCheck,
  ExternalLink, ArrowUpRight, BarChart3, TrendingUp, Copy, Check
} from "lucide-react";
import { api } from "@/lib/accountingApi";

function cleanClientSymbols(text: string): string {
  if (!text) return "";
  return text
    .replace(/\$\s*\\(?:to|rightarrow)\s*\$|\\(?:to|rightarrow)\b/g, " → ")
    .replace(/\$\s*\\Rightarrow\s*\$|\\Rightarrow\b/g, " ⇒ ")
    .replace(/\$\s*\\times\s*\$|\\times\b/g, " × ")
    .replace(/\$\s*\\approx\s*\$|\\approx\b/g, " ≈ ")
    .replace(/\$\s*\\le(?:q)?\s*\$|\\le(?:q)?\b/g, " ≤ ")
    .replace(/\$\s*\\ge(?:q)?\s*\$|\\ge(?:q)?\b/g, " ≥ ")
    .replace(/\$\s*\\neq\s*\$|\\neq\b/g, " ≠ ")
    .replace(/\$\s*\\pm\s*\$|\\pm\b/g, " ± ")
    .replace(/\$\s*\\bullet\s*\$|\\bullet\b/g, "•")
    .replace(/\$\$([^\$]+)\$\$/g, "$1")
    .replace(/\$([^\$\n]+)\$/g, "$1")
    .replace(/\$/g, "")
    .replace(/\\text\{([^}]+)\}/g, "$1")
    .replace(/\\frac\{([^}]+)\}\{([^}]+)\}/g, "$1 / $2")
    .replace(/\\([a-zA-Z]+)/g, "$1")
    .replace(/\\%/g, "%")
    .replace(/\\_/g, "_")
    .replace(/\\&/g, "&");
}

function formatInlineWithLinks(str: string, onNavigate?: () => void): React.ReactNode[] {
  // Regex to match markdown links [label](url), bold **text**, or code `code`
  const tokenRegex = /(\[[^\]]+\]\([^)]+\)|\*\*[^*]+\*\*|`[^`]+`)/g;
  const parts = str.split(tokenRegex);

  return parts.map((part, i) => {
    // 1. Link: [Label](url)
    if (part.startsWith("[") && part.includes("](") && part.endsWith(")")) {
      const match = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      if (match) {
        const label = match[1];
        const url = match[2];

        const targetUrl = url.startsWith("/")
          ? (url.startsWith("/finance") ? url : `/finance${url}`)
          : url;

        if (url.startsWith("/")) {
          return (
            <Link
              key={i}
              href={targetUrl}
              onClick={onNavigate}
              className="inline-flex items-center space-x-1 px-1.5 py-0.5 mx-0.5 my-0.5 rounded-md font-bold text-[10px] bg-emerald-100 hover:bg-emerald-200 dark:bg-emerald-950/80 dark:hover:bg-emerald-900 text-emerald-800 dark:text-emerald-300 border border-emerald-300/80 dark:border-emerald-700/80 transition shadow-2xs"
            >
              <span>{label}</span>
              <ArrowUpRight className="w-2.5 h-2.5 opacity-80 shrink-0" />
            </Link>
          );
        } else {
          return (
            <a
              key={i}
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center space-x-1 px-1 text-sky-600 dark:text-sky-400 hover:underline font-semibold"
            >
              <span>{label}</span>
              <ExternalLink className="w-2.5 h-2.5 opacity-80 shrink-0" />
            </a>
          );
        }
      }
    }

    // 2. Bold: **text**
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={i} className="font-bold text-slate-900 dark:text-emerald-300">
          {part.slice(2, -2)}
        </strong>
      );
    }

    // 3. Inline code: `code`
    if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
      return (
        <code key={i} className="px-1.5 py-0.5 rounded bg-slate-200/80 dark:bg-slate-700/80 text-slate-800 dark:text-slate-200 font-mono text-[10px]">
          {part.slice(1, -1)}
        </code>
      );
    }

    return part;
  });
}

function GardaTableRenderer({ lines, onNavigate }: { lines: string[]; onNavigate?: () => void }) {
  if (lines.length < 2) return null;

  const headerLine = lines[0];
  const headers = headerLine
    .split("|")
    .map(c => c.trim())
    .filter((_, idx, arr) => idx > 0 && idx < arr.length - 1);

  // Filter out markdown divider lines like |---|---|
  const dataLines = lines.slice(1).filter(l => !/^[|\s\-:]+$/.test(l.trim()));
  const rows = dataLines.map(line =>
    line
      .split("|")
      .map(c => c.trim())
      .filter((_, idx, arr) => idx > 0 && idx < arr.length - 1)
  );

  return (
    <div className="overflow-x-auto my-2 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xs">
      <table className="w-full text-[11px] text-left border-collapse">
        <thead className="bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-bold border-b border-slate-200 dark:border-slate-700">
          <tr>
            {headers.map((h, i) => (
              <th key={i} className="px-2.5 py-1.5 whitespace-nowrap">
                {formatInlineWithLinks(h, onNavigate)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-slate-800 bg-white dark:bg-slate-900/60">
          {rows.map((row, rIdx) => (
            <tr key={rIdx} className="hover:bg-slate-50 dark:hover:bg-slate-800/60 transition">
              {row.map((cell, cIdx) => (
                <td key={cIdx} className="px-2.5 py-1.5 text-slate-700 dark:text-slate-300">
                  {formatInlineWithLinks(cell, onNavigate)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function GardaChartRenderer({ content }: { content: string }) {
  const lines = content.trim().split("\n").filter(l => l.trim().length > 0);
  const items: Array<{ label: string; val: number; display: string }> = [];

  for (const line of lines) {
    const colonIdx = line.indexOf(":");
    if (colonIdx > 0) {
      const label = line.slice(0, colonIdx).trim();
      const rawVal = line.slice(colonIdx + 1).trim();
      const numMatch = rawVal.replace(/Rp|\s+/g, "").replace(/\./g, "").replace(/,/g, ".");
      const parsedNum = parseFloat(numMatch);
      const val = !isNaN(parsedNum) ? Math.abs(parsedNum) : 0;
      items.push({ label, val, display: rawVal });
    }
  }

  if (items.length === 0) return null;

  const maxVal = Math.max(...items.map(it => it.val), 1);

  return (
    <div className="my-2.5 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 space-y-2">
      <div className="flex items-center space-x-1.5 text-xs font-bold text-slate-800 dark:text-slate-200">
        <BarChart3 className="w-3.5 h-3.5 text-emerald-500" />
        <span>Grafik & Visualisasi Metrik Finansial:</span>
      </div>
      <div className="space-y-2 pt-1">
        {items.map((it, idx) => {
          const pct = Math.min(Math.round((it.val / maxVal) * 100), 100);
          return (
            <div key={idx} className="space-y-0.5">
              <div className="flex justify-between text-[10px]">
                <span className="font-semibold text-slate-700 dark:text-slate-300 truncate max-w-[65%]">
                  {it.label}
                </span>
                <span className="font-bold text-emerald-600 dark:text-emerald-400 font-mono">
                  {it.display}
                </span>
              </div>
              <div className="w-full h-2 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-emerald-500 via-teal-400 to-indigo-500 rounded-full transition-all duration-500"
                  style={{ width: `${Math.max(pct, 4)}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function GardaCodeBlock({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);

  function handleCopy() {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }

  return (
    <div className="relative my-2 rounded-xl bg-slate-900 text-slate-100 p-3 font-mono text-[11px] border border-slate-800 shadow-sm overflow-x-auto">
      <div className="flex justify-between items-center pb-1.5 mb-1.5 border-b border-slate-800 text-[10px] text-slate-400">
        <span className="font-sans font-semibold">Voucher / Kode Jurnal</span>
        <button
          onClick={handleCopy}
          className="flex items-center space-x-1 px-1.5 py-0.5 rounded hover:bg-slate-800 text-slate-300 hover:text-white transition"
          title="Salin ke clipboard"
        >
          {copied ? (
            <>
              <Check className="w-3 h-3 text-emerald-400" />
              <span className="text-emerald-400 font-bold">Tersalin</span>
            </>
          ) : (
            <>
              <Copy className="w-3 h-3" />
              <span>Salin</span>
            </>
          )}
        </button>
      </div>
      <pre className="whitespace-pre overflow-x-auto">{code}</pre>
    </div>
  );
}

function GardaDataMetricsSnapshot({ data, onNavigate }: { data: any; onNavigate?: () => void }) {
  if (!data || Object.keys(data).length === 0) return null;

  return (
    <div className="mt-2.5 p-2.5 bg-gradient-to-tr from-slate-50 to-emerald-50/50 dark:from-slate-800/80 dark:to-emerald-950/20 rounded-xl border border-slate-200 dark:border-slate-700/80 space-y-2">
      <div className="flex items-center justify-between text-[11px]">
        <span className="font-bold text-slate-800 dark:text-slate-200 flex items-center space-x-1">
          <TrendingUp className="w-3.5 h-3.5 text-emerald-500" />
          <span>Snapshot Metrik Finansial Riil</span>
        </span>
        <Link
          href="/finance/analytics"
          onClick={onNavigate}
          className="text-[10px] text-emerald-600 dark:text-emerald-400 hover:underline font-bold flex items-center space-x-0.5"
        >
          <span>Buka Analitik</span>
          <ArrowUpRight className="w-2.5 h-2.5" />
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-2 text-[10px]">
        {data.composite_health_score !== undefined && (
          <div className="p-1.5 bg-white dark:bg-slate-900 rounded-lg border border-slate-100 dark:border-slate-800">
            <span className="text-slate-400 block text-[9px]">Skor Kesehatan Bisnis</span>
            <strong className="text-xs text-emerald-600 dark:text-emerald-400">
              {data.composite_health_score}/100 ({data.health_status || "Sehat"})
            </strong>
          </div>
        )}
        {data.current_ratio !== undefined && (
          <div className="p-1.5 bg-white dark:bg-slate-900 rounded-lg border border-slate-100 dark:border-slate-800">
            <span className="text-slate-400 block text-[9px]">Current Ratio</span>
            <strong className="text-xs text-indigo-600 dark:text-indigo-400">
              {data.current_ratio}x (Batas aman &gt; 1.5x)
            </strong>
          </div>
        )}
      </div>
    </div>
  );
}

function FormattedGardaMessage({ text, onNavigate }: { text: string; onNavigate?: () => void }) {
  const cleanedText = cleanClientSymbols(text);
  const lines = cleanedText.split("\n");
  const elements: React.ReactNode[] = [];

  let i = 0;
  while (i < lines.length) {
    const rawLine = lines[i];
    const trimmed = rawLine.trim();

    // 1. Check for Code Block or Chart Block (```)
    if (trimmed.startsWith("```")) {
      const lang = trimmed.slice(3).trim().toLowerCase();
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith("```")) {
        codeLines.push(lines[i]);
        i++;
      }
      i++; // skip closing ```
      const blockContent = codeLines.join("\n");

      if (lang === "chart" || lang === "bar" || lang === "progress") {
        elements.push(<GardaChartRenderer key={`chart-${i}`} content={blockContent} />);
      } else {
        elements.push(<GardaCodeBlock key={`code-${i}`} code={blockContent} />);
      }
      continue;
    }

    // 2. Check for Table Block (| ... |)
    if (trimmed.startsWith("|") && trimmed.endsWith("|")) {
      const tableLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith("|") && lines[i].trim().endsWith("|")) {
        tableLines.push(lines[i].trim());
        i++;
      }
      elements.push(<GardaTableRenderer key={`tbl-${i}`} lines={tableLines} onNavigate={onNavigate} />);
      continue;
    }

    // 3. Skip empty lines with a small spacer
    if (!trimmed) {
      elements.push(<div key={`sp-${i}`} className="h-1" />);
      i++;
      continue;
    }

    // 4. Horizontal dividers (*** or ---)
    if (/^[\*\-_]{3,}$/.test(trimmed)) {
      elements.push(<hr key={`hr-${i}`} className="my-2 border-slate-200 dark:border-slate-700/80" />);
      i++;
      continue;
    }

    // 5. Blockquotes (> ...)
    if (trimmed.startsWith(">")) {
      const quoteContent = trimmed.replace(/^>\s*/, "");
      elements.push(
        <div key={`bq-${i}`} className="my-1.5 p-2.5 border-l-4 border-emerald-500 bg-emerald-50/80 dark:bg-emerald-950/30 rounded-r-xl text-[11px] text-emerald-950 dark:text-emerald-200 leading-relaxed">
          {formatInlineWithLinks(quoteContent, onNavigate)}
        </div>
      );
      i++;
      continue;
    }

    // 6. Headings (#, ##, ###, ####)
    if (/^#+\s/.test(trimmed)) {
      const headingText = trimmed.replace(/^#+\s*/, "");
      elements.push(
        <div key={`h-${i}`} className="font-extrabold text-xs text-emerald-700 dark:text-emerald-400 mt-2.5 mb-1 pt-1 tracking-wide flex items-center space-x-1.5 border-b border-slate-200/50 dark:border-slate-700/50 pb-0.5">
          <span>{formatInlineWithLinks(headingText, onNavigate)}</span>
        </div>
      );
      i++;
      continue;
    }

    // 7. Bullet items (*, -, •)
    if (/^[\*\-•]\s+/.test(trimmed)) {
      const itemContent = trimmed.replace(/^[\*\-•]\s+/, "");
      elements.push(
        <div key={`li-${i}`} className="flex items-start space-x-2 text-[11px] leading-relaxed my-0.5 pl-1">
          <span className="text-emerald-500 font-bold select-none text-xs shrink-0">•</span>
          <div className="flex-1">{formatInlineWithLinks(itemContent, onNavigate)}</div>
        </div>
      );
      i++;
      continue;
    }

    // 8. Numbered list item (1. Item)
    const numMatch = trimmed.match(/^(\d+)\.\s+(.*)/);
    if (numMatch) {
      elements.push(
        <div key={`num-${i}`} className="flex items-start space-x-2 text-[11px] my-1 leading-relaxed pl-1">
          <span className="font-bold text-emerald-600 dark:text-emerald-400 shrink-0">{numMatch[1]}.</span>
          <div className="flex-1">{formatInlineWithLinks(numMatch[2], onNavigate)}</div>
        </div>
      );
      i++;
      continue;
    }

    // 9. Normal paragraph
    elements.push(
      <p key={`p-${i}`} className="text-[11px] leading-relaxed my-0.5">
        {formatInlineWithLinks(trimmed, onNavigate)}
      </p>
    );
    i++;
  }

  return <div className="space-y-0.5">{elements}</div>;
}

export default function CopilotFloatingWidget() {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<"CHAT" | "OCR" | "RECONCILE" | "REPORT">("CHAT");

  // Chat State
  const [messages, setMessages] = useState<Array<{ sender: "user" | "bot"; text: string; data?: any }>>([
    {
      sender: "bot",
      text: "Halo! Saya GARDA AI, Intelligent Financial & Accounting Copilot resmi platform Enterprise Accounting (Model: gemma4:e4b).\n\nSaya mendukung penyajian data analitik dalam format **Tabel**, **Grafik & Chart**, serta tautan cepat ke modul sistem.\n\nAnda dapat menanyakan hal-hal berikut:\n• 'Bagaimana rasio likuiditas bulan ini?'\n• 'Tampilkan tabel laba rugi tahun ini'\n• 'Apakah titik impas (BEP) sudah tercapai?'\n• 'Bagaimana proyeksi arus kas 30 hari ke depan?'"
    }
  ]);
  const [queryInput, setQueryInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);

  // OCR State
  const [invoiceText, setInvoiceText] = useState("FAKTUR TAGIHAN NO: INV-2026-887 DARI PT MULTI KARYA ABADI TOTAL RP 15.000.000");
  const [ocrResult, setOcrResult] = useState<any | null>(null);
  const [ocrLoading, setOcrLoading] = useState(false);

  // Reconcile State
  const [reconcileResult, setReconcileResult] = useState<any | null>(null);
  const [reconcileLoading, setReconcileLoading] = useState(false);

  // RPT-001 & WhatsApp Report State
  const [reportResult, setReportResult] = useState<any | null>(null);
  const [reportLoading, setReportLoading] = useState(false);
  const [waPhone, setWaPhone] = useState("6281805040354");
  const [waLoading, setWaLoading] = useState(false);
  const [waStatus, setWaStatus] = useState<string | null>(null);

  // Listen to CustomEvent from Navbar chatbot button
  useEffect(() => {
    function handleToggle() {
      setIsOpen((prev) => !prev);
    }
    window.addEventListener("toggle-garda-copilot", handleToggle);
    return () => window.removeEventListener("toggle-garda-copilot", handleToggle);
  }, []);

  // Hide on public authentication pages AFTER all hooks are declared
  if (pathname === "/login" || pathname === "/register") {
    return null;
  }

  async function handleSendQuery(textToSend?: string) {
    const q = textToSend || queryInput;
    if (!q.trim()) return;

    const newMsgs = [...messages, { sender: "user" as const, text: q }];
    setMessages(newMsgs);
    setQueryInput("");
    setChatLoading(true);

    try {
      const res = await api.queryCopilot(q);
      setMessages([...newMsgs, { sender: "bot", text: res.answer, data: res.data_summary }]);
    } catch (err: any) {
      setMessages([...newMsgs, { sender: "bot", text: "Maaf, terjadi kendala saat memproses: " + err.message }]);
    } finally {
      setChatLoading(false);
    }
  }

  async function handleParseInvoice() {
    setOcrLoading(true);
    try {
      const res = await api.parseInvoiceOcr({ document_text: invoiceText });
      setOcrResult(res);
    } catch (err: any) {
      alert("Gagal ekstraksi dokumen faktur: " + err.message);
    } finally {
      setOcrLoading(false);
    }
  }

  async function handleRunAutoReconcile() {
    setReconcileLoading(true);
    try {
      const accounts = await api.listAccounts();
      const kas = accounts.find((a: any) => a.account_code === "1-11002" || a.account_code === "1-11001");
      if (!kas) {
        alert("Akun kas/bank tidak ditemukan dalam CoA.");
        return;
      }

      const res = await api.autoReconcileBank({
        bank_account_id: kas.id,
        statement_lines: [
          {
            transaction_date: new Date().toISOString().split("T")[0],
            description: "SETORAN MODAL / PENERIMAAN PIUTANG",
            amount: 50000000.0,
            transaction_type: "CREDIT"
          },
          {
            transaction_date: new Date().toISOString().split("T")[0],
            description: "BIAYA ADMINISTRASI BANK",
            amount: 25000.0,
            transaction_type: "DEBIT"
          }
        ]
      });
      setReconcileResult(res);
    } catch (err: any) {
      alert("Gagal rekonsiliasi otomatis: " + err.message);
    } finally {
      setReconcileLoading(false);
    }
  }

  async function handleGenerateReport() {
    setReportLoading(true);
    setWaStatus(null);
    try {
      const res = await api.generateDailySummary();
      setReportResult(res);
    } catch (err: any) {
      alert("Gagal menghasilkan laporan RPT-001: " + err.message);
    } finally {
      setReportLoading(false);
    }
  }

  async function handleSendWhatsApp() {
    if (!waPhone.trim()) {
      alert("Mohon masukkan nomor WhatsApp tujuan (format 628...)");
      return;
    }
    setWaLoading(true);
    try {
      const res = await api.sendWhatsAppSummary(waPhone, reportResult?.narrative_report);
      setWaStatus(res.status_message || "Laporan berhasil dikirim ke WhatsApp Direksi!");
    } catch (err: any) {
      setWaStatus("Gagal kirim via WhatsApp: " + err.message);
    } finally {
      setWaLoading(false);
    }
  }

  return (
    <>
      {/* Slide-Over Drawer */}
      {isOpen && (
        <div className="fixed inset-y-0 right-0 w-full sm:w-[500px] bg-white dark:bg-slate-900 shadow-2xl z-50 flex flex-col border-l border-slate-200 dark:border-slate-800 transition-all">
          {/* Header */}
          <div className="p-4 bg-gradient-to-r from-slate-950 via-slate-900 to-indigo-950 text-white flex items-center justify-between border-b border-slate-800">
            <div className="flex items-center space-x-3">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-emerald-500 via-teal-400 to-indigo-500 flex items-center justify-center shadow-lg shadow-emerald-500/20">
                <Bot className="w-5 h-5 text-slate-950" />
              </div>
              <div>
                <div className="flex items-center space-x-2">
                  <h3 className="font-extrabold text-sm leading-none tracking-wide text-white">GARDA AI COPILOT</h3>
                  <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                    gemma4:e4b
                  </span>
                </div>
                <span className="text-[10px] text-slate-400 font-mono mt-0.5 block">
                  Support: Tabel, Grafik Chart & Tautan Cepat
                </span>
              </div>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Navigation Tabs */}
          <div className="grid grid-cols-4 bg-slate-100 dark:bg-slate-800/80 p-1 border-b border-slate-200 dark:border-slate-700 text-[11px] font-semibold gap-1">
            <button
              onClick={() => setActiveTab("CHAT")}
              className={`py-1.5 px-2 rounded-lg text-center transition truncate ${activeTab === "CHAT"
                ? "bg-white dark:bg-slate-900 text-emerald-600 dark:text-emerald-400 shadow-xs font-bold"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                }`}
            >
              Tanya AI
            </button>
            <button
              onClick={() => setActiveTab("OCR")}
              className={`py-1.5 px-2 rounded-lg text-center transition truncate ${activeTab === "OCR"
                ? "bg-white dark:bg-slate-900 text-emerald-600 dark:text-emerald-400 shadow-xs font-bold"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                }`}
            >
              OCR Faktur
            </button>
            <button
              onClick={() => setActiveTab("RECONCILE")}
              className={`py-1.5 px-2 rounded-lg text-center transition truncate ${activeTab === "RECONCILE"
                ? "bg-white dark:bg-slate-900 text-emerald-600 dark:text-emerald-400 shadow-xs font-bold"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                }`}
            >
              Rekonsiliasi
            </button>
            <button
              onClick={() => setActiveTab("REPORT")}
              className={`py-1.5 px-2 rounded-lg text-center transition truncate ${activeTab === "REPORT"
                ? "bg-white dark:bg-slate-900 text-emerald-600 dark:text-emerald-400 shadow-xs font-bold"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                }`}
            >
              RPT-001 & WA
            </button>
          </div>

          {/* Content Area */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs">
            {/* TAB 1: NATURAL LANGUAGE CHAT */}
            {activeTab === "CHAT" && (
              <div className="flex flex-col h-full justify-between space-y-3">
                <div className="space-y-3 overflow-y-auto flex-1 pr-1">
                  {messages.map((m, idx) => (
                    <div
                      key={idx}
                      className={`flex ${m.sender === "user" ? "justify-end" : "justify-start"}`}
                    >
                      <div
                        className={`p-3 rounded-2xl max-w-[95%] leading-relaxed ${m.sender === "user"
                          ? "bg-emerald-600 text-white rounded-br-none shadow-sm font-sans"
                          : "bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700/80 rounded-bl-none shadow-xs font-sans"
                          }`}
                      >
                        {m.sender === "user" ? (
                          <div className="whitespace-pre-line">{m.text}</div>
                        ) : (
                          <>
                            <FormattedGardaMessage text={m.text} onNavigate={() => setIsOpen(false)} />
                            {m.data && (
                              <GardaDataMetricsSnapshot data={m.data} onNavigate={() => setIsOpen(false)} />
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  ))}
                  {chatLoading && (
                    <div className="flex justify-start">
                      <div className="p-3 bg-slate-100 dark:bg-slate-800 rounded-2xl text-slate-500 dark:text-slate-400 flex items-center space-x-2 border border-slate-200 dark:border-slate-700">
                        <RefreshCw className="w-4 h-4 animate-spin text-emerald-500" />
                        <span>Garda AI sedang menyusun analisis, tabel, & grafik...</span>
                      </div>
                    </div>
                  )}
                </div>

                {/* Quick Prompt Suggestions */}
                <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <div className="flex items-center justify-between">
                    <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                      Pertanyaan Analitik Cepat:
                    </p>
                    <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold">
                      Tabel & Chart Aktif
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      onClick={() => handleSendQuery("Bagaimana rasio likuiditas bulan ini dalam tabel?")}
                      className="px-2.5 py-1 bg-slate-100 dark:bg-slate-800 hover:bg-emerald-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-lg text-[11px] border border-slate-200 dark:border-slate-700 transition"
                    >
                      Tabel Likuiditas
                    </button>
                    <button
                      onClick={() => handleSendQuery("Tampilkan grafik dan tabel laba rugi tahun ini")}
                      className="px-2.5 py-1 bg-slate-100 dark:bg-slate-800 hover:bg-emerald-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-lg text-[11px] border border-slate-200 dark:border-slate-700 transition"
                    >
                      Tabel & Chart Laba Rugi
                    </button>
                    <button
                      onClick={() => handleSendQuery("Apakah titik impas (BEP) sudah tercapai?")}
                      className="px-2.5 py-1 bg-slate-100 dark:bg-slate-800 hover:bg-emerald-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-lg text-[11px] border border-slate-200 dark:border-slate-700 transition"
                    >
                      Status Titik Impas (BEP)
                    </button>
                  </div>

                  {/* Input Form */}
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      handleSendQuery();
                    }}
                    className="flex items-center space-x-2 pt-1"
                  >
                    <input
                      type="text"
                      placeholder="Tanyakan analisis keuangan, minta tabel, chart, atau tautan..."
                      value={queryInput}
                      onChange={(e) => setQueryInput(e.target.value)}
                      className="flex-1 p-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-none text-xs"
                    />
                    <button
                      type="submit"
                      disabled={chatLoading}
                      className="p-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl shadow transition disabled:opacity-50"
                    >
                      <Send className="w-4 h-4" />
                    </button>
                  </form>
                </div>
              </div>
            )}

            {/* TAB 2: INVOICE OCR PARSER */}
            {activeTab === "OCR" && (
              <div className="space-y-4">
                <div className="p-3 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 rounded-xl text-xs space-y-1">
                  <p className="font-bold flex items-center space-x-1.5">
                    <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    <span>Ekstraksi Dokumen Faktur Garda AI (Tier 1-3):</span>
                  </p>
                  <p className="text-[11px] leading-relaxed text-emerald-800 dark:text-emerald-300">
                    Ekstrak nomor faktur, vendor, tanggal, DPP, dan PPN 11% secara otomatis menjadi draf faktur pembelian yang siap diposting ke buku besar.
                  </p>
                </div>

                <div>
                  <label className="font-bold text-slate-700 dark:text-slate-300">Teks / Data Faktur Masukan:</label>
                  <textarea
                    rows={4}
                    value={invoiceText}
                    onChange={(e) => setInvoiceText(e.target.value)}
                    className="w-full mt-1 p-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl font-mono text-[11px] focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>

                <button
                  onClick={handleParseInvoice}
                  disabled={ocrLoading}
                  className="w-full py-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white rounded-xl font-bold flex items-center justify-center space-x-2 shadow transition disabled:opacity-50"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>{ocrLoading ? "Mengekstrak Dokumen..." : "Ekstrak Faktur dengan Garda AI"}</span>
                </button>

                {ocrResult && (
                  <div className="p-4 bg-slate-50 dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 rounded-xl space-y-2 font-mono text-xs">
                    <div className="flex justify-between items-center pb-2 border-b border-slate-200 dark:border-slate-700">
                      <span className="font-sans font-bold text-slate-900 dark:text-white">Hasil Ekstraksi Draf</span>
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700">
                        Confidence {(ocrResult.confidence_score * 100).toFixed(0)}%
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="font-sans text-slate-500 dark:text-slate-400">Nomor Faktur:</span>
                      <span className="font-bold text-slate-800 dark:text-slate-200">{ocrResult.invoice_number}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="font-sans text-slate-500 dark:text-slate-400">Nama Vendor:</span>
                      <span className="font-semibold text-slate-800 dark:text-slate-200">{ocrResult.vendor_name}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="font-sans text-slate-500 dark:text-slate-400">Nilai DPP:</span>
                      <span className="text-slate-800 dark:text-slate-200">Rp {parseFloat(ocrResult.subtotal).toLocaleString("id-ID")}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="font-sans text-slate-500 dark:text-slate-400">PPN Masukan (11%):</span>
                      <span className="text-rose-600 dark:text-rose-400 font-bold">+ Rp {parseFloat(ocrResult.ppn_amount).toLocaleString("id-ID")}</span>
                    </div>
                    <div className="flex justify-between pt-2 border-t border-slate-200 dark:border-slate-700 font-bold text-slate-900 dark:text-white">
                      <span className="font-sans">Total Tagihan:</span>
                      <span className="text-emerald-600 dark:text-emerald-400">Rp {parseFloat(ocrResult.total_amount).toLocaleString("id-ID")}</span>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* TAB 3: SMART AUTO-RECONCILE */}
            {activeTab === "RECONCILE" && (
              <div className="space-y-4">
                <div className="p-3 bg-indigo-50 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800 text-indigo-900 dark:text-indigo-200 rounded-xl text-xs space-y-1">
                  <p className="font-bold">Smart Bank Auto-Matcher:</p>
                  <p className="text-[11px] leading-relaxed text-indigo-800 dark:text-indigo-300">
                    Mencocokkan baris mutasi rekening koran bank dengan buku kas internal berdasarkan nominal dan toleransi tanggal ±3 hari.
                  </p>
                </div>

                <button
                  onClick={handleRunAutoReconcile}
                  disabled={reconcileLoading}
                  className="w-full py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold flex items-center justify-center space-x-2 shadow transition disabled:opacity-50"
                >
                  <RefreshCw className={`w-4 h-4 ${reconcileLoading ? "animate-spin" : ""}`} />
                  <span>Jalankan Auto-Reconciliation</span>
                </button>

                {reconcileResult && (
                  <div className="space-y-3 font-mono text-xs">
                    <div className="p-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl flex justify-between items-center">
                      <div>
                        <p className="font-sans font-bold text-slate-800 dark:text-slate-200">Tingkat Kecocokan:</p>
                        <p className="text-xl font-black text-emerald-600 dark:text-emerald-400">{reconcileResult.overall_confidence_percent}%</p>
                      </div>
                      <div className="text-right text-[11px] text-slate-500 dark:text-slate-400 font-sans">
                        <p>Cocok: <strong>{reconcileResult.total_matched}</strong></p>
                        <p>Belum Cocok: <strong>{reconcileResult.total_unmatched}</strong></p>
                      </div>
                    </div>

                    <div className="space-y-2">
                      {reconcileResult.matches.map((item: any, i: number) => (
                        <div key={i} className="p-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl space-y-1">
                          <div className="flex justify-between items-center">
                            <span className="font-bold text-slate-800 dark:text-slate-200">{item.statement_desc}</span>
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${item.status === "MATCHED"
                              ? "bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300"
                              : "bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300"
                              }`}>
                              {item.status}
                            </span>
                          </div>
                          <div className="flex justify-between text-[11px] text-slate-500 dark:text-slate-400 font-sans">
                            <span>Tgl: {item.statement_date}</span>
                            <span className="font-bold text-slate-900 dark:text-slate-100">
                              Rp {parseFloat(item.statement_amount).toLocaleString("id-ID")}
                            </span>
                          </div>
                          {item.matched_voucher_number && (
                            <p className="text-[10px] text-indigo-600 dark:text-indigo-400 font-sans">
                              ✓ Terhubung dengan voucher: <strong>{item.matched_voucher_number}</strong>
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* TAB 4: SKILL RPT-001 (DAILY SUMMARY & WHATSAPP GATEWAY) */}
            {activeTab === "REPORT" && (
              <div className="space-y-4">
                <div className="p-3 bg-teal-50 dark:bg-teal-950/30 border border-teal-200 dark:border-teal-800 text-teal-900 dark:text-teal-200 rounded-xl text-xs space-y-1">
                  <p className="font-bold flex items-center space-x-1.5">
                    <FileText className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                    <span>Skill RPT-001: Daily Executive Summary</span>
                  </p>
                  <p className="text-[11px] leading-relaxed text-teal-800 dark:text-teal-300">
                    Sintesis otomatis kinerja harian akuntansi (transaksi, omset, kas, dan indikator risiko) menggunakan Garda AI, siap didistribusikan ke WhatsApp Direksi / Pemilik.
                  </p>
                </div>

                <button
                  onClick={handleGenerateReport}
                  disabled={reportLoading}
                  className="w-full py-2 bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-700 hover:to-emerald-700 text-white rounded-xl font-bold flex items-center justify-center space-x-2 shadow transition disabled:opacity-50"
                >
                  <RefreshCw className={`w-4 h-4 ${reportLoading ? "animate-spin" : ""}`} />
                  <span>{reportLoading ? "Menyusun Laporan Eksekutif..." : "Generate Ringkasan Harian (RPT-001)"}</span>
                </button>

                {reportResult && (
                  <div className="space-y-3 font-sans text-xs">
                    {/* Metrics Summary Grid */}
                    <div className="grid grid-cols-2 gap-2 text-[11px]">
                      <div className="p-2.5 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700">
                        <span className="text-slate-500 dark:text-slate-400 block text-[10px]">Voucher Hari Ini</span>
                        <strong className="text-base text-slate-800 dark:text-slate-100">{reportResult.metrics.today_entries_posted} entri</strong>
                      </div>
                      <div className="p-2.5 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700">
                        <span className="text-slate-500 dark:text-slate-400 block text-[10px]">Skor Kesehatan Bisnis</span>
                        <strong className="text-base text-emerald-600 dark:text-emerald-400">{reportResult.metrics.health_score}/100</strong>
                      </div>
                    </div>

                    {/* Narrative Preview with Table, Chart & Link support */}
                    <div className="p-3 bg-slate-50 dark:bg-slate-800/90 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 text-[11px] leading-relaxed max-h-64 overflow-y-auto">
                      <FormattedGardaMessage text={reportResult.narrative_report} onNavigate={() => setIsOpen(false)} />
                    </div>

                    {/* WhatsApp Gateway Dispatch Section */}
                    <div className="p-3 bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800 rounded-xl space-y-2">
                      <p className="font-bold text-emerald-900 dark:text-emerald-300 text-[11px] flex items-center space-x-1.5">
                        <PhoneCall className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Kirim via WhatsApp Gateway (wa.inovasiuitjbt.uk):</span>
                      </p>
                      <div className="flex space-x-2">
                        <input
                          type="text"
                          value={waPhone}
                          onChange={(e) => setWaPhone(e.target.value)}
                          placeholder="Nomor WA (contoh: 6281805040354)"
                          className="flex-1 p-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs"
                        />
                        <button
                          onClick={handleSendWhatsApp}
                          disabled={waLoading}
                          className="px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold flex items-center space-x-1 transition disabled:opacity-50 text-[11px]"
                        >
                          <Share2 className="w-3.5 h-3.5" />
                          <span>{waLoading ? "Mengirim..." : "Kirim WA"}</span>
                        </button>
                      </div>
                      {waStatus && (
                        <p className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 pt-1">
                          ✓ {waStatus}
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
