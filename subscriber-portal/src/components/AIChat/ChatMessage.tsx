import React, { useState, useMemo, useEffect } from 'react';
import { Maximize2, Search, Check, Copy, X } from 'lucide-react';
import { chartsFromTable, NumericChart } from './ReportVisuals';

// Share inline parsing across paragraphs, headings, cells and clipboard.
const inlinePattern = /(\x60[^\x60\n]+\x60|\[[^\]\n]+\]\([^)\n]+\)|\*\*\*[^*\n]+\*\*\*|\*\*.+?\*\*|__.+?__|~~.+?~~|\*[^*\n]+\*|(?<!\w)_[^_\n]+_(?!\w)|<br\s*\/?>)/gi;

type InlineToken = { type: 'text' | 'code' | 'bold' | 'italic' | 'boldItalic' | 'strike' | 'link' | 'break'; text: string; url?: string };

function tokenizeInline(text: string): InlineToken[] {
  return text.split(inlinePattern).filter(Boolean).map((token): InlineToken => {
    const link = token.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (link) return { type: 'link', text: link[1], url: link[2] };
    if (/^<br\s*\/?>$/i.test(token)) return { type: 'break', text: '' };
    if (/^\x60[^\x60]+\x60$/.test(token)) return { type: 'code', text: token.slice(1, -1) };
    const formats = [
      ['***', 'boldItalic'], ['**', 'bold'], ['__', 'bold'], ['~~', 'strike'], ['*', 'italic'], ['_', 'italic'],
    ] as const;
    for (const [marker, type] of formats) {
      if (token.startsWith(marker) && token.endsWith(marker) && token.length > marker.length * 2) {
        return { type, text: token.slice(marker.length, -marker.length) };
      }
    }
    // Remove dangling emphasis delimiters without removing ordinary symbols or inline code.
    return { type: 'text', text: token.replace(/\*{2,}|~{2,}|(?<!\w)__(?!\w)|^__|__$/g, '') };
  });
}

function plainInline(text: string): string {
  return tokenizeInline(text).map(token => {
    if (token.type === 'break') return ' ';
    if (token.type === 'text' || token.type === 'code') return token.text;
    return plainInline(token.text);
  }).join('');
}

function safeLink(url: string): boolean {
  return !/[\s\\]/.test(url) && (/^\/(?!\/)/.test(url) || /^https?:\/\//i.test(url));
}

function renderInlineMarkdown(text: string): React.ReactNode {
  return tokenizeInline(text).map((token, i) => {
    switch (token.type) {
      case 'bold':
        return <strong key={i} style={{ fontWeight: 700, color: 'inherit' }}>{renderInlineMarkdown(token.text)}</strong>;
      case 'italic':
        return <em key={i}>{renderInlineMarkdown(token.text)}</em>;
      case 'boldItalic':
        return <strong key={i}><em>{renderInlineMarkdown(token.text)}</em></strong>;
      case 'strike':
        return <s key={i}>{renderInlineMarkdown(token.text)}</s>;
      case 'code':
        return <code key={i} style={{ background: 'rgba(255,255,255,0.08)', padding: '1px 5px', borderRadius: 4, color: '#93c5fd', fontFamily: 'monospace' }}>{token.text}</code>;
      case 'link':
        return safeLink(token.url || '')
          ? <a key={i} href={token.url} target="_blank" rel="noopener noreferrer" style={{ color: '#38bdf8', textDecoration: 'underline' }}>{renderInlineMarkdown(token.text)}</a>
          : <React.Fragment key={i}>{renderInlineMarkdown(token.text)}</React.Fragment>;
      case 'break':
        return <br key={i} />;
      default:
        return <React.Fragment key={i}>{token.text}</React.Fragment>;
    }
  });
}

function withoutLeadingEmoji(text: string): string {
  return text.replace(/^(?:\p{Extended_Pictographic}[\uFE0F\uFE0E\u200D]*\s*)+/u, '').trim();
}

// Helpers for Markdown Table parsing
export function parseTableRow(line: string): string[] {
  let cleaned = line.trim();
  if (cleaned.startsWith('|')) cleaned = cleaned.slice(1);
  if (cleaned.endsWith('|')) cleaned = cleaned.slice(0, -1);
  return cleaned.split(/(?<!\\)\|/).map(cell => cell.replace(/\\\|/g, '|').trim());
}

export function isTableDelimiter(line: string): boolean {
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

// Match actual status labels, not descriptive sentences containing "clean".
const STATUS_BADGES: { pattern: RegExp; color: string; rgb: string }[] = [
  { pattern: /^(?:OUT OF ORDER(?:\s*\(OOO\))?|OOO|RUSAK)$/i, color: '#f87171', rgb: '239,68,68' },
  { pattern: /^(?:OUT OF SERVICE(?:\s*\(OOS\))?|OOS|MAINTENANCE)$/i, color: '#fbbf24', rgb: '245,158,11' },
  { pattern: /^(?:VACANT DIRTY(?:\s*\(VD\))?|OCCUPIED DIRTY(?:\s*\(OD\))?|VD|OD|DIRTY|KOTOR)$/i, color: '#fbbf24', rgb: '245,158,11' },
  { pattern: /^(?:OCCUPIED(?: CLEAN)?(?:\s*\(OC\))?|OC|TERISI|IN-HOUSE)$/i, color: '#2dd4bf', rgb: '13,148,136' },
  { pattern: /^(?:VACANT (?:CLEAN|INSPECTED)(?:\s*\(V[CI]\))?|VC|VI|AVAILABLE|SIAP JUAL|SIAP PAKAI|CLEAN|INSPECTED)$/i, color: '#34d399', rgb: '16,185,129' },
];

function renderTableCell(text: string): React.ReactNode {
  const label = withoutLeadingEmoji(plainInline(text).trim());
  const badge = STATUS_BADGES.find(({ pattern }) => pattern.test(label));
  if (!badge) return renderInlineMarkdown(text);
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', padding: '2px 7px',
      borderRadius: 4, fontSize: '11px', fontWeight: 700,
      background: 'rgba(' + badge.rgb + ', 0.15)', color: badge.color,
      border: '1px solid rgba(' + badge.rgb + ', 0.3)',
      whiteSpace: 'normal',
    }}>
      {label}
    </span>
  );
}

// Component to render structured chat message with clean markdown & rich HTML tables
export function cleanContentForDisplay(raw: string): string {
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

  // Unwrap AI responses accidentally fenced as Markdown, not actual code blocks.
  text = text.replace(/^\s*\x60{3}(?:markdown|md)[ \t]*\r?\n([\s\S]*?)\r?\n\x60{3}\s*$/i, '$1');
  const lines = text.split(/\r?\n/);
  const normalized: string[] = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (line.trim() && !withoutLeadingEmoji(line.trim())) continue;
    const marker = line.match(/^([ \t]*)([-*+•▪◦]|\d+[.)])[ \t]*$/);
    if (!marker) {
      normalized.push(line);
      continue;
    }
    // A single marker on its own line is common in generated replies.
    // Do not attach it to the next heading, list marker, or table.
    let next = i + 1;
    while (next < lines.length && !lines[next].trim()) next++;
    const body = lines[next]?.trim();
    if (body && !/^(?:#{1,6}\s|[-*+•▪◦]\s|\d+[.)](?:\s|$)|[-*+•▪◦]$|\||(?:---|\*\*\*|___)$)/.test(body)) {
      normalized.push(marker[1] + marker[2] + ' ' + body);
      i = next;
    }
  }
  return normalized.join('\n');
}

export function formatTableTSV(headers: string[], rows: string[][]): string {
  return [headers, ...rows].map(row => row.map(cell => plainInline(cell).replace(/[\t\r\n]+/g, ' ')).join('\t')).join('\n');
}

export function chatPlainText(raw: string): string {
  return cleanContentForDisplay(raw).split(/\r?\n/).filter(line => !isTableDelimiter(line) && !/^\s*(?:\*{3,}|-{3,}|_{3,})\s*$/.test(line)).map(line => {
    if (line.trim().startsWith('|') && line.trim().endsWith('|')) return formatTableTSV(parseTableRow(line), []);
    if (/^\s*#{1,6}\s+/.test(line)) return withoutLeadingEmoji(plainInline(line.replace(/^\s*#{1,6}\s+/, '').replace(/\s+#+$/, '')));
    return line.trim() ? line.slice(0, line.length - line.trimStart().length) + withoutLeadingEmoji(plainInline(line.trimStart())) : '';
  }).join('\n').trim();
}

export interface TableModalData {
  headers: string[];
  alignments: ('left' | 'center' | 'right')[];
  rows: string[][];
  title?: string;
}

export function FormattedChatMessage({
  content,
  role,
  onOpenTableModal,
  visualizeTables = false,
}: {
  content: string;
  role: 'user' | 'assistant';
  onOpenTableModal?: (tableData: TableModalData) => void;
  visualizeTables?: boolean;
}) {
  if (role === 'user') {
    return <span style={{ whiteSpace: 'pre-wrap' }}>{content}</span>;
  }

  const sanitized = cleanContentForDisplay(content);
  const lines = sanitized.split(/\r?\n/);
  const blocks: Array<
    | { type: 'divider' }
    | { type: 'header'; level: number; text: string }
    | { type: 'list'; ordered: boolean; items: { text: string; depth: number; number?: number }[] }
    | { type: 'table'; headers: string[]; alignments: ('left' | 'center' | 'right')[]; rows: string[][] }
    | { type: 'paragraph'; text: string }
  > = [];

  let currentList: Extract<(typeof blocks)[number], { type: 'list' }> | null = null;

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
    const headerMatch = trimmed.match(/^(#{1,6})\s+(.+)$/);
    if (headerMatch) {
      if (currentList) {
        blocks.push(currentList);
        currentList = null;
      }
      blocks.push({
        type: 'header',
        level: headerMatch[1].length,
        text: withoutLeadingEmoji(headerMatch[2].replace(/\s+#+$/, '')),
      });
      continue;
    }

    // Keep markers with text; preserve numbering and indentation.
    const listMatch = lines[i].match(/^([ \t]*)([-*+•▪◦]|(\d+)[.)])[ \t]+(.+)$/);
    if (listMatch) {
      const ordered = Boolean(listMatch[3]);
      if (currentList && currentList.ordered !== ordered) {
        blocks.push(currentList);
        currentList = null;
      }
      if (!currentList) currentList = { type: 'list', ordered, items: [] };
      currentList.items.push({
        text: listMatch[4],
        depth: Math.min(3, Math.floor(listMatch[1].replace(/\t/g, '  ').length / 2)),
        number: ordered ? Number(listMatch[3]) : undefined,
      });
      continue;
    }

    // Paragraph
    if (currentList) {
      blocks.push(currentList);
      currentList = null;
    }
    blocks.push({ type: 'paragraph', text: withoutLeadingEmoji(trimmed) });
  }

  if (currentList) {
    blocks.push(currentList);
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', minWidth: 0, overflowWrap: 'anywhere' }}>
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
              tableTitle = plainInline((blocks[p] as { type: 'header'; level: number; text: string }).text);
              break;
            }
          }

          const charts = visualizeTables
            ? chartsFromTable(block.headers.map(plainInline), block.rows.map(row => row.map(plainInline)))
            : [];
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
              {charts.length > 0 && <div style={{ padding: 8, display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ color: '#94a3b8', fontSize: 10.5 }}>Grafik dari tabel jawaban AI · belum diverifikasi terhadap sumber PMS</div>
                {charts.map((chart, i) => <NumericChart key={i} chart={chart} />)}
              </div>}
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
                  <span>{block.rows.length} baris</span>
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
                    minWidth: block.headers.length > 3 ? '540px' : undefined,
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
                                  overflowWrap: 'break-word',
                                }}
                              >
                                {renderTableCell(cell)}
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
          const List = block.ordered ? 'ol' : 'ul';
          return (
            <List key={idx} style={{
              margin: '4px 0', paddingInlineStart: '22px',
              listStyleType: block.ordered ? 'decimal' : 'disc',
              listStylePosition: 'outside', color: '#e2e8f0', fontSize: '12.5px', lineHeight: '1.5',
            }}>
              {block.items.map((item, itemIdx) => (
                <li key={itemIdx} value={item.number} style={{ margin: '3px 0', marginInlineStart: item.depth * 12 }}>
                  {renderInlineMarkdown(item.text)}
                </li>
              ))}
            </List>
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
export function TableModalView({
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
    return data.rows.filter(row => row.some(cell => plainInline(cell).toLowerCase().includes(q)));
  }, [data.rows, search]);

  const handleCopyTSV = () => {
    const tsv = formatTableTSV(data.headers, data.rows);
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
                {data.title ? withoutLeadingEmoji(plainInline(data.title)) : 'Tampilan Tabel Lengkap'}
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
                              {renderTableCell(cell)}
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

