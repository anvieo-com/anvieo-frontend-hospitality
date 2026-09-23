'use client';

import React, { useState, useRef, useEffect, useMemo } from 'react';
import { 
  Send, X, Copy, Check, RotateCcw, Building2, MapPin, 
  Wrench, AlertTriangle, CheckCircle2, BedDouble, ShieldAlert, Sparkles, RefreshCw,
  Volume2, VolumeX, Volume1, Maximize2, Minimize2, Search,
  DoorOpen, Users, ChevronRight, ArrowRight, Calendar, Phone, Globe
} from 'lucide-react';
import GardaAISphere from '@/components/GardaAISphere';
import { resolveWilayah, resolveCabang, BranchLike, getHospitalityIcon } from '@/lib/branchHierarchy';
import { dataApi } from '@/lib/dataApi';
import WalkInCheckInWizard from '@/components/hotel/WalkInCheckInWizard';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  widgetType?: string;
  widgetData?: any;
  context?: {
    property_name?: string;
    wilayah_name?: string;
    cabang_name?: string;
    hospitality_type?: string;
  };
}

interface AIChatProps {
  isOpen: boolean;
  onClose: () => void;
  user?: any;
  tenant?: any;
  pathname?: string;
}

const QUICK_PROMPTS = [
  '📊 Status kamar hari ini',
  '🔧 Kamar 302 AC bocor, buatkan tiket perbaikan',
  '⚠️ Kamar Out of Order (OOO) saat ini?',
  '🧹 Ubah kamar 202 menjadi clean inspected',
  '📑 Buatkan flash report serah terima shift',
];

// Helper to render inline markdown (bold, italic, code, links)
function renderInlineMarkdown(text: string): React.ReactNode {
  const tokens = text.split(/(\*\*.*?\*\*|\*[^*]+?\*|`[^`]+?`|\[.*?\]\(.*?\))/g);

  return tokens.map((token, i) => {
    if (!token) return null;

    // Bold **text**
    if (token.startsWith('**') && token.endsWith('**') && token.length >= 4) {
      return (
        <strong key={i} style={{ color: '#f8fafc', fontWeight: 600 }}>
          {token.slice(2, -2)}
        </strong>
      );
    }

    // Italic *text*
    if (token.startsWith('*') && token.endsWith('*') && token.length >= 2) {
      return (
        <em key={i} style={{ fontStyle: 'italic', color: '#cbd5e1' }}>
          {token.slice(1, -1)}
        </em>
      );
    }

    // Inline code `code`
    if (token.startsWith('`') && token.endsWith('`') && token.length >= 2) {
      return (
        <code
          key={i}
          style={{
            background: 'rgba(255, 255, 255, 0.08)',
            padding: '1px 5px',
            borderRadius: '4px',
            fontSize: '11.5px',
            fontFamily: 'monospace',
            color: '#93c5fd',
          }}
        >
          {token.slice(1, -1)}
        </code>
      );
    }

    // Link [text](url)
    const linkMatch = token.match(/^\[(.*?)\]\((.*?)\)$/);
    if (linkMatch) {
      return (
        <a
          key={i}
          href={linkMatch[2]}
          target="_blank"
          rel="noopener noreferrer"
          style={{ color: '#38bdf8', textDecoration: 'underline' }}
        >
          {linkMatch[1]}
        </a>
      );
    }

    // Normal text
    return <span key={i}>{token}</span>;
  });
}

// Helpers for Markdown Table parsing
function parseTableRow(line: string): string[] {
  let cleaned = line.trim();
  if (cleaned.startsWith('|')) cleaned = cleaned.slice(1);
  if (cleaned.endsWith('|')) cleaned = cleaned.slice(0, -1);
  return cleaned.split('|').map((cell) => cell.trim());
}

function isTableDelimiter(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed.includes('|') || !trimmed.includes('-')) return false;
  const cells = parseTableRow(trimmed);
  return cells.length > 0 && cells.every((c) => /^:?-{2,}:?$/.test(c.trim()));
}

function parseAlignment(cell: string): 'left' | 'center' | 'right' {
  const trimmed = cell.trim();
  const startsWithColon = trimmed.startsWith(':');
  const endsWithColon = trimmed.endsWith(':');
  if (startsWithColon && endsWithColon) return 'center';
  if (endsWithColon) return 'right';
  return 'left';
}

function renderTableCell(text: string, isHeader: boolean = false): React.ReactNode {
  const trimmed = text.trim();
  const upper = trimmed.toUpperCase();

  if (!isHeader) {
    if (
      upper.includes('AVAILABLE') ||
      upper.includes('SIAP JUAL') ||
      upper.includes('CLEAN') ||
      upper.includes('INSPECTED')
    ) {
      return (
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '4px',
            padding: '2px 7px',
            borderRadius: '4px',
            fontSize: '11px',
            fontWeight: 700,
            background: 'rgba(16, 185, 129, 0.15)',
            color: '#34d399',
            border: '1px solid rgba(16, 185, 129, 0.3)',
            whiteSpace: 'nowrap',
          }}
        >
          <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#10b981' }} />
          {trimmed}
        </span>
      );
    }

    if (upper.includes('OOO') || upper.includes('OUT OF ORDER') || upper.includes('RUSAK')) {
      return (
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '4px',
            padding: '2px 7px',
            borderRadius: '4px',
            fontSize: '11px',
            fontWeight: 700,
            background: 'rgba(239, 68, 68, 0.15)',
            color: '#f87171',
            border: '1px solid rgba(239, 68, 68, 0.3)',
            whiteSpace: 'nowrap',
          }}
        >
          <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#ef4444' }} />
          {trimmed}
        </span>
      );
    }

    if (upper.includes('OOS') || upper.includes('OUT OF SERVICE') || upper.includes('MAINTENANCE')) {
      return (
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '4px',
            padding: '2px 7px',
            borderRadius: '4px',
            fontSize: '11px',
            fontWeight: 700,
            background: 'rgba(245, 158, 11, 0.15)',
            color: '#fbbf24',
            border: '1px solid rgba(245, 158, 11, 0.3)',
            whiteSpace: 'nowrap',
          }}
        >
          <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#f59e0b' }} />
          {trimmed}
        </span>
      );
    }

    if (upper.includes('OCCUPIED') || upper.includes('TERISI') || upper.includes('IN-HOUSE')) {
      return (
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '4px',
            padding: '2px 7px',
            borderRadius: '4px',
            fontSize: '11px',
            fontWeight: 700,
            background: 'rgba(13, 148, 136, 0.15)',
            color: '#2dd4bf',
            border: '1px solid rgba(13, 148, 136, 0.3)',
            whiteSpace: 'nowrap',
          }}
        >
          <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#0d9488' }} />
          {trimmed}
        </span>
      );
    }
  }

  return renderInlineMarkdown(text);
}

// Component to render structured chat message with clean markdown & rich HTML tables
function cleanContentForDisplay(raw: string): string {
  if (!raw) return '';
  let text = raw;

  // 1. Hapus istilah akuntansi/metrik bahasa Inggris berulang dalam tanda kurung
  // Contoh: (Occupied Room-Nights), (Available Room-Nights), (Room-Nights)
  text = text.replace(/\s*\(\s*(?:occupied|available|total)?\s*room[\s\-]nights?\s*\)/gi, '');

  // 2. Bersihkan blok LaTeX math $$ ... $$
  text = text.replace(/\$\$([\s\S]*?)\$\$/g, (_, content) => {
    const c = content
      .replace(/\\text\s*\{([^}]+)\}/g, '$1')
      .replace(/\\frac\s*\{([^}]+)\}\s*\{([^}]+)\}/g, '$1 / $2')
      .replace(/\\%/g, '%')
      .replace(/\\times/g, '×')
      .replace(/\\approx/g, '≈')
      .replace(/\\cdot/g, '•')
      .replace(/\\[a-zA-Z]+/g, '')
      .replace(/[{}\\]/g, '')
      .trim();
    return c ? `\n\n**${c}**\n\n` : '';
  });

  // 3. Bersihkan inline LaTeX $ ... $
  text = text.replace(/\$([^\$\n]+)\$/g, (_, content) => {
    const c = content
      .replace(/\\text\s*\{([^}]+)\}/g, '$1')
      .replace(/\\frac\s*\{([^}]+)\}\s*\{([^}]+)\}/g, '$1 / $2')
      .replace(/\\%/g, '%')
      .replace(/\\times/g, '×')
      .replace(/\\approx/g, '≈')
      .replace(/[{}\\]/g, '')
      .trim();
    return c ? `**${c}**` : '';
  });

  // 4. Bersihkan residual LaTeX syntax
  text = text.replace(/\\text\s*\{([^}]+)\}/g, '$1');
  text = text.replace(/\\%/g, '%');

  return text;
}

interface TableModalData {
  headers: string[];
  alignments: ('left' | 'center' | 'right')[];
  rows: string[][];
  title?: string;
}

interface WidgetModalData {
  type: string;
  data: any;
  title?: string;
}

function FormattedChatMessage({
  content,
  role,
  onOpenTableModal,
}: {
  content: string;
  role: 'user' | 'assistant';
  onOpenTableModal?: (tableData: TableModalData) => void;
}) {
  if (role === 'user') {
    return <span style={{ whiteSpace: 'pre-wrap' }}>{content}</span>;
  }

  const sanitized = cleanContentForDisplay(content);
  const lines = sanitized.split(/\r?\n/);
  const blocks: Array<
    | { type: 'divider' }
    | { type: 'header'; level: number; text: string }
    | { type: 'list'; items: string[] }
    | { type: 'table'; headers: string[]; alignments: ('left' | 'center' | 'right')[]; rows: string[][] }
    | { type: 'paragraph'; text: string }
  > = [];

  let currentList: { type: 'list'; items: string[] } | null = null;

  for (let i = 0; i < lines.length; i++) {
    const trimmed = lines[i].trim();

    if (!trimmed) {
      if (currentList) {
        blocks.push(currentList);
        currentList = null;
      }
      continue;
    }

    // Markdown Table Detection:
    // Current line has '|' and next line is a markdown table delimiter (e.g. | :--- | :---: |)
    if (trimmed.includes('|') && i + 1 < lines.length && isTableDelimiter(lines[i + 1])) {
      if (currentList) {
        blocks.push(currentList);
        currentList = null;
      }

      const headers = parseTableRow(trimmed);
      const alignments = parseTableRow(lines[i + 1]).map(parseAlignment);
      const rows: string[][] = [];

      i += 2; // Jump past header and delimiter line
      while (i < lines.length) {
        const rowLine = lines[i].trim();
        if (!rowLine || !rowLine.includes('|')) {
          break;
        }
        if (!isTableDelimiter(rowLine)) {
          rows.push(parseTableRow(rowLine));
        }
        i++;
      }
      i--; // Step back one since outer for loop will increment i

      blocks.push({
        type: 'table',
        headers,
        alignments,
        rows,
      });
      continue;
    }

    // Horizontal divider (***, ---, ___)
    if (/^(\*{3,}|-{3,}|_{3,})$/.test(trimmed)) {
      if (currentList) {
        blocks.push(currentList);
        currentList = null;
      }
      blocks.push({ type: 'divider' });
      continue;
    }

    // Header (### ..., ## ..., # ...)
    const headerMatch = trimmed.match(/^(#{1,3})\s+(.+)$/);
    if (headerMatch) {
      if (currentList) {
        blocks.push(currentList);
        currentList = null;
      }
      blocks.push({
        type: 'header',
        level: headerMatch[1].length,
        text: headerMatch[2],
      });
      continue;
    }

    // List item (* ..., - ..., 1. ...)
    const listMatch = trimmed.match(/^[\*\-•]\s+(.+)$/) || trimmed.match(/^(\d+)\.\s+(.+)$/);
    if (listMatch) {
      const itemText = listMatch[2] || listMatch[1];
      if (!currentList) {
        currentList = { type: 'list', items: [] };
      }
      currentList.items.push(itemText);
      continue;
    }

    // Paragraph
    if (currentList) {
      blocks.push(currentList);
      currentList = null;
    }
    blocks.push({ type: 'paragraph', text: trimmed });
  }

  if (currentList) {
    blocks.push(currentList);
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
      {blocks.map((block, idx) => {
        if (block.type === 'divider') {
          return (
            <div
              key={idx}
              style={{
                height: '1px',
                background: 'rgba(255, 255, 255, 0.08)',
                margin: '8px 0',
              }}
            />
          );
        }

        if (block.type === 'header') {
          const fontSize = block.level === 1 ? '14px' : block.level === 2 ? '13.5px' : '13px';
          const color = block.level === 1 ? '#38bdf8' : block.level === 2 ? '#60a5fa' : '#93c5fd';
          return (
            <div
              key={idx}
              style={{
                fontWeight: 700,
                fontSize,
                color,
                marginTop: '6px',
                marginBottom: '2px',
                lineHeight: '1.4',
              }}
            >
              {renderInlineMarkdown(block.text)}
            </div>
          );
        }

        if (block.type === 'table') {
          // Cari judul dari header markdown terdekat sebelum tabel jika ada
          let tableTitle = 'Tabel Data';
          for (let p = idx - 1; p >= 0; p--) {
            if (blocks[p].type === 'header') {
              tableTitle = (blocks[p] as { type: 'header'; level: number; text: string }).text;
              break;
            }
          }

          return (
            <div
              key={idx}
              style={{
                width: '100%',
                margin: '8px 0',
                borderRadius: '8px',
                border: '1px solid #1e293b',
                background: '#090e1a',
                boxShadow: '0 4px 14px rgba(0, 0, 0, 0.25)',
                overflow: 'hidden',
              }}
            >
              {/* Mini Action Header */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '5px 10px',
                  background: 'rgba(15, 23, 42, 0.95)',
                  borderBottom: '1px solid rgba(255, 255, 255, 0.06)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '10.5px', color: '#94a3b8', fontWeight: 600 }}>
                  <span style={{ color: '#38bdf8' }}>📋</span>
                  <span>{tableTitle} ({block.rows.length} baris)</span>
                </div>
                {onOpenTableModal && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpenTableModal({
                        headers: block.headers,
                        alignments: block.alignments,
                        rows: block.rows,
                        title: tableTitle,
                      });
                    }}
                    title="Perbesar Tampilan Tabel di Modal Layar Lebar"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      width: '22px',
                      height: '22px',
                      borderRadius: '4px',
                      background: 'rgba(56, 189, 248, 0.12)',
                      color: '#38bdf8',
                      border: '1px solid rgba(56, 189, 248, 0.3)',
                      cursor: 'pointer',
                      transition: 'all 0.15s ease',
                      padding: 0,
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.background = 'rgba(56, 189, 248, 0.25)';
                      e.currentTarget.style.color = '#ffffff';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.background = 'rgba(56, 189, 248, 0.12)';
                      e.currentTarget.style.color = '#38bdf8';
                    }}
                  >
                    <Maximize2 size={12} />
                  </button>
                )}
              </div>
              <div style={{ width: '100%', overflowX: 'auto' }}>
                <table
                  style={{
                    width: '100%',
                    borderCollapse: 'collapse',
                    fontSize: '11px',
                    textAlign: 'left',
                    color: '#cbd5e1',
                  }}
                >
                  <thead>
                    <tr style={{ background: 'linear-gradient(180deg, #1e293b 0%, #0f172a 100%)' }}>
                      {block.headers.map((header, hIdx) => {
                        const align = block.alignments[hIdx] || 'left';
                        return (
                          <th
                            key={hIdx}
                            style={{
                              padding: '7px 9px',
                              fontWeight: 700,
                              fontSize: '10.5px',
                              color: '#93c5fd',
                              textTransform: 'uppercase',
                              letterSpacing: '0.4px',
                              borderBottom: '1px solid #334155',
                              textAlign: align,
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {renderInlineMarkdown(header)}
                          </th>
                        );
                      })}
                    </tr>
                  </thead>
                  <tbody>
                    {block.rows.map((row, rIdx) => {
                      const isOdd = rIdx % 2 === 1;
                      return (
                        <tr
                          key={rIdx}
                          style={{
                            background: isOdd ? 'rgba(255, 255, 255, 0.02)' : 'transparent',
                            borderBottom:
                              rIdx === block.rows.length - 1 ? 'none' : '1px solid rgba(255, 255, 255, 0.05)',
                            transition: 'background 0.15s ease',
                          }}
                        >
                          {row.map((cell, cIdx) => {
                            const align = block.alignments[cIdx] || 'left';
                            return (
                              <td
                                key={cIdx}
                                style={{
                                  padding: '6px 9px',
                                  textAlign: align,
                                  lineHeight: '1.4',
                                  verticalAlign: 'middle',
                                }}
                              >
                                {renderTableCell(cell, false)}
                              </td>
                            );
                          })}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          );
        }

        if (block.type === 'list') {
          return (
            <div
              key={idx}
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '6px',
                margin: '4px 0',
              }}
            >
              {block.items.map((item, itemIdx) => (
                <div
                  key={itemIdx}
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '8px',
                  }}
                >
                  <span
                    style={{
                      color: '#38bdf8',
                      fontSize: '14px',
                      lineHeight: '1.2',
                      flexShrink: 0,
                      marginTop: '2px',
                    }}
                  >
                    •
                  </span>
                  <div style={{ flex: 1, fontSize: '12.5px', color: '#e2e8f0', lineHeight: '1.5' }}>
                    {renderInlineMarkdown(item)}
                  </div>
                </div>
              ))}
            </div>
          );
        }

        return (
          <p
            key={idx}
            style={{
              margin: '2px 0',
              fontSize: '12.5px',
              color: '#e2e8f0',
              lineHeight: '1.6',
            }}
          >
            {renderInlineMarkdown(block.text)}
          </p>
        );
      })}
    </div>
  );
}

// Modal View: Perbesar Tampilan Tabel Layar Penuh dengan Search & Copy
function TableModalView({
  data,
  onClose,
}: {
  data: TableModalData;
  onClose: () => void;
}) {
  const [search, setSearch] = useState('');
  const [copied, setCopied] = useState(false);

  // Close on ESC
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const filteredRows = useMemo(() => {
    if (!search.trim()) return data.rows;
    const q = search.toLowerCase();
    return data.rows.filter(row => row.some(cell => cell.toLowerCase().includes(q)));
  }, [data.rows, search]);

  const handleCopyTSV = () => {
    const headerLine = data.headers.join('\t');
    const rowLines = data.rows.map(r => r.join('\t')).join('\n');
    const tsv = `${headerLine}\n${rowLines}`;
    navigator.clipboard.writeText(tsv);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0, 0, 0, 0.78)',
        backdropFilter: 'blur(8px)',
        zIndex: 10001,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
        animation: 'fadeIn 0.2s ease',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: 'min(1120px, 95vw)',
          maxHeight: '90vh',
          background: '#090e1a',
          border: '1px solid #1e293b',
          borderRadius: '16px',
          boxShadow: '0 25px 60px -15px rgba(0, 0, 0, 0.75)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          animation: 'scaleUp 0.25s cubic-bezier(0.16, 1, 0.3, 1)',
        }}
      >
        {/* Modal Header */}
        <div
          style={{
            padding: '14px 20px',
            background: 'linear-gradient(135deg, rgba(30, 41, 59, 0.95), rgba(15, 23, 42, 0.98))',
            borderBottom: '1px solid #1e293b',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            flexWrap: 'wrap',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div
              style={{
                width: '34px',
                height: '34px',
                borderRadius: '8px',
                background: 'rgba(56, 189, 248, 0.15)',
                border: '1px solid rgba(56, 189, 248, 0.3)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#38bdf8',
                fontSize: '16px',
              }}
            >
              📋
            </div>
            <div>
              <div style={{ fontSize: '15px', fontWeight: 800, color: '#f8fafc', display: 'flex', alignItems: 'center', gap: '8px' }}>
                {data.title || 'Tampilan Tabel Lengkap'}
                <span
                  style={{
                    fontSize: '10px',
                    fontWeight: 700,
                    padding: '2px 7px',
                    borderRadius: '4px',
                    background: 'rgba(59, 130, 246, 0.2)',
                    color: '#60a5fa',
                    border: '1px solid rgba(59, 130, 246, 0.3)',
                  }}
                >
                  {data.rows.length} Baris × {data.headers.length} Kolom
                </span>
              </div>
              <div style={{ fontSize: '11px', color: '#94a3b8' }}>
                Pratinjau data tabular terstruktur dari asisten Garda AI
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            {/* Search Input */}
            <div
              style={{
                position: 'relative',
                display: 'flex',
                alignItems: 'center',
              }}
            >
              <Search
                size={14}
                color="#64748b"
                style={{ position: 'absolute', left: '10px', pointerEvents: 'none' }}
              />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari dalam tabel..."
                style={{
                  background: 'rgba(15, 23, 42, 0.8)',
                  border: '1px solid #334155',
                  borderRadius: '8px',
                  padding: '6px 12px 6px 30px',
                  fontSize: '12px',
                  color: '#f8fafc',
                  outline: 'none',
                  width: '200px',
                  transition: 'border-color 0.15s, width 0.2s',
                }}
                onFocus={(e) => {
                  e.currentTarget.style.borderColor = '#38bdf8';
                  e.currentTarget.style.width = '240px';
                }}
                onBlur={(e) => {
                  e.currentTarget.style.borderColor = '#334155';
                  e.currentTarget.style.width = '200px';
                }}
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  style={{
                    position: 'absolute',
                    right: '8px',
                    background: 'none',
                    border: 'none',
                    color: '#94a3b8',
                    cursor: 'pointer',
                    fontSize: '12px',
                    padding: 0,
                  }}
                >
                  ✕
                </button>
              )}
            </div>

            {/* Copy Table button */}
            <button
              type="button"
              onClick={handleCopyTSV}
              title="Salin tabel ke format Excel / Spreadsheet"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '6px 12px',
                background: copied ? 'rgba(34, 197, 94, 0.2)' : 'rgba(56, 189, 248, 0.12)',
                border: `1px solid ${copied ? 'rgba(34, 197, 94, 0.4)' : 'rgba(56, 189, 248, 0.3)'}`,
                color: copied ? '#4ade80' : '#38bdf8',
                borderRadius: '8px',
                fontSize: '12px',
                fontWeight: 600,
                cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
            >
              {copied ? <Check size={14} /> : <Copy size={14} />}
              <span>{copied ? 'Tersalin!' : 'Salin Tabel'}</span>
            </button>

            {/* Close Button */}
            <button
              type="button"
              onClick={onClose}
              title="Tutup Modal (ESC)"
              style={{
                padding: '6px',
                borderRadius: '8px',
                background: 'rgba(255, 255, 255, 0.05)',
                border: '1px solid rgba(255, 255, 255, 0.1)',
                color: '#94a3b8',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                transition: 'all 0.15s ease',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.color = '#ffffff';
                e.currentTarget.style.background = '#1e293b';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.color = '#94a3b8';
                e.currentTarget.style.background = 'rgba(255, 255, 255, 0.05)';
              }}
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Modal Body - Full Scrollable Table */}
        <div
          style={{
            flex: 1,
            overflow: 'auto',
            padding: '16px 20px',
            background: '#090e1a',
          }}
        >
          {filteredRows.length === 0 ? (
            <div
              style={{
                textAlign: 'center',
                padding: '48px 20px',
                color: '#94a3b8',
                fontSize: '13px',
              }}
            >
              Tidak ada baris yang sesuai dengan kata kunci "<strong>{search}</strong>"
            </div>
          ) : (
            <div
              style={{
                border: '1px solid #1e293b',
                borderRadius: '10px',
                overflow: 'hidden',
                background: '#0c1322',
              }}
            >
              <table
                style={{
                  width: '100%',
                  borderCollapse: 'collapse',
                  fontSize: '12.5px',
                  textAlign: 'left',
                  color: '#cbd5e1',
                }}
              >
                <thead>
                  <tr
                    style={{
                      background: 'linear-gradient(180deg, #1e293b 0%, #0f172a 100%)',
                      position: 'sticky',
                      top: 0,
                      zIndex: 2,
                    }}
                  >
                    <th
                      style={{
                        padding: '10px 12px',
                        width: '44px',
                        textAlign: 'center',
                        fontSize: '11px',
                        fontWeight: 700,
                        color: '#64748b',
                        borderBottom: '1px solid #334155',
                      }}
                    >
                      #
                    </th>
                    {data.headers.map((header, hIdx) => {
                      const align = data.alignments[hIdx] || 'left';
                      return (
                        <th
                          key={hIdx}
                          style={{
                            padding: '10px 14px',
                            fontWeight: 700,
                            fontSize: '11.5px',
                            color: '#93c5fd',
                            textTransform: 'uppercase',
                            letterSpacing: '0.5px',
                            borderBottom: '1px solid #334155',
                            textAlign: align,
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {renderInlineMarkdown(header)}
                        </th>
                      );
                    })}
                  </tr>
                </thead>
                <tbody>
                  {filteredRows.map((row, rIdx) => {
                    const isOdd = rIdx % 2 === 1;
                    return (
                      <tr
                        key={rIdx}
                        style={{
                          background: isOdd ? 'rgba(255, 255, 255, 0.02)' : 'transparent',
                          borderBottom:
                            rIdx === filteredRows.length - 1
                              ? 'none'
                              : '1px solid rgba(255, 255, 255, 0.05)',
                          transition: 'background 0.15s ease',
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.background = 'rgba(56, 189, 248, 0.06)';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.background = isOdd
                            ? 'rgba(255, 255, 255, 0.02)'
                            : 'transparent';
                        }}
                      >
                        <td
                          style={{
                            padding: '9px 12px',
                            textAlign: 'center',
                            color: '#64748b',
                            fontSize: '11px',
                            fontWeight: 600,
                          }}
                        >
                          {rIdx + 1}
                        </td>
                        {row.map((cell, cIdx) => {
                          const align = data.alignments[cIdx] || 'left';
                          return (
                            <td
                              key={cIdx}
                              style={{
                                padding: '9px 14px',
                                textAlign: align,
                                lineHeight: '1.5',
                                verticalAlign: 'middle',
                              }}
                            >
                              {renderTableCell(cell, false)}
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div
          style={{
            padding: '10px 20px',
            background: 'rgba(15, 23, 42, 0.95)',
            borderTop: '1px solid #1e293b',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            fontSize: '11.5px',
            color: '#94a3b8',
          }}
        >
          <div>
            Menampilkan <strong>{filteredRows.length}</strong> dari <strong>{data.rows.length}</strong> baris data
            {search && ` (difilter dengan kata kunci "${search}")`}
          </div>
          <div>
            Gunakan tombol <kbd style={{ background: '#1e293b', padding: '2px 5px', borderRadius: '4px', border: '1px solid #334155' }}>ESC</kbd> untuk menutup
          </div>
        </div>
      </div>
    </div>
  );
}

// Modal View: Perbesar Tampilan Widget Dashboard Layar Penuh
function DashboardWidgetModalView({
  widget,
  onClose,
}: {
  widget: WidgetModalData;
  onClose: () => void;
}) {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const { type, data } = widget;

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0, 0, 0, 0.78)',
        backdropFilter: 'blur(8px)',
        zIndex: 10001,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
        animation: 'fadeIn 0.2s ease',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: 'min(980px, 95vw)',
          maxHeight: '90vh',
          background: '#090e1a',
          border: '1px solid #1e293b',
          borderRadius: '16px',
          boxShadow: '0 25px 60px -15px rgba(0, 0, 0, 0.75)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          animation: 'scaleUp 0.25s cubic-bezier(0.16, 1, 0.3, 1)',
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: '14px 20px',
            background: 'linear-gradient(135deg, rgba(30, 41, 59, 0.95), rgba(15, 23, 42, 0.98))',
            borderBottom: '1px solid #1e293b',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div
              style={{
                width: '34px',
                height: '34px',
                borderRadius: '8px',
                background: 'rgba(56, 189, 248, 0.15)',
                border: '1px solid rgba(56, 189, 248, 0.3)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '16px',
              }}
            >
              {type === 'ROOM_INVENTORY_SUMMARY' ? '📊' : type === 'ROOM_DATE_SUMMARY' ? '📅' : type === 'ROOM_DATE_STATUS' ? '🛏️' : '🛠️'}
            </div>
            <div>
              <div style={{ fontSize: '15px', fontWeight: 800, color: '#f8fafc' }}>
                {widget.title || 'Dashboard Operasional Kamar'}
              </div>
              <div style={{ fontSize: '11px', color: '#94a3b8' }}>
                Tampilan Layar Penuh — Anvieo Hospitality Intelligence
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            title="Tutup (ESC)"
            style={{
              padding: '6px',
              borderRadius: '8px',
              background: 'rgba(255, 255, 255, 0.05)',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              color: '#94a3b8',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'all 0.15s ease',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.color = '#ffffff';
              e.currentTarget.style.background = '#1e293b';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.color = '#94a3b8';
              e.currentTarget.style.background = 'rgba(255, 255, 255, 0.05)';
            }}
          >
            <X size={16} />
          </button>
        </div>

        {/* Body Content per Widget Type */}
        <div style={{ flex: 1, overflow: 'auto', padding: '20px' }}>
          {type === 'ROOM_INVENTORY_SUMMARY' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {/* Top Banner with Occupancy Gauge */}
              <div
                style={{
                  background: 'linear-gradient(135deg, rgba(30, 41, 59, 0.6), rgba(15, 23, 42, 0.8))',
                  border: '1px solid #334155',
                  borderRadius: '12px',
                  padding: '16px 20px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '20px',
                  flexWrap: 'wrap',
                }}
              >
                <div>
                  <div style={{ fontSize: '12px', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.5px', fontWeight: 600 }}>
                    Tingkat Okupansi Hari Ini
                  </div>
                  <div style={{ fontSize: '28px', fontWeight: 900, color: '#38bdf8', marginTop: '2px' }}>
                    {data.occupancy_rate_pct}%
                  </div>
                  <div style={{ fontSize: '12px', color: '#cbd5e1', marginTop: '2px' }}>
                    {data.occupied_total} dari {data.available_rooms_total} kamar siap jual terisi
                  </div>
                </div>

                {/* Big Progress bar */}
                <div style={{ flex: 1, minWidth: '220px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: '#94a3b8', marginBottom: '4px' }}>
                    <span>Progress Okupansi</span>
                    <span style={{ fontWeight: 700, color: '#10b981' }}>{data.occupancy_rate_pct}%</span>
                  </div>
                  <div style={{ width: '100%', height: '10px', background: '#1e293b', borderRadius: '5px', overflow: 'hidden' }}>
                    <div
                      style={{
                        width: `${Math.min(100, data.occupancy_rate_pct || 0)}%`,
                        height: '100%',
                        background: 'linear-gradient(90deg, #3b82f6, #10b981)',
                        transition: 'width 0.5s ease',
                      }}
                    />
                  </div>
                </div>
              </div>

              {/* KPI Cards Grid */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '10px' }}>
                <div style={{ background: 'rgba(15, 23, 42, 0.8)', border: '1px solid #334155', borderRadius: '10px', padding: '12px', textAlign: 'center' }}>
                  <div style={{ fontSize: '11px', color: '#94a3b8', fontWeight: 600 }}>Total Kamar Fisik</div>
                  <div style={{ fontSize: '22px', fontWeight: 800, color: '#f8fafc', marginTop: '4px' }}>{data.total_rooms}</div>
                </div>
                <div style={{ background: 'rgba(16, 185, 129, 0.12)', border: '1px solid rgba(16, 185, 129, 0.3)', borderRadius: '10px', padding: '12px', textAlign: 'center' }}>
                  <div style={{ fontSize: '11px', color: '#10b981', fontWeight: 700 }}>VC (Clean Ready)</div>
                  <div style={{ fontSize: '22px', fontWeight: 800, color: '#f8fafc', marginTop: '4px' }}>{data.counts?.vacant_clean || 0}</div>
                </div>
                <div style={{ background: 'rgba(5, 150, 105, 0.12)', border: '1px solid rgba(5, 150, 105, 0.3)', borderRadius: '10px', padding: '12px', textAlign: 'center' }}>
                  <div style={{ fontSize: '11px', color: '#34d399', fontWeight: 700 }}>VI (Inspected)</div>
                  <div style={{ fontSize: '22px', fontWeight: 800, color: '#f8fafc', marginTop: '4px' }}>{data.counts?.vacant_inspected || 0}</div>
                </div>
                <div style={{ background: 'rgba(245, 158, 11, 0.12)', border: '1px solid rgba(245, 158, 11, 0.3)', borderRadius: '10px', padding: '12px', textAlign: 'center' }}>
                  <div style={{ fontSize: '11px', color: '#f59e0b', fontWeight: 700 }}>VD (Dirty HK)</div>
                  <div style={{ fontSize: '22px', fontWeight: 800, color: '#f8fafc', marginTop: '4px' }}>{data.counts?.vacant_dirty || 0}</div>
                </div>
                <div style={{ background: 'rgba(37, 99, 235, 0.12)', border: '1px solid rgba(37, 99, 235, 0.3)', borderRadius: '10px', padding: '12px', textAlign: 'center' }}>
                  <div style={{ fontSize: '11px', color: '#60a5fa', fontWeight: 700 }}>OC (Occupied)</div>
                  <div style={{ fontSize: '22px', fontWeight: 800, color: '#f8fafc', marginTop: '4px' }}>{data.counts?.occupied_clean || 0}</div>
                </div>
                <div style={{ background: 'rgba(153, 27, 27, 0.18)', border: '1px solid rgba(153, 27, 27, 0.4)', borderRadius: '10px', padding: '12px', textAlign: 'center' }}>
                  <div style={{ fontSize: '11px', color: '#f87171', fontWeight: 700 }}>OOO (Rusak)</div>
                  <div style={{ fontSize: '22px', fontWeight: 800, color: '#f8fafc', marginTop: '4px' }}>{data.counts?.out_of_order || 0}</div>
                </div>
                <div style={{ background: 'rgba(100, 116, 139, 0.18)', border: '1px solid rgba(100, 116, 139, 0.4)', borderRadius: '10px', padding: '12px', textAlign: 'center' }}>
                  <div style={{ fontSize: '11px', color: '#94a3b8', fontWeight: 700 }}>OOS (Ringan)</div>
                  <div style={{ fontSize: '22px', fontWeight: 800, color: '#f8fafc', marginTop: '4px' }}>{data.counts?.out_of_service || 0}</div>
                </div>
              </div>

              {/* Action Buttons */}
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '10px' }}>
                <a
                  href="/hotel/stay-view"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '8px 16px',
                    borderRadius: '8px',
                    background: '#2563eb',
                    color: '#ffffff',
                    fontWeight: 600,
                    fontSize: '12.5px',
                    textDecoration: 'none',
                    transition: 'background 0.15s',
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.background = '#1d4ed8')}
                  onMouseLeave={(e) => (e.currentTarget.style.background = '#2563eb')}
                >
                  <span>Buka Timeline Stay View Tape Chart ➔</span>
                </a>
              </div>
            </div>
          )}

          {type === 'ROOM_DATE_SUMMARY' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div
                style={{
                  background: 'linear-gradient(135deg, rgba(30, 41, 59, 0.6), rgba(15, 23, 42, 0.8))',
                  border: '1px solid #3b82f6',
                  borderRadius: '12px',
                  padding: '16px 20px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '16px',
                }}
              >
                <div>
                  <div style={{ fontSize: '12px', color: '#94a3b8', fontWeight: 600 }}>Tanggal Acuan</div>
                  <div style={{ fontSize: '20px', fontWeight: 800, color: '#f8fafc', marginTop: '2px' }}>
                    {data.target_date_formatted || data.target_date}
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: '12px', color: '#94a3b8', fontWeight: 600 }}>Prakiraan Okupansi</div>
                  <div style={{ fontSize: '24px', fontWeight: 900, color: '#10b981', marginTop: '2px' }}>
                    {data.occupancy_pct}%
                  </div>
                </div>
              </div>

              {/* KPI Stat Cards */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '10px' }}>
                <div style={{ background: 'rgba(15, 23, 42, 0.8)', border: '1px solid #334155', borderRadius: '10px', padding: '12px', textAlign: 'center' }}>
                  <div style={{ fontSize: '11px', color: '#94a3b8', fontWeight: 600 }}>Total Kamar</div>
                  <div style={{ fontSize: '20px', fontWeight: 800, color: '#f8fafc', marginTop: '2px' }}>{data.total_rooms}</div>
                </div>
                <div style={{ background: 'rgba(16, 185, 129, 0.12)', border: '1px solid rgba(16, 185, 129, 0.3)', borderRadius: '10px', padding: '12px', textAlign: 'center' }}>
                  <div style={{ fontSize: '11px', color: '#10b981', fontWeight: 700 }}>Kamar Siap Jual</div>
                  <div style={{ fontSize: '20px', fontWeight: 800, color: '#f8fafc', marginTop: '2px' }}>{data.available_rooms_count}</div>
                </div>
                <div style={{ background: 'rgba(37, 99, 235, 0.12)', border: '1px solid rgba(37, 99, 235, 0.3)', borderRadius: '10px', padding: '12px', textAlign: 'center' }}>
                  <div style={{ fontSize: '11px', color: '#60a5fa', fontWeight: 700 }}>Kamar Terisi / Booked</div>
                  <div style={{ fontSize: '20px', fontWeight: 800, color: '#f8fafc', marginTop: '2px' }}>{data.occupied_count}</div>
                </div>
                <div style={{ background: 'rgba(245, 158, 11, 0.12)', border: '1px solid rgba(245, 158, 11, 0.3)', borderRadius: '10px', padding: '12px', textAlign: 'center' }}>
                  <div style={{ fontSize: '11px', color: '#f59e0b', fontWeight: 700 }}>Due In (Kedatangan)</div>
                  <div style={{ fontSize: '20px', fontWeight: 800, color: '#f8fafc', marginTop: '2px' }}>{data.due_ins_count || 0}</div>
                </div>
              </div>

              {/* Available Rooms by Type Table */}
              {data.available_by_type && data.available_by_type.length > 0 && (
                <div>
                  <div style={{ fontSize: '13px', fontWeight: 700, color: '#f8fafc', marginBottom: '8px' }}>
                    🏨 Rincian Tipe Kamar Siap Jual
                  </div>
                  <div style={{ border: '1px solid #1e293b', borderRadius: '10px', overflow: 'hidden' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px', textAlign: 'left', color: '#cbd5e1' }}>
                      <thead>
                        <tr style={{ background: '#1e293b' }}>
                          <th style={{ padding: '8px 12px', color: '#93c5fd', fontWeight: 700 }}>Tipe Kamar</th>
                          <th style={{ padding: '8px 12px', color: '#93c5fd', fontWeight: 700, textAlign: 'center' }}>Unit Siap</th>
                          <th style={{ padding: '8px 12px', color: '#93c5fd', fontWeight: 700 }}>Nomor Kamar</th>
                          <th style={{ padding: '8px 12px', color: '#93c5fd', fontWeight: 700, textAlign: 'right' }}>Tarif Dasar</th>
                          <th style={{ padding: '8px 12px', color: '#93c5fd', fontWeight: 700 }}>Tipe Bed</th>
                        </tr>
                      </thead>
                      <tbody>
                        {data.available_by_type.map((item: any, idx: number) => (
                          <tr key={idx} style={{ borderBottom: '1px solid #1e293b', background: idx % 2 === 1 ? 'rgba(255,255,255,0.02)' : 'transparent' }}>
                            <td style={{ padding: '8px 12px', fontWeight: 600, color: '#f8fafc' }}>{item.room_type_name}</td>
                            <td style={{ padding: '8px 12px', textAlign: 'center', fontWeight: 700, color: '#10b981' }}>{item.count} unit</td>
                            <td style={{ padding: '8px 12px' }}>{item.room_numbers?.join(', ')}</td>
                            <td style={{ padding: '8px 12px', textAlign: 'right', fontWeight: 700, color: '#60a5fa' }}>Rp {(item.base_rate || 0).toLocaleString('id-ID')}</td>
                            <td style={{ padding: '8px 12px', color: '#94a3b8' }}>{item.bed_type}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {type === 'ROOM_DATE_STATUS' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div
                style={{
                  background: 'linear-gradient(135deg, rgba(30, 41, 59, 0.6), rgba(15, 23, 42, 0.8))',
                  border: `1px solid ${data.status_color || '#38bdf8'}`,
                  borderRadius: '12px',
                  padding: '16px 20px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <BedDouble size={20} color="#38bdf8" />
                    <span style={{ fontSize: '20px', fontWeight: 800, color: '#f8fafc' }}>
                      Kamar {data.room_number}
                    </span>
                    <span style={{ fontSize: '13px', color: '#94a3b8' }}>• {data.room_type_name}</span>
                  </div>
                  <div style={{ fontSize: '12px', color: '#cbd5e1', marginTop: '4px' }}>
                    📅 Tanggal Target: <strong>{data.target_date_formatted || data.target_date}</strong>
                  </div>
                </div>
                <span
                  style={{
                    fontSize: '12px',
                    fontWeight: 800,
                    padding: '6px 14px',
                    borderRadius: '8px',
                    background: data.status_color ? `${data.status_color}25` : 'rgba(16, 185, 129, 0.15)',
                    border: `1px solid ${data.status_color || '#10b981'}`,
                    color: data.status_color || '#10b981',
                    textTransform: 'uppercase',
                    letterSpacing: '0.5px',
                  }}
                >
                  {data.status_label || (data.is_available ? 'TERSEDIA' : 'TIDAK TERSEDIA')}
                </span>
              </div>

              {/* Specs Grid */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px' }}>
                <div style={{ background: 'rgba(15, 23, 42, 0.8)', border: '1px solid #334155', borderRadius: '10px', padding: '12px' }}>
                  <div style={{ fontSize: '11px', color: '#94a3b8' }}>Tarif Dasar / Malam</div>
                  <div style={{ fontSize: '16px', fontWeight: 800, color: '#60a5fa', marginTop: '2px' }}>
                    Rp {(data.base_rate || 0).toLocaleString('id-ID')}
                  </div>
                </div>
                <div style={{ background: 'rgba(15, 23, 42, 0.8)', border: '1px solid #334155', borderRadius: '10px', padding: '12px' }}>
                  <div style={{ fontSize: '11px', color: '#94a3b8' }}>Tipe Kasur</div>
                  <div style={{ fontSize: '16px', fontWeight: 800, color: '#f8fafc', marginTop: '2px' }}>
                    {data.bed_type || 'King Bed'}
                  </div>
                </div>
                <div style={{ background: 'rgba(15, 23, 42, 0.8)', border: '1px solid #334155', borderRadius: '10px', padding: '12px' }}>
                  <div style={{ fontSize: '11px', color: '#94a3b8' }}>Lantai & Kapasitas</div>
                  <div style={{ fontSize: '16px', fontWeight: 800, color: '#f8fafc', marginTop: '2px' }}>
                    Lantai {data.floor_number || 1} • {data.max_occupancy || 2} Orang
                  </div>
                </div>
              </div>

              {/* Reservation Card if booked */}
              {data.reservation && (
                <div style={{ background: 'rgba(37, 99, 235, 0.12)', border: '1px solid rgba(59, 130, 246, 0.35)', borderRadius: '12px', padding: '16px' }}>
                  <div style={{ fontSize: '13px', fontWeight: 700, color: '#93c5fd', marginBottom: '8px' }}>
                    📋 Data Reservasi Aktif
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '10px', fontSize: '12px' }}>
                    <div>Nama Tamu: <strong style={{ color: '#f8fafc' }}>{data.reservation.guest_name}</strong></div>
                    <div>Nomor Reservasi: <strong style={{ color: '#f8fafc' }}>#{data.reservation.reservation_no}</strong></div>
                    <div>Check-In: <strong>{data.reservation.check_in_date}</strong></div>
                    <div>Check-Out: <strong>{data.reservation.check_out_date}</strong> ({data.reservation.total_nights} Malam)</div>
                    <div>Sumber: <strong>{data.reservation.booking_source}</strong></div>
                    <div>Kontak: <strong>{data.reservation.guest_phone || '-'}</strong></div>
                  </div>
                </div>
              )}
            </div>
          )}

          {type === 'MAINTENANCE_TICKET_CREATED' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ background: 'linear-gradient(135deg, rgba(220, 38, 38, 0.15), rgba(15, 23, 42, 0.95))', border: '1px solid #ef4444', borderRadius: '12px', padding: '16px 20px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Wrench size={20} color="#ef4444" />
                    <span style={{ fontSize: '18px', fontWeight: 800, color: '#fca5a5' }}>
                      Tiket Pemeliharaan: {data.ticket_no}
                    </span>
                  </div>
                  <span style={{ padding: '4px 10px', borderRadius: '6px', background: data.severity === 'CRITICAL' ? '#ef4444' : '#f59e0b', color: '#ffffff', fontWeight: 800, fontSize: '11px' }}>
                    {data.severity}
                  </span>
                </div>
                <div style={{ fontSize: '14px', color: '#f8fafc', fontWeight: 600, marginTop: '12px' }}>
                  Kamar {data.room_number}: {data.title}
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: '#94a3b8', borderTop: '1px solid #334155', paddingTop: '10px', marginTop: '12px' }}>
                  <span>Target SLA: <strong>{data.sla_minutes} Menit</strong></span>
                  <span>Status Kamar Diubah Ke: <strong style={{ color: '#f87171' }}>{data.room_status_changed?.toUpperCase()}</strong></span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div
          style={{
            padding: '10px 20px',
            background: 'rgba(15, 23, 42, 0.95)',
            borderTop: '1px solid #1e293b',
            display: 'flex',
            justifyContent: 'space-between',
            fontSize: '11.5px',
            color: '#94a3b8',
          }}
        >
          <span>Garda AI Copilot Hospitality Management System</span>
          <span>Gunakan tombol <kbd style={{ background: '#1e293b', padding: '2px 5px', borderRadius: '4px', border: '1px solid #334155' }}>ESC</kbd> untuk menutup</span>
        </div>
      </div>
    </div>
  );
}

// Format speech text with natural pauses between lists, headers, and paragraphs
function formatTextForSpeech(raw: string): string {
  if (!raw) return '';

  // Bersihkan dulu istilah kurung bahasa Inggris dan LaTeX
  let text = cleanContentForDisplay(raw);

  // Ubah simbol persen dan pecahan agar dibaca alami oleh TTS
  text = text.replace(/(\d+(?:[.,]\d+)?)\s*%/g, '$1 persen');
  text = text.replace(/(\d+)\s*\/\s*(\d+)/g, '$1 per $2');
  text = text.replace(/\s*=\s*/g, ' sama dengan ');

  const lines = text.split(/\r?\n/);
  const resultBlocks: string[] = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();
    if (!trimmed) continue;

    // Skip horizontal dividers
    if (/^(\*{3,}|-{3,}|_{3,})$/.test(trimmed)) {
      continue;
    }

    // Skip markdown table delimiter rows
    if (trimmed.includes('|') && isTableDelimiter(trimmed)) {
      continue;
    }

    // Convert markdown table rows into clean natural spoken summary
    if (trimmed.startsWith('|') && trimmed.endsWith('|')) {
      const cells = parseTableRow(trimmed);
      if (cells.length > 0) {
        resultBlocks.push(cells.join(', '));
        continue;
      }
    }

    // Header
    const headerMatch = trimmed.match(/^#+\s*(.+)$/);
    if (headerMatch) {
      let hText = headerMatch[1]
        .replace(/[\u{1F300}-\u{1FAD6}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{FE00}-\u{FE0F}]/gu, '')
        .replace(/[\*\_~`]/g, '')
        .trim();
      if (hText) {
        if (!/[.!?:]$/.test(hText)) hText += '.';
        resultBlocks.push(hText + ' ...');
      }
      continue;
    }

    // List item
    const listMatch = trimmed.match(/^[\*\-•]\s+(.+)$/) || trimmed.match(/^(\d+)\.\s+(.+)$/);
    if (listMatch) {
      let itemText = (listMatch[2] || listMatch[1])
        .replace(/[\u{1F300}-\u{1FAD6}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{FE00}-\u{FE0F}]/gu, '')
        .replace(/\*\*(.*?)\*\*/g, '$1')
        .replace(/\*(.*?)\*/g, '$1')
        .replace(/`([^`]+)`/g, '$1')
        .replace(/\bvs\.?\b/gi, 'versus')
        .trim();

      if (itemText) {
        if (!/[.!?:]$/.test(itemText)) itemText += '.';
        resultBlocks.push(itemText + ' ...');
      }
      continue;
    }

    // Regular text
    let cleanLine = trimmed
      .replace(/[\u{1F300}-\u{1FAD6}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{FE00}-\u{FE0F}]/gu, '')
      .replace(/\$\s*\\rightarrow\s*\$|\\rightarrow|\$\s*\\to\s*\$|→/gi, ' ke ')
      .replace(/\$\s*\\Rightarrow\s*\$|\\Rightarrow|⇒/gi, ' menuju ')
      .replace(/\$\s*\\times\s*\$|\\times|×/gi, ' kali ')
      .replace(/\$([^\$\n]+)\$/g, '$1')
      .replace(/\*\*(.*?)\*\*/g, '$1')
      .replace(/\*(.*?)\*/g, '$1')
      .replace(/`([^`]+)`/g, '$1')
      .replace(/[\_~#\\+]/g, ' ')
      .replace(/\bvs\.?\b/gi, 'versus')
      .trim();

    if (cleanLine) {
      if (!/[.!?:]$/.test(cleanLine)) cleanLine += '.';
      resultBlocks.push(cleanLine);
    }
  }

  return resultBlocks
    .join(' ')
    .replace(/\s+/g, ' ')
    .replace(/\.\.\.\s*\.\.\./g, '...')
    .trim();
}

// ═══════════════════════════════════════════════════
// RESERVATION SLIDER PANEL — Side Drawer untuk Detail Reservasi
// ═══════════════════════════════════════════════════
function ReservationSliderPanel({
  isOpen,
  onClose,
  data,
}: {
  isOpen: boolean;
  onClose: () => void;
  data: any;
}) {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !data) return null;

  const reservation = data.reservation;
  const roomNumber = data.room_number;
  const roomType = data.room_type_name;
  const statusLabel = data.status_label || (data.is_available ? 'TERSEDIA' : 'TERISI');
  const statusColor = data.status_color || '#0d9488';

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0, 0, 0, 0.55)',
        backdropFilter: 'blur(4px)',
        zIndex: 10002,
        animation: 'fadeIn 0.2s ease',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          position: 'absolute',
          top: 0,
          right: 0,
          width: 'min(420px, 90vw)',
          height: '100vh',
          background: 'linear-gradient(180deg, #0b1120 0%, #0f172a 100%)',
          borderLeft: '1px solid #1e293b',
          boxShadow: '-8px 0 30px rgba(0, 0, 0, 0.5)',
          display: 'flex',
          flexDirection: 'column',
          animation: 'slideInRight 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
          overflow: 'hidden',
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: '16px 20px',
            background: 'linear-gradient(135deg, rgba(30, 41, 59, 0.95), rgba(15, 23, 42, 0.98))',
            borderBottom: '1px solid #1e293b',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '10px',
                background: `${statusColor}20`,
                border: `1px solid ${statusColor}50`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Users size={18} color={statusColor} />
            </div>
            <div>
              <div style={{ fontSize: '14px', fontWeight: 800, color: '#f8fafc' }}>
                Detail Reservasi
              </div>
              <div style={{ fontSize: '11px', color: '#94a3b8' }}>
                Kamar {roomNumber} • {roomType}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{
              padding: '6px',
              borderRadius: '8px',
              background: 'rgba(255, 255, 255, 0.05)',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              color: '#94a3b8',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'all 0.15s ease',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.color = '#ffffff';
              e.currentTarget.style.background = '#1e293b';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.color = '#94a3b8';
              e.currentTarget.style.background = 'rgba(255, 255, 255, 0.05)';
            }}
          >
            <X size={16} />
          </button>
        </div>

        {/* Body */}
        <div style={{ flex: 1, overflow: 'auto', padding: '20px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Room & Status Banner */}
          <div
            style={{
              background: `${statusColor}12`,
              border: `1px solid ${statusColor}35`,
              borderRadius: '12px',
              padding: '16px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <BedDouble size={20} color="#38bdf8" />
                <span style={{ fontSize: '20px', fontWeight: 900, color: '#f8fafc' }}>
                  Kamar {roomNumber}
                </span>
              </div>
              <div style={{ fontSize: '12px', color: '#94a3b8', marginTop: '4px' }}>
                {roomType} • Lantai {data.floor_number || 1}
              </div>
            </div>
            <span
              style={{
                fontSize: '11px',
                fontWeight: 800,
                padding: '5px 12px',
                borderRadius: '8px',
                background: `${statusColor}25`,
                border: `1px solid ${statusColor}`,
                color: statusColor,
                textTransform: 'uppercase',
                letterSpacing: '0.5px',
              }}
            >
              {statusLabel}
            </span>
          </div>

          {/* Room Specs */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '10px' }}>
            <div style={{ background: 'rgba(15, 23, 42, 0.8)', border: '1px solid #334155', borderRadius: '10px', padding: '12px' }}>
              <div style={{ fontSize: '10px', color: '#64748b', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.3px' }}>Tarif / Malam</div>
              <div style={{ fontSize: '16px', fontWeight: 800, color: '#60a5fa', marginTop: '4px' }}>
                Rp {(data.base_rate || 0).toLocaleString('id-ID')}
              </div>
            </div>
            <div style={{ background: 'rgba(15, 23, 42, 0.8)', border: '1px solid #334155', borderRadius: '10px', padding: '12px' }}>
              <div style={{ fontSize: '10px', color: '#64748b', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.3px' }}>Tipe Kasur</div>
              <div style={{ fontSize: '16px', fontWeight: 800, color: '#f8fafc', marginTop: '4px' }}>
                {data.bed_type || 'King Bed'}
              </div>
            </div>
          </div>

          {/* Reservation Details */}
          {reservation && (
            <div
              style={{
                background: 'rgba(37, 99, 235, 0.08)',
                border: '1px solid rgba(59, 130, 246, 0.25)',
                borderRadius: '12px',
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  padding: '12px 16px',
                  background: 'rgba(37, 99, 235, 0.12)',
                  borderBottom: '1px solid rgba(59, 130, 246, 0.2)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                }}
              >
                <Users size={14} color="#93c5fd" />
                <span style={{ fontSize: '12px', fontWeight: 700, color: '#93c5fd' }}>
                  Data Tamu & Reservasi
                </span>
              </div>

              <div style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
                {/* Guest Name */}
                <div>
                  <div style={{ fontSize: '10px', color: '#64748b', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.3px', marginBottom: '4px' }}>
                    Nama Tamu
                  </div>
                  <div style={{ fontSize: '16px', fontWeight: 800, color: '#f8fafc' }}>
                    {reservation.guest_name}
                  </div>
                </div>

                {/* Reservation Number */}
                <div>
                  <div style={{ fontSize: '10px', color: '#64748b', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.3px', marginBottom: '4px' }}>
                    Nomor Reservasi
                  </div>
                  <div style={{ fontSize: '14px', fontWeight: 700, color: '#38bdf8', fontFamily: 'monospace' }}>
                    #{reservation.reservation_no}
                  </div>
                </div>

                {/* Date Range */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr auto 1fr', gap: '8px', alignItems: 'center' }}>
                  <div style={{ background: 'rgba(15, 23, 42, 0.6)', borderRadius: '8px', padding: '10px', textAlign: 'center' }}>
                    <div style={{ fontSize: '9px', color: '#64748b', fontWeight: 600, textTransform: 'uppercase' }}>Check-In</div>
                    <div style={{ fontSize: '13px', fontWeight: 800, color: '#10b981', marginTop: '2px' }}>
                      {reservation.check_in_date}
                    </div>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2px' }}>
                    <ArrowRight size={14} color="#475569" />
                    <span style={{ fontSize: '10px', fontWeight: 700, color: '#94a3b8' }}>
                      {reservation.total_nights} mlm
                    </span>
                  </div>
                  <div style={{ background: 'rgba(15, 23, 42, 0.6)', borderRadius: '8px', padding: '10px', textAlign: 'center' }}>
                    <div style={{ fontSize: '9px', color: '#64748b', fontWeight: 600, textTransform: 'uppercase' }}>Check-Out</div>
                    <div style={{ fontSize: '13px', fontWeight: 800, color: '#f59e0b', marginTop: '2px' }}>
                      {reservation.check_out_date}
                    </div>
                  </div>
                </div>

                {/* Booking Source & Contact */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  <div>
                    <div style={{ fontSize: '10px', color: '#64748b', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '4px', marginBottom: '4px' }}>
                      <Globe size={10} /> Sumber Booking
                    </div>
                    <div style={{ fontSize: '12px', fontWeight: 600, color: '#e2e8f0' }}>
                      {reservation.booking_source || '-'}
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: '10px', color: '#64748b', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '4px', marginBottom: '4px' }}>
                      <Phone size={10} /> Kontak
                    </div>
                    <div style={{ fontSize: '12px', fontWeight: 600, color: '#e2e8f0' }}>
                      {reservation.guest_phone || '-'}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {!reservation && (
            <div style={{
              textAlign: 'center',
              padding: '32px 16px',
              color: '#64748b',
              fontSize: '12px',
            }}>
              Tidak ada data reservasi aktif untuk kamar ini pada tanggal yang diminta.
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div
          style={{
            padding: '14px 20px',
            background: 'rgba(15, 23, 42, 0.95)',
            borderTop: '1px solid #1e293b',
            display: 'flex',
            justifyContent: 'flex-end',
            gap: '10px',
          }}
        >
          <button
            type="button"
            onClick={onClose}
            style={{
              padding: '8px 16px',
              borderRadius: '8px',
              background: 'rgba(255, 255, 255, 0.05)',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              color: '#94a3b8',
              fontSize: '12px',
              fontWeight: 600,
              cursor: 'pointer',
              transition: 'all 0.15s',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = '#1e293b';
              e.currentTarget.style.color = '#f1f5f9';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = 'rgba(255, 255, 255, 0.05)';
              e.currentTarget.style.color = '#94a3b8';
            }}
          >
            Tutup
          </button>
          <a
            href="/hotel/stay-view"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '8px 16px',
              borderRadius: '8px',
              background: 'linear-gradient(135deg, #0284c7, #2563eb)',
              color: '#ffffff',
              fontWeight: 700,
              fontSize: '12px',
              textDecoration: 'none',
              transition: 'opacity 0.15s',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.opacity = '0.85')}
            onMouseLeave={(e) => (e.currentTarget.style.opacity = '1')}
          >
            Buka Stay View <ArrowRight size={13} />
          </a>
        </div>
      </div>
    </div>
  );
}

export default function AIChat({ isOpen, onClose, user, tenant, pathname }: AIChatProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  
  // AI Voice / Sound Output - Default: ON (unmuted) agar suara Garda langsung terdengar
  const [isMuted, setIsMuted] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('garda_voice_muted');
      if (saved !== null) return saved === 'true';
    }
    return false; // Default: Sound ON
  });
  const [playingMsgId, setPlayingMsgId] = useState<string | null>(null);
  const currentAudioRef = useRef<HTMLAudioElement | null>(null);
  const sharedAudioRef = useRef<HTMLAudioElement | null>(null);
  const audioSeqRef = useRef<number>(0);

  // Panel Layout: Expandable / Wide Screen Mode
  const [isExpanded, setIsExpanded] = useState<boolean>(false);

  // Modals for Enlarged View (Tabel & Dashboard Widget)
  const [tableModalData, setTableModalData] = useState<TableModalData | null>(null);
  const [widgetModalData, setWidgetModalData] = useState<WidgetModalData | null>(null);

  // Walk-in Wizard triggered from AI room listing
  const [walkInWizardOpen, setWalkInWizardOpen] = useState(false);
  const [walkInRoomNumber, setWalkInRoomNumber] = useState<string>('');
  const [walkInCheckInDate, setWalkInCheckInDate] = useState<string>('');

  // Reservation Slider Panel
  const [reservationSliderOpen, setReservationSliderOpen] = useState(false);
  const [reservationSliderData, setReservationSliderData] = useState<any>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // Pre-unlock audio element within synchronous user gesture to bypass browser autoplay restrictions
  const unlockAudio = () => {
    if (typeof window === 'undefined') return;
    try {
      if (!sharedAudioRef.current) {
        sharedAudioRef.current = new Audio();
      }
      sharedAudioRef.current.src = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA=';
      sharedAudioRef.current.play().catch(() => {});
    } catch {}
  };

  const toggleMute = () => {
    setIsMuted(prev => {
      const next = !prev;
      if (typeof window !== 'undefined') {
        localStorage.setItem('garda_voice_muted', String(next));
      }
      if (next) {
        stopAudio();
      } else {
        unlockAudio();
      }
      return next;
    });
  };

  // Stop current playing audio & speech synthesis
  const stopAudio = () => {
    audioSeqRef.current += 1;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {}
    }
    if (currentAudioRef.current) {
      try {
        currentAudioRef.current.pause();
        currentAudioRef.current.currentTime = 0;
        currentAudioRef.current.src = '';
      } catch {}
      currentAudioRef.current = null;
    }
    setPlayingMsgId(null);
  };

  // Browser SpeechSynthesis fallback - dipastikan bersuara pria (Garda)
  const playBrowserSpeech = (text: string, msgId: string, seq: number) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      if (audioSeqRef.current === seq) setPlayingMsgId(null);
      return;
    }

    try {
      window.speechSynthesis.cancel();

      const cleanText = formatTextForSpeech(text);

      if (!cleanText) {
        if (audioSeqRef.current === seq) setPlayingMsgId(null);
        return;
      }

      const utterance = new SpeechSynthesisUtterance(cleanText);
      utterance.lang = 'id-ID';
      utterance.rate = 1.0;

      // Cari suara pria (male voice) di sistem operasi pengguna
      const voices = window.speechSynthesis.getVoices();
      const idVoices = voices.filter(v => v.lang.startsWith('id') || v.lang.replace('_', '-').includes('id-ID'));

      // Cari suara pria spesifik (nama mengandung ardi, male, laki, andika, david, dll)
      const maleVoice = idVoices.find(v => 
        /\b(male|laki|pria|ardi|andika|bambang|david|george|alex)\b/i.test(v.name)
      );

      if (maleVoice) {
        utterance.voice = maleVoice;
        utterance.pitch = 0.92;
      } else if (idVoices.length > 0) {
        utterance.voice = idVoices[0];
        // Jika suara bawaan OS adalah wanita (misal Damayanti di macOS / Google Bahasa Indonesia),
        // turunkan pitch ke 0.70 agar terdengar maskulin dan berwibawa khas Garda (pria)!
        utterance.pitch = 0.70;
      } else {
        // Jika tidak ada suara id-ID sama sekali, turunkan pitch suara default ke 0.70
        utterance.pitch = 0.70;
      }

      utterance.onstart = () => {
        if (audioSeqRef.current === seq) setPlayingMsgId(msgId);
      };
      utterance.onend = () => {
        if (audioSeqRef.current === seq) setPlayingMsgId(null);
      };
      utterance.onerror = () => {
        if (audioSeqRef.current === seq) setPlayingMsgId(null);
      };
      window.speechSynthesis.speak(utterance);
    } catch {
      if (audioSeqRef.current === seq) setPlayingMsgId(null);
    }
  };

  // Play TTS with live Edge TTS (id-ID-ArdiNeural: Suara Pria Garda) or browser fallback
  const playTTS = async (text: string, msgId: string) => {
    stopAudio();
    const seq = ++audioSeqRef.current;
    setPlayingMsgId(msgId);

    const speechText = formatTextForSpeech(text);

    try {
      const res = await fetch('/api/garda-tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: speechText,
          voice: 'id-ID-ArdiNeural', // Suara pria Garda resmi
          speed: 1.0,
        }),
      });

      if (audioSeqRef.current !== seq) return;

      if (!res.ok) {
        playBrowserSpeech(text, msgId, seq);
        return;
      }

      const blob = await res.blob();
      if (audioSeqRef.current !== seq) return;

      const url = URL.createObjectURL(blob);
      // Gunakan audio element yang sudah di-unlock pada gesture interaksi pengguna
      const audio = sharedAudioRef.current || new Audio();
      sharedAudioRef.current = audio;
      audio.src = url;
      currentAudioRef.current = audio;

      audio.onended = () => {
        if (audioSeqRef.current === seq) {
          setPlayingMsgId(null);
          currentAudioRef.current = null;
        }
      };
      audio.onerror = () => {
        if (audioSeqRef.current === seq) {
          playBrowserSpeech(text, msgId, seq);
        }
      };

      await audio.play().catch(() => {
        if (audioSeqRef.current === seq) {
          playBrowserSpeech(text, msgId, seq);
        }
      });
    } catch {
      if (audioSeqRef.current === seq) {
        playBrowserSpeech(text, msgId, seq);
      }
    }
  };

  // Active property / branch resolution
  const activeBranch: BranchLike | null = useMemo(() => {
    if (!user?.allowed_branches || user.allowed_branches.length === 0) return null;
    const found = user.allowed_branches.find((b: BranchLike) => b.id === user.active_branch_id);
    return found || user.allowed_branches[0] || null;
  }, [user]);

  const wilayah = useMemo(() => activeBranch ? resolveWilayah(activeBranch) : null, [activeBranch]);
  const cabang = useMemo(() => activeBranch ? resolveCabang(activeBranch) : null, [activeBranch]);
  const propertyName = activeBranch?.name || 'Royal Heritage Hotel & Resort';
  const hospitalityType = activeBranch?.jenis_bisnis || activeBranch?.hospitality_type || 'Hotel & Resort';

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 300);
    } else {
      stopAudio();
    }
  }, [isOpen]);

  useEffect(() => {
    return () => {
      stopAudio();
    };
  }, []);

  const handleSend = async (messageText?: string) => {
    const textToSend = (messageText || input).trim();
    if (!textToSend || isTyping) return;

    // Pre-unlock audio element dalam synchronous gesture pengguna agar autoplay tidak diblokir browser
    unlockAudio();

    const userMsg: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: textToSend,
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsTyping(true);

    try {
      const payload = {
        message: textToSend,
        branch_id: activeBranch?.id,
        property_name: propertyName,
        wilayah_name: wilayah?.name || 'Wilayah Operasional',
        cabang_name: cabang?.name || 'Cabang Utama',
        hospitality_type: hospitalityType,
        current_page: pathname || '',
        session_id: `garda-hotel-${activeBranch?.id || 'session'}`
      };

      const res = await dataApi.fetch('/ai/hospitality/chat', {
        method: 'POST',
        body: JSON.stringify(payload)
      });

      const aiMsg: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: res.reply || 'Data operasional berhasil diproses.',
        timestamp: new Date(),
        widgetType: res.widget_type,
        widgetData: res.widget_data,
        context: res.context
      };

      setMessages(prev => [...prev, aiMsg]);

      // If sound is enabled (not muted), play TTS
      if (!isMuted && res.reply) {
        playTTS(res.reply, aiMsg.id);
      }
    } catch (err: any) {
      const errMsg: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: `Maaf, terjadi kendala saat menghubungi server AI: ${err.message || 'Koneksi terputus'}. Silakan coba kembali.`,
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, errMsg]);
      if (!isMuted) {
        playTTS(errMsg.content, errMsg.id);
      }
    } finally {
      setIsTyping(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      unlockAudio();
      handleSend();
    }
  };

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleClear = () => {
    stopAudio();
    setMessages([]);
  };

  if (!isOpen) return null;

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      right: 0,
      width: isExpanded ? 'min(980px, 95vw)' : '462px',
      maxWidth: '100vw',
      height: '100vh',
      background: '#0b1120',
      display: 'flex',
      flexDirection: 'column',
      borderLeft: '1px solid #1e293b',
      zIndex: 9999,
      animation: 'slideInRight 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
      boxShadow: '-10px 0 40px rgba(0,0,0,0.45)',
      transition: 'width 0.3s cubic-bezier(0.16, 1, 0.3, 1), box-shadow 0.3s ease',
    }}>
      {/* Header */}
      <div style={{
        padding: '12px 16px',
        display: 'flex',
        flexDirection: 'column',
        gap: '6px',
        borderBottom: '1px solid #1e293b',
        background: 'linear-gradient(135deg, rgba(30, 41, 59, 0.9), rgba(15, 23, 42, 0.95))',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <GardaAISphere
              size={32}
              enableCursorFollow={false}
              enableFloating={false}
              enableHoverSmile={false}
              showOnlineDot={true}
            />
            <div>
              <div style={{ fontSize: '13px', fontWeight: 700, color: '#f8fafc', display: 'flex', alignItems: 'center', gap: '6px' }}>
                Garda AI Copilot
                <span style={{
                  fontSize: '9px',
                  fontWeight: 700,
                  padding: '1px 6px',
                  borderRadius: '4px',
                  background: 'rgba(59, 130, 246, 0.2)',
                  color: '#60a5fa',
                  border: '1px solid rgba(59, 130, 246, 0.3)'
                }}>
                  HOSPITALITY
                </span>
              </div>
              <div style={{ fontSize: '10px', color: '#94a3b8' }}>Front Desk & Room Maintenance</div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            {/* Audio Mute / Unmute Toggle Button (Icon Only) */}
            <button
              type="button"
              onClick={toggleMute}
              title={isMuted ? "Suara Garda: Muted (Klik untuk Mengaktifkan Suara Pria Garda)" : "Suara Garda: Aktif (Klik untuk Membisukan)"}
              style={{
                background: isMuted ? 'rgba(148, 163, 184, 0.1)' : 'rgba(34, 197, 94, 0.15)',
                border: `1px solid ${isMuted ? 'rgba(148, 163, 184, 0.25)' : 'rgba(34, 197, 94, 0.4)'}`,
                color: isMuted ? '#94a3b8' : '#4ade80',
                cursor: 'pointer',
                padding: '6px',
                borderRadius: '6px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                transition: 'all 0.15s',
              }}
              onMouseEnter={e => { e.currentTarget.style.background = isMuted ? 'rgba(148, 163, 184, 0.2)' : 'rgba(34, 197, 94, 0.25)'; }}
              onMouseLeave={e => { e.currentTarget.style.background = isMuted ? 'rgba(148, 163, 184, 0.1)' : 'rgba(34, 197, 94, 0.15)'; }}
            >
              {isMuted ? <VolumeX size={14} /> : <Volume2 size={14} />}
            </button>

            {/* Panel Size Toggle: Expand / Restore */}
            <button
              type="button"
              onClick={() => setIsExpanded(prev => !prev)}
              title={isExpanded ? "Perkecil Panel Chat (462px)" : "Perbesar Panel Chat (Layar Lebar)"}
              style={{
                background: isExpanded ? 'rgba(56, 189, 248, 0.2)' : 'rgba(255, 255, 255, 0.05)',
                border: `1px solid ${isExpanded ? 'rgba(56, 189, 248, 0.4)' : 'rgba(255, 255, 255, 0.1)'}`,
                color: isExpanded ? '#38bdf8' : '#94a3b8',
                cursor: 'pointer',
                padding: '6px',
                borderRadius: '6px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                transition: 'all 0.15s',
              }}
              onMouseEnter={e => { e.currentTarget.style.color = '#f1f5f9'; e.currentTarget.style.background = isExpanded ? 'rgba(56, 189, 248, 0.3)' : '#1e293b'; }}
              onMouseLeave={e => { e.currentTarget.style.color = isExpanded ? '#38bdf8' : '#94a3b8'; e.currentTarget.style.background = isExpanded ? 'rgba(56, 189, 248, 0.2)' : 'rgba(255, 255, 255, 0.05)'; }}
            >
              {isExpanded ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
            </button>

            {messages.length > 0 && (
              <button
                onClick={handleClear}
                title="Bersihkan Percakapan"
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: '#64748b',
                  cursor: 'pointer',
                  padding: '6px',
                  borderRadius: '6px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  transition: 'all 0.15s',
                }}
                onMouseEnter={e => { e.currentTarget.style.color = '#f1f5f9'; e.currentTarget.style.background = '#1e293b'; }}
                onMouseLeave={e => { e.currentTarget.style.color = '#64748b'; e.currentTarget.style.background = 'transparent'; }}
              >
                <RotateCcw size={14} />
              </button>
            )}
            <button
              onClick={onClose}
              title="Tutup AI"
              style={{
                background: 'transparent',
                border: 'none',
                color: '#64748b',
                cursor: 'pointer',
                padding: '6px',
                borderRadius: '6px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                transition: 'all 0.15s',
              }}
              onMouseEnter={e => { e.currentTarget.style.color = '#f1f5f9'; e.currentTarget.style.background = '#1e293b'; }}
              onMouseLeave={e => { e.currentTarget.style.color = '#64748b'; e.currentTarget.style.background = 'transparent'; }}
            >
              <X size={15} />
            </button>
          </div>
        </div>

        {/* Location & Zero-Bias Context Badge */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '6px',
          padding: '4px 8px',
          background: 'rgba(15, 23, 42, 0.6)',
          border: '1px solid #334155',
          borderRadius: '6px',
          fontSize: '11px',
          color: '#cbd5e1',
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis'
        }}>
          <MapPin size={11} style={{ color: '#38bdf8', flexShrink: 0 }} />
          <span style={{ fontWeight: 600, color: '#f1f5f9' }}>{propertyName}</span>
          <span style={{ color: '#475569' }}>•</span>
          <span style={{ color: '#94a3b8' }}>{wilayah?.name || 'Wilayah Bali'}</span>
          <span style={{ color: '#475569' }}>•</span>
          <span style={{ color: '#94a3b8' }}>{cabang?.name || 'Cabang Badung'}</span>
        </div>
      </div>

      {/* Messages Scroll Area */}
      <div style={{
        flex: 1,
        overflowY: 'auto',
        padding: '14px',
        display: 'flex',
        flexDirection: 'column',
        gap: '12px',
      }}>
        {messages.length === 0 && (
          <div style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '18px',
            padding: '10px 0',
          }}>
            <GardaAISphere
              size={52}
              enableCursorFollow={false}
              enableFloating={false}
              enableHoverSmile={false}
              style={{ margin: '0 auto' }}
            />
            <div style={{ textAlign: 'center', maxWidth: '340px' }}>
              <div style={{ fontSize: '14px', fontWeight: 700, color: '#f1f5f9', marginBottom: '4px' }}>
                Selamat Datang di Garda AI Hotel
              </div>
              <div style={{ fontSize: '11.5px', color: '#94a3b8', lineHeight: '1.5' }}>
                Asisten kecerdasan buatan operasional kamar, pemeliharaan teknis, dan pelaporan real-time di <strong>{propertyName}</strong>.
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', width: '100%' }}>
              <div style={{ fontSize: '10.5px', fontWeight: 600, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.5px', paddingLeft: '4px' }}>
                Tindakan Cepat Operasional:
              </div>
              {QUICK_PROMPTS.map((prompt, i) => (
                <button
                  key={i}
                  onClick={() => handleSend(prompt)}
                  style={{
                    background: '#131d31',
                    border: '1px solid #1e293b',
                    borderRadius: '8px',
                    padding: '9px 12px',
                    color: '#cbd5e1',
                    fontSize: '11.5px',
                    textAlign: 'left',
                    cursor: 'pointer',
                    transition: 'all 0.15s',
                    lineHeight: '1.4',
                  }}
                  onMouseEnter={e => { e.currentTarget.style.borderColor = '#38bdf8'; e.currentTarget.style.color = '#f8fafc'; e.currentTarget.style.background = '#1e293b'; }}
                  onMouseLeave={e => { e.currentTarget.style.borderColor = '#1e293b'; e.currentTarget.style.color = '#cbd5e1'; e.currentTarget.style.background = '#131d31'; }}
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((msg) => (
          <div
            key={msg.id}
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: msg.role === 'user' ? 'flex-end' : 'flex-start',
              width: '100%',
            }}
          >
            <div style={{
              maxWidth: '88%',
              display: 'flex',
              flexDirection: 'column',
              gap: '6px',
            }}>
              {/* Text Bubble */}
              <div style={{
                background: msg.role === 'user' ? '#1e3a5f' : '#111c30',
                border: `1px solid ${msg.role === 'user' ? '#2563eb44' : '#1e293b'}`,
                borderRadius: msg.role === 'user' ? '12px 12px 2px 12px' : '12px 12px 12px 2px',
                padding: '10px 12px',
                fontSize: '12.5px',
                color: '#e2e8f0',
                lineHeight: '1.6',
              }}>
                <FormattedChatMessage
                  content={msg.content}
                  role={msg.role}
                  onOpenTableModal={(tbl) => setTableModalData(tbl)}
                />
              </div>

              {/* SPECIALIZED HOSPITALITY WIDGETS */}
              {msg.widgetType === 'ROOM_INVENTORY_SUMMARY' && msg.widgetData && (
                <div style={{
                  background: 'linear-gradient(180deg, #0f172a, #131d31)',
                  border: '1px solid #334155',
                  borderRadius: '10px',
                  padding: '10px 12px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: '11px', fontWeight: 700, color: '#38bdf8' }}>📊 Matriks Kamar Fisik</span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span style={{ fontSize: '11px', fontWeight: 700, color: '#10b981' }}>
                        Okupansi {msg.widgetData.occupancy_rate_pct}%
                      </span>
                      <button
                        type="button"
                        onClick={() => setWidgetModalData({
                          type: 'ROOM_INVENTORY_SUMMARY',
                          data: msg.widgetData,
                          title: 'Dashboard Matriks Kamar & Okupansi Properti'
                        })}
                        title="Perbesar Tampilan Dashboard Matriks"
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          width: '22px',
                          height: '22px',
                          borderRadius: '4px',
                          background: 'rgba(56, 189, 248, 0.15)',
                          color: '#38bdf8',
                          border: '1px solid rgba(56, 189, 248, 0.3)',
                          cursor: 'pointer',
                          transition: 'all 0.15s ease',
                          padding: 0,
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.background = 'rgba(56, 189, 248, 0.25)';
                          e.currentTarget.style.color = '#ffffff';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.background = 'rgba(56, 189, 248, 0.15)';
                          e.currentTarget.style.color = '#38bdf8';
                        }}
                      >
                        <Maximize2 size={12} />
                      </button>
                    </div>
                  </div>

                  {/* Occupancy Progress Bar */}
                  <div style={{ width: '100%', height: '6px', background: '#1e293b', borderRadius: '3px', overflow: 'hidden' }}>
                    <div style={{ width: `${Math.min(100, msg.widgetData.occupancy_rate_pct || 0)}%`, height: '100%', background: '#3b82f6', transition: 'width 0.5s ease' }} />
                  </div>

                  {/* Status Chips */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '4px', marginTop: '2px' }}>
                    <div style={{ background: 'rgba(16,185,129,0.12)', border: '1px solid rgba(16,185,129,0.3)', borderRadius: '6px', padding: '4px 6px', textAlign: 'center' }}>
                      <div style={{ fontSize: '10px', color: '#10b981', fontWeight: 700 }}>VC (Clean)</div>
                      <div style={{ fontSize: '13px', fontWeight: 800, color: '#f1f5f9' }}>{msg.widgetData.counts?.vacant_clean || 0}</div>
                    </div>
                    <div style={{ background: 'rgba(5,150,105,0.12)', border: '1px solid rgba(5,150,105,0.3)', borderRadius: '6px', padding: '4px 6px', textAlign: 'center' }}>
                      <div style={{ fontSize: '10px', color: '#34d399', fontWeight: 700 }}>VI (Inspected)</div>
                      <div style={{ fontSize: '13px', fontWeight: 800, color: '#f1f5f9' }}>{msg.widgetData.counts?.vacant_inspected || 0}</div>
                    </div>
                    <div style={{ background: 'rgba(245,158,11,0.12)', border: '1px solid rgba(245,158,11,0.3)', borderRadius: '6px', padding: '4px 6px', textAlign: 'center' }}>
                      <div style={{ fontSize: '10px', color: '#f59e0b', fontWeight: 700 }}>VD (Dirty)</div>
                      <div style={{ fontSize: '13px', fontWeight: 800, color: '#f1f5f9' }}>{msg.widgetData.counts?.vacant_dirty || 0}</div>
                    </div>
                    <div style={{ background: 'rgba(37,99,235,0.12)', border: '1px solid rgba(37,99,235,0.3)', borderRadius: '6px', padding: '4px 6px', textAlign: 'center' }}>
                      <div style={{ fontSize: '10px', color: '#60a5fa', fontWeight: 700 }}>OC (Occupied)</div>
                      <div style={{ fontSize: '13px', fontWeight: 800, color: '#f1f5f9' }}>{msg.widgetData.counts?.occupied_clean || 0}</div>
                    </div>
                    <div style={{ background: 'rgba(153,27,27,0.18)', border: '1px solid rgba(153,27,27,0.4)', borderRadius: '6px', padding: '4px 6px', textAlign: 'center' }}>
                      <div style={{ fontSize: '10px', color: '#f87171', fontWeight: 700 }}>OOO (Rusak)</div>
                      <div style={{ fontSize: '13px', fontWeight: 800, color: '#f1f5f9' }}>{msg.widgetData.counts?.out_of_order || 0}</div>
                    </div>
                    <div style={{ background: 'rgba(100,116,139,0.18)', border: '1px solid rgba(100,116,139,0.4)', borderRadius: '6px', padding: '4px 6px', textAlign: 'center' }}>
                      <div style={{ fontSize: '10px', color: '#94a3b8', fontWeight: 700 }}>OOS (Ringan)</div>
                      <div style={{ fontSize: '13px', fontWeight: 800, color: '#f1f5f9' }}>{msg.widgetData.counts?.out_of_service || 0}</div>
                    </div>
                  </div>
                </div>
              )}

              {msg.widgetType === 'MAINTENANCE_TICKET_CREATED' && msg.widgetData && (
                <div style={{
                  background: 'linear-gradient(135deg, rgba(220, 38, 38, 0.1), rgba(15, 23, 42, 0.95))',
                  border: '1px solid #ef4444',
                  borderRadius: '10px',
                  padding: '10px 12px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '6px',
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <Wrench size={13} color="#ef4444" />
                      <span style={{ fontSize: '11px', fontWeight: 700, color: '#fca5a5' }}>
                        Tiket Maintenance: {msg.widgetData.ticket_no}
                      </span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <span style={{
                        fontSize: '9px',
                        fontWeight: 800,
                        padding: '2px 6px',
                        borderRadius: '4px',
                        background: msg.widgetData.severity === 'CRITICAL' ? '#ef4444' : '#f59e0b',
                        color: '#ffffff'
                      }}>
                        {msg.widgetData.severity}
                      </span>
                      <button
                        type="button"
                        onClick={() => setWidgetModalData({
                          type: 'MAINTENANCE_TICKET_CREATED',
                          data: msg.widgetData,
                          title: `Tiket Pemeliharaan: ${msg.widgetData.ticket_no}`
                        })}
                        title="Perbesar Detail Tiket"
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          width: '20px',
                          height: '20px',
                          borderRadius: '4px',
                          background: 'rgba(239, 68, 68, 0.15)',
                          color: '#fca5a5',
                          border: '1px solid rgba(239, 68, 68, 0.3)',
                          cursor: 'pointer',
                          transition: 'all 0.15s ease',
                          padding: 0,
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.background = 'rgba(239, 68, 68, 0.25)';
                          e.currentTarget.style.color = '#ffffff';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.background = 'rgba(239, 68, 68, 0.15)';
                          e.currentTarget.style.color = '#fca5a5';
                        }}
                      >
                        <Maximize2 size={11} />
                      </button>
                    </div>
                  </div>

                  <div style={{ fontSize: '11.5px', color: '#e2e8f0', fontWeight: 600 }}>
                    Kamar {msg.widgetData.room_number}: {msg.widgetData.title}
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', color: '#94a3b8', borderTop: '1px solid #334155', paddingTop: '6px' }}>
                    <span>Target SLA Penanganan: <strong>{msg.widgetData.sla_minutes} Menit</strong></span>
                    <span>Status Kamar: <strong style={{ color: '#f87171' }}>{msg.widgetData.room_status_changed?.toUpperCase()}</strong></span>
                  </div>
                </div>
              )}

              {msg.widgetType === 'ROOM_STATUS_UPDATED' && msg.widgetData && (
                <div style={{
                  background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.12), rgba(15, 23, 42, 0.95))',
                  border: '1px solid #10b981',
                  borderRadius: '10px',
                  padding: '10px 12px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                }}>
                  <CheckCircle2 size={18} color="#10b981" style={{ flexShrink: 0 }} />
                  <div>
                    <div style={{ fontSize: '11.5px', fontWeight: 700, color: '#f1f5f9' }}>
                      Status Kamar {msg.widgetData.room_number} Berhasil Diperbarui
                    </div>
                    <div style={{ fontSize: '10.5px', color: '#94a3b8' }}>
                      {msg.widgetData.old_status} ➔ <strong style={{ color: '#34d399' }}>{msg.widgetData.new_status}</strong>
                    </div>
                  </div>
                </div>
              )}

              {msg.widgetType === 'ROOM_DATE_STATUS' && msg.widgetData && (
                <div style={{
                  background: 'linear-gradient(135deg, rgba(30, 41, 59, 0.7), rgba(15, 23, 42, 0.95))',
                  border: `1px solid ${msg.widgetData.status_color || '#38bdf8'}`,
                  borderRadius: '10px',
                  padding: '12px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                }}>
                  {/* Header: Room & Date */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <BedDouble size={14} color="#38bdf8" />
                        <span style={{ fontSize: '13px', fontWeight: 800, color: '#f8fafc' }}>
                          Kamar {msg.widgetData.room_number}
                        </span>
                        <span style={{ fontSize: '11px', color: '#94a3b8' }}>
                          • {msg.widgetData.room_type_name}
                        </span>
                      </div>
                      <div style={{ fontSize: '11px', color: '#cbd5e1', marginTop: '2px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <span>📅 {msg.widgetData.target_date_formatted || msg.widgetData.target_date}</span>
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <span style={{
                        fontSize: '10px',
                        fontWeight: 800,
                        padding: '3px 8px',
                        borderRadius: '6px',
                        background: msg.widgetData.status_color ? `${msg.widgetData.status_color}25` : 'rgba(16, 185, 129, 0.15)',
                        border: `1px solid ${msg.widgetData.status_color || '#10b981'}`,
                        color: msg.widgetData.status_color || '#10b981',
                        textTransform: 'uppercase',
                        letterSpacing: '0.5px'
                      }}>
                        {msg.widgetData.status_label || (msg.widgetData.is_available ? 'TERSEDIA' : 'TIDAK TERSEDIA')}
                      </span>
                      <button
                        type="button"
                        onClick={() => setWidgetModalData({
                          type: 'ROOM_DATE_STATUS',
                          data: msg.widgetData,
                          title: `Detail Status Kamar ${msg.widgetData.room_number} (${msg.widgetData.target_date_formatted || msg.widgetData.target_date})`
                        })}
                        title="Perbesar Detail Kamar"
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          width: '22px',
                          height: '22px',
                          borderRadius: '4px',
                          background: 'rgba(56, 189, 248, 0.15)',
                          color: '#38bdf8',
                          border: '1px solid rgba(56, 189, 248, 0.3)',
                          cursor: 'pointer',
                          transition: 'all 0.15s ease',
                          padding: 0,
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.background = 'rgba(56, 189, 248, 0.25)';
                          e.currentTarget.style.color = '#ffffff';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.background = 'rgba(56, 189, 248, 0.15)';
                          e.currentTarget.style.color = '#38bdf8';
                        }}
                      >
                        <Maximize2 size={12} />
                      </button>
                    </div>
                  </div>

                  {/* Room Specs */}
                  {msg.widgetData.found && (
                    <div style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(3, 1fr)',
                      gap: '6px',
                      background: 'rgba(15, 23, 42, 0.6)',
                      borderRadius: '6px',
                      padding: '6px 8px',
                      fontSize: '10.5px'
                    }}>
                      <div>
                        <div style={{ color: '#64748b' }}>Tarif / Malam</div>
                        <div style={{ fontWeight: 700, color: '#f1f5f9' }}>
                          Rp {(msg.widgetData.base_rate || 0).toLocaleString('id-ID')}
                        </div>
                      </div>
                      <div>
                        <div style={{ color: '#64748b' }}>Tipe Kasur</div>
                        <div style={{ fontWeight: 700, color: '#f1f5f9' }}>
                          {msg.widgetData.bed_type || 'King Bed'}
                        </div>
                      </div>
                      <div>
                        <div style={{ color: '#64748b' }}>Lantai</div>
                        <div style={{ fontWeight: 700, color: '#f1f5f9' }}>
                          Lantai {msg.widgetData.floor_number || 1}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Reservation details if occupied/reserved */}
                  {msg.widgetData.reservation && (
                    <div style={{
                      background: 'rgba(37, 99, 235, 0.1)',
                      border: '1px solid rgba(59, 130, 246, 0.3)',
                      borderRadius: '6px',
                      padding: '8px 10px',
                      fontSize: '11px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '4px'
                    }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, color: '#93c5fd' }}>
                        <span>👤 {msg.widgetData.reservation.guest_name}</span>
                        <span>#{msg.widgetData.reservation.reservation_no}</span>
                      </div>
                      <div style={{ color: '#cbd5e1', fontSize: '10.5px' }}>
                        Periode: <strong>{msg.widgetData.reservation.check_in_date}</strong> s/d <strong>{msg.widgetData.reservation.check_out_date}</strong> ({msg.widgetData.reservation.total_nights} Malam)
                      </div>
                      <div style={{ color: '#94a3b8', fontSize: '10px' }}>
                        Sumber: {msg.widgetData.reservation.booking_source} • Telp: {msg.widgetData.reservation.guest_phone}
                      </div>
                      {/* Button: Buka Slider Detail Reservasi */}
                      <button
                        type="button"
                        onClick={() => {
                          setReservationSliderData(msg.widgetData);
                          setReservationSliderOpen(true);
                        }}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '5px',
                          width: '100%',
                          marginTop: '4px',
                          padding: '6px 10px',
                          borderRadius: '6px',
                          background: 'rgba(59, 130, 246, 0.15)',
                          border: '1px solid rgba(59, 130, 246, 0.3)',
                          color: '#93c5fd',
                          fontSize: '10.5px',
                          fontWeight: 700,
                          cursor: 'pointer',
                          transition: 'all 0.15s ease',
                          fontFamily: 'inherit',
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.background = 'rgba(59, 130, 246, 0.25)';
                          e.currentTarget.style.color = '#ffffff';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.background = 'rgba(59, 130, 246, 0.15)';
                          e.currentTarget.style.color = '#93c5fd';
                        }}
                      >
                        <Users size={11} />
                        Lihat Detail Reservasi
                        <ChevronRight size={11} />
                      </button>
                    </div>
                  )}

                  {/* Action Link — Walk-in if available, or Stay View */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '2px' }}>
                    {msg.widgetData.is_available && (
                      <button
                        type="button"
                        onClick={() => {
                          setWalkInRoomNumber(msg.widgetData.room_number);
                          setWalkInCheckInDate(msg.widgetData.target_date || '');
                          setWalkInWizardOpen(true);
                        }}
                        title={`Walk-in Check-in Kamar ${msg.widgetData.room_number}`}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                          padding: '5px 10px',
                          borderRadius: '6px',
                          background: 'rgba(16, 185, 129, 0.15)',
                          border: '1px solid rgba(16, 185, 129, 0.3)',
                          color: '#34d399',
                          fontSize: '10.5px',
                          fontWeight: 700,
                          cursor: 'pointer',
                          transition: 'all 0.15s ease',
                          fontFamily: 'inherit',
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.background = 'rgba(16, 185, 129, 0.25)';
                          e.currentTarget.style.color = '#ffffff';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.background = 'rgba(16, 185, 129, 0.15)';
                          e.currentTarget.style.color = '#34d399';
                        }}
                      >
                        <DoorOpen size={12} />
                        Walk-in Check-in
                      </button>
                    )}
                    <a
                      href="/hotel/stay-view"
                      style={{
                        fontSize: '10.5px',
                        fontWeight: 600,
                        color: '#38bdf8',
                        textDecoration: 'none',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px',
                        marginLeft: 'auto',
                      }}
                      onMouseEnter={(e) => { e.currentTarget.style.textDecoration = 'underline'; }}
                      onMouseLeave={(e) => { e.currentTarget.style.textDecoration = 'none'; }}
                    >
                      Buka Timeline Stay View ➔
                    </a>
                  </div>
                </div>
              )}

              {msg.widgetType === 'ROOM_DATE_SUMMARY' && msg.widgetData && (
                <div style={{
                  background: 'linear-gradient(135deg, rgba(30, 41, 59, 0.7), rgba(15, 23, 42, 0.95))',
                  border: '1px solid #3b82f6',
                  borderRadius: '10px',
                  padding: '12px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: '12px', fontWeight: 700, color: '#38bdf8' }}>
                      📅 Prakiraan Okupansi — {msg.widgetData.target_date_formatted || msg.widgetData.target_date}
                    </span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span style={{ fontSize: '11px', fontWeight: 700, color: '#10b981' }}>
                        {msg.widgetData.occupancy_pct}%
                      </span>
                      <button
                        type="button"
                        onClick={() => setWidgetModalData({
                          type: 'ROOM_DATE_SUMMARY',
                          data: msg.widgetData,
                          title: `Prakiraan Okupansi Tanggal ${msg.widgetData.target_date_formatted || msg.widgetData.target_date}`
                        })}
                        title="Perbesar Dashboard Tanggal"
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          width: '22px',
                          height: '22px',
                          borderRadius: '4px',
                          background: 'rgba(56, 189, 248, 0.15)',
                          color: '#38bdf8',
                          border: '1px solid rgba(56, 189, 248, 0.3)',
                          cursor: 'pointer',
                          transition: 'all 0.15s ease',
                          padding: 0,
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.background = 'rgba(56, 189, 248, 0.25)';
                          e.currentTarget.style.color = '#ffffff';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.background = 'rgba(56, 189, 248, 0.15)';
                          e.currentTarget.style.color = '#38bdf8';
                        }}
                      >
                        <Maximize2 size={12} />
                      </button>
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '6px' }}>
                    <div style={{ background: 'rgba(16,185,129,0.12)', border: '1px solid rgba(16,185,129,0.3)', borderRadius: '6px', padding: '4px 6px', textAlign: 'center' }}>
                      <div style={{ fontSize: '10px', color: '#10b981', fontWeight: 700 }}>Tersedia</div>
                      <div style={{ fontSize: '13px', fontWeight: 800, color: '#f1f5f9' }}>{msg.widgetData.available_rooms_count}</div>
                    </div>
                    <div style={{ background: 'rgba(37,99,235,0.12)', border: '1px solid rgba(37,99,235,0.3)', borderRadius: '6px', padding: '4px 6px', textAlign: 'center' }}>
                      <div style={{ fontSize: '10px', color: '#60a5fa', fontWeight: 700 }}>Terisi</div>
                      <div style={{ fontSize: '13px', fontWeight: 800, color: '#f1f5f9' }}>{msg.widgetData.occupied_count}</div>
                    </div>
                    <div style={{ background: 'rgba(245,158,11,0.12)', border: '1px solid rgba(245,158,11,0.3)', borderRadius: '6px', padding: '4px 6px', textAlign: 'center' }}>
                      <div style={{ fontSize: '10px', color: '#f59e0b', fontWeight: 700 }}>Due In</div>
                      <div style={{ fontSize: '13px', fontWeight: 800, color: '#f1f5f9' }}>{msg.widgetData.due_ins_count}</div>
                    </div>
                  </div>

                  {/* Available Room Types Breakdown */}
                  {Array.isArray(msg.widgetData.available_by_type) && msg.widgetData.available_by_type.length > 0 && (
                    <div style={{
                      borderTop: '1px solid rgba(255, 255, 255, 0.08)',
                      paddingTop: '8px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '5px'
                    }}>
                      <div style={{ fontSize: '10px', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                        🛏️ Tipe Kamar Tersedia
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                        {msg.widgetData.available_by_type.map((t: any, idx: number) => (
                          <div
                            key={idx}
                            style={{
                              background: 'rgba(255, 255, 255, 0.03)',
                              border: '1px solid rgba(255, 255, 255, 0.06)',
                              borderRadius: '8px',
                              padding: '8px 10px',
                              display: 'flex',
                              flexDirection: 'column',
                              gap: '6px',
                            }}
                          >
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                              <span style={{ fontSize: '11px', fontWeight: 600, color: '#f8fafc' }}>
                                {t.room_type_name}
                                <span style={{ fontSize: '10px', color: '#38bdf8', marginLeft: '5px' }}>
                                  ({t.count} unit)
                                </span>
                              </span>
                              <div style={{ textAlign: 'right' }}>
                                <span style={{ fontSize: '11px', fontWeight: 700, color: '#10b981' }}>
                                  Rp {Number(t.base_rate).toLocaleString('id-ID')}
                                </span>
                                <span style={{ fontSize: '9px', color: '#64748b', display: 'block' }}>/malam</span>
                              </div>
                            </div>
                            {/* Clickable Room Number Chips */}
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                              {t.room_numbers.map((rn: string) => (
                                <button
                                  key={rn}
                                  type="button"
                                  onClick={() => {
                                    setWalkInRoomNumber(rn);
                                    setWalkInCheckInDate(msg.widgetData.target_date || '');
                                    setWalkInWizardOpen(true);
                                  }}
                                  title={`Walk-in Check-in Kamar ${rn} (${t.room_type_name})`}
                                  style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '3px',
                                    padding: '3px 8px',
                                    borderRadius: '5px',
                                    background: 'rgba(16, 185, 129, 0.12)',
                                    border: '1px solid rgba(16, 185, 129, 0.3)',
                                    color: '#34d399',
                                    fontSize: '10.5px',
                                    fontWeight: 700,
                                    cursor: 'pointer',
                                    transition: 'all 0.15s ease',
                                    fontFamily: 'inherit',
                                  }}
                                  onMouseEnter={(e) => {
                                    e.currentTarget.style.background = 'rgba(16, 185, 129, 0.25)';
                                    e.currentTarget.style.borderColor = 'rgba(16, 185, 129, 0.5)';
                                    e.currentTarget.style.color = '#ffffff';
                                    e.currentTarget.style.transform = 'translateY(-1px)';
                                  }}
                                  onMouseLeave={(e) => {
                                    e.currentTarget.style.background = 'rgba(16, 185, 129, 0.12)';
                                    e.currentTarget.style.borderColor = 'rgba(16, 185, 129, 0.3)';
                                    e.currentTarget.style.color = '#34d399';
                                    e.currentTarget.style.transform = 'translateY(0)';
                                  }}
                                >
                                  <DoorOpen size={10} />
                                  {rn}
                                </button>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Stay View Navigation Link */}
                  <div style={{ borderTop: '1px solid rgba(255, 255, 255, 0.06)', paddingTop: '6px', textAlign: 'right' }}>
                    <a
                      href={`/hotel/stay-view?date=${msg.widgetData.target_date}`}
                      style={{
                        fontSize: '11px',
                        color: '#38bdf8',
                        textDecoration: 'none',
                        fontWeight: 600,
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                      }}
                      onMouseEnter={(e) => { e.currentTarget.style.textDecoration = 'underline'; }}
                      onMouseLeave={(e) => { e.currentTarget.style.textDecoration = 'none'; }}
                    >
                      Buka Timeline Stay View ➔
                    </a>
                  </div>
                </div>
              )}

              {/* Timestamp & Actions */}
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                paddingLeft: msg.role === 'user' ? '0' : '4px',
                paddingRight: msg.role === 'user' ? '4px' : '0',
                justifyContent: msg.role === 'user' ? 'flex-end' : 'flex-start',
              }}>
                <span style={{ fontSize: '10px', color: '#475569' }}>
                  {msg.timestamp.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}
                </span>
                {msg.role === 'assistant' && (
                  <>
                    <button
                      onClick={() => {
                        unlockAudio();
                        if (playingMsgId === msg.id) {
                          stopAudio();
                        } else {
                          playTTS(msg.content, msg.id);
                        }
                      }}
                      style={{
                        background: 'transparent',
                        border: 'none',
                        color: playingMsgId === msg.id ? '#38bdf8' : '#64748b',
                        cursor: 'pointer',
                        padding: '2px',
                        display: 'flex',
                        alignItems: 'center',
                        transition: 'color 0.15s',
                      }}
                      title={playingMsgId === msg.id ? "Hentikan Suara" : "Dengarkan Jawaban AI"}
                    >
                      {playingMsgId === msg.id ? <Volume2 size={12} /> : <Volume1 size={12} />}
                    </button>
                    <button
                      onClick={() => handleCopy(msg.id, msg.content)}
                      style={{
                        background: 'transparent',
                        border: 'none',
                        color: copiedId === msg.id ? '#22c55e' : '#475569',
                        cursor: 'pointer',
                        padding: '2px',
                        display: 'flex',
                        alignItems: 'center',
                      }}
                      title="Salin Pesan"
                    >
                      {copiedId === msg.id ? <Check size={11} /> : <Copy size={11} />}
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        ))}

        {isTyping && (
          <div style={{ display: 'flex', justifyContent: 'flex-start', width: '100%' }}>
            <div style={{
              background: '#111c30',
              border: '1px solid #1e293b',
              borderRadius: '12px 12px 12px 2px',
              padding: '12px 16px',
              display: 'flex',
              gap: '4px',
              alignItems: 'center',
            }}>
              {[0, 1, 2].map(i => (
                <div
                  key={i}
                  style={{
                    width: '6px',
                    height: '6px',
                    borderRadius: '50%',
                    background: '#38bdf8',
                    animation: `typingDot 1.4s infinite`,
                    animationDelay: `${i * 0.2}s`,
                  }}
                />
              ))}
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input Box */}
      <div style={{
        padding: '12px 14px',
        borderTop: '1px solid #1e293b',
        background: '#0b1120',
      }}>
        <div style={{
          display: 'flex',
          gap: '8px',
          alignItems: 'flex-end',
          background: '#131d31',
          border: '1px solid #334155',
          borderRadius: '10px',
          padding: '8px 8px 8px 12px',
          transition: 'border-color 0.15s',
        }}>
          <textarea
            ref={inputRef}
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={`Tanya Garda AI seputar ${propertyName}...`}
            rows={1}
            style={{
              flex: 1,
              background: 'transparent',
              border: 'none',
              outline: 'none',
              color: '#f8fafc',
              fontSize: '12px',
              resize: 'none',
              lineHeight: '1.5',
              maxHeight: '75px',
              fontFamily: 'inherit',
            }}
          />
          <button
            onClick={() => handleSend()}
            disabled={!input.trim() || isTyping}
            style={{
              width: '30px',
              height: '30px',
              borderRadius: '6px',
              border: 'none',
              background: input.trim() && !isTyping ? 'linear-gradient(135deg, #0284c7, #2563eb)' : '#1e293b',
              color: input.trim() && !isTyping ? '#ffffff' : '#64748b',
              cursor: input.trim() && !isTyping ? 'pointer' : 'not-allowed',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
              transition: 'all 0.15s',
            }}
          >
            <Send size={13} />
          </button>
        </div>
        <div style={{ fontSize: '9.5px', color: '#475569', textAlign: 'center', marginTop: '6px' }}>
          Garda AI terisolasi per properti {propertyName} • Bebas Bias
        </div>
      </div>

      {/* Table Fullscreen / Large Modal */}
      {tableModalData && (
        <TableModalView
          data={tableModalData}
          onClose={() => setTableModalData(null)}
        />
      )}

      {/* Dashboard / Specialized Hospitality Widget Modal */}
      {widgetModalData && (
        <DashboardWidgetModalView
          widget={widgetModalData}
          onClose={() => setWidgetModalData(null)}
        />
      )}

      {/* Walk-in Check-in Wizard — Triggered from AI Room Listing Chips */}
      <WalkInCheckInWizard
        key={walkInWizardOpen ? `ai-walkin-${walkInRoomNumber}` : 'ai-walkin-closed'}
        isOpen={walkInWizardOpen}
        onClose={() => {
          setWalkInWizardOpen(false);
          setWalkInRoomNumber('');
          setWalkInCheckInDate('');
        }}
        onSuccess={(result) => {
          setWalkInWizardOpen(false);
          setWalkInRoomNumber('');
          setWalkInCheckInDate('');
          // Tambahkan pesan sukses di chat
          const successMsg: Message = {
            id: Date.now().toString(),
            role: 'assistant',
            content: `✅ **Walk-in Check-in Berhasil!** Kamar ${walkInRoomNumber} telah berhasil di-check-in melalui wizard.`,
            timestamp: new Date(),
            widgetType: 'ROOM_STATUS_UPDATED',
            widgetData: {
              room_number: walkInRoomNumber,
              old_status: 'Vacant',
              new_status: 'Occupied (In-House)',
              message: `Walk-in check-in kamar ${walkInRoomNumber} berhasil diproses.`
            }
          };
          setMessages(prev => [...prev, successMsg]);
        }}
        initialRoomNumber={walkInRoomNumber}
        initialCheckInDate={walkInCheckInDate || undefined}
      />

      {/* Reservation Slider Panel — Side Drawer Detail Reservasi */}
      <ReservationSliderPanel
        isOpen={reservationSliderOpen}
        onClose={() => {
          setReservationSliderOpen(false);
          setReservationSliderData(null);
        }}
        data={reservationSliderData}
      />

      <style jsx global>{`
        @keyframes slideInRight {
          from { transform: translateX(100%); opacity: 0; }
          to { transform: translateX(0); opacity: 1; }
        }
        @keyframes typingDot {
          0%, 60%, 100% { transform: translateY(0); opacity: 0.3; }
          30% { transform: translateY(-4px); opacity: 1; }
        }
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes scaleUp {
          from { transform: scale(0.96); opacity: 0; }
          to { transform: scale(1); opacity: 1; }
        }
      `}</style>
    </div>
  );
}
