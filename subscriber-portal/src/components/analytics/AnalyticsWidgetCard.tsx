'use client';

import React, { useState, useRef, ReactNode } from 'react';
import { ZoomIn } from 'lucide-react';
import styles from './AnalyticsWidgetCard.module.css';
import DashboardSliderDrawer from '@/components/dashboard/DashboardSliderDrawer';
import { useGridContext } from './DraggableGrid';

export type ColSpanType = 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12;

interface AnalyticsWidgetCardProps {
  widgetId: string;
  title: string;
  reportTag?: string;
  colSpan?: ColSpanType;
  children: ReactNode;
  reportLink?: string;
  chartId?: string;
  extraActions?: ReactNode;
  expandedTable?: ReactNode;
}

export default function AnalyticsWidgetCard({
  widgetId,
  title,
  reportTag,
  colSpan = 6,
  children,
  reportLink,
  chartId,
  extraActions,
  expandedTable,
}: AnalyticsWidgetCardProps) {
  const { widths, setWidgetWidth } = useGridContext();
  const currentSpan = (widths[widgetId] ?? colSpan) as ColSpanType;

  const cardRef = useRef<HTMLDivElement>(null);
  const [isExpanded, setIsExpanded] = useState(false);
  const [isResizing, setIsResizing] = useState(false);
  const [previewSpan, setPreviewSpan] = useState<number | null>(null);

  const activeSpan = previewSpan ?? currentSpan;

  const handleExport = () => {
    if (chartId) {
      const exportFn = (window as any)[`__echart_export_${chartId}`];
      if (typeof exportFn === 'function') exportFn();
    }
  };

  const handleLink = () => {
    if (reportLink) window.location.href = reportLink;
  };

  // Drag-to-resize handle on right border
  const handleResizeStart = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsResizing(true);

    const startX = e.clientX;
    const startSpan = currentSpan;
    const container = cardRef.current?.parentElement;
    const containerWidth = container?.clientWidth || 1200;
    const gap = 16;
    const colWidth = (containerWidth - (11 * gap)) / 12;

    let latestSpan = startSpan;

    const onMouseMove = (moveEvent: MouseEvent) => {
      const deltaX = moveEvent.clientX - startX;
      const deltaCols = Math.round(deltaX / (colWidth + gap));
      const targetSpan = Math.max(3, Math.min(12, startSpan + deltaCols)) as ColSpanType;
      latestSpan = targetSpan;
      setPreviewSpan(targetSpan);
    };

    const onMouseUp = () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      setIsResizing(false);
      setPreviewSpan(null);
      setWidgetWidth(widgetId, latestSpan);
    };

    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
  };

  return (
    <>
      <div
        ref={cardRef}
        className={`${styles.card} ${styles[`col${activeSpan}`] || styles.col6} ${isResizing ? styles.isResizing : ''}`}
        data-widget-id={widgetId}
        draggable={!isResizing}
      >
        {/* Header */}
        <div className={styles.header}>
          <div className={styles.titleBox}>
            <span className={styles.dragHandle} title="Geser untuk memindahkan kartu ke posisi atau ruang kosong">⠿</span>
            <span className={styles.title}>{title}</span>
          </div>

          <div className={styles.tools}>
            {extraActions}

            {chartId && (
              <button className={styles.toolBtn} title="Ekspor sebagai gambar PNG" onClick={handleExport}>
                📥
              </button>
            )}
            {reportLink && (
              <button className={styles.toolBtn} title="Buka laporan lengkap" onClick={handleLink}>
                🔗
              </button>
            )}
            <button
              type="button"
              className={styles.toolBtn}
              title="Perbesar Tampilan (95%)"
              onClick={() => setIsExpanded(true)}
              style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', padding: '4px 6px', border: '1px solid var(--border)' }}
              aria-label="Perbesar Tampilan"
            >
              <ZoomIn size={14} />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className={styles.body}>
          {children}
        </div>

        {/* Right-edge drag-to-resize handle */}
        <div
          className={styles.resizeHandle}
          onMouseDown={handleResizeStart}
          title="Tarik untuk mengubah lebar kotak (kolom 3 sampai 12)"
        >
          <div className={styles.resizeBar} />
          {isResizing && (
            <div className={styles.resizeBadge}>
              {activeSpan} Kolom ({Math.round((activeSpan / 12) * 100)}%)
            </div>
          )}
        </div>

        {/* Bottom-right corner resize handle */}
        <div
          className={styles.cornerHandle}
          onMouseDown={handleResizeStart}
          title="Tarik sudut untuk menyesuaikan ukuran"
        >
          ◢
        </div>
      </div>

      <DashboardSliderDrawer
        isOpen={isExpanded}
        onClose={() => setIsExpanded(false)}
        title={title}
        bodyStyle={{ overflow: 'hidden', padding: 16 }}
        headerActions={
          chartId ? (
            <button
              type="button"
              className={styles.toolBtn}
              style={{ border: '1px solid var(--border)', padding: '5px 12px', fontSize: '0.8rem', fontWeight: 600 }}
              onClick={handleExport}
            >
              Ekspor Gambar
            </button>
          ) : undefined
        }
      >
        <div style={{
          width: '100%',
          height: 'calc(100vh - 105px)',
          display: 'flex',
          flexDirection: 'column',
          gap: 14,
          overflow: 'hidden'
        }}>
          {/* Top Section: Enlarged Chart */}
          <div style={{
            height: expandedTable ? 350 : '100%',
            flexShrink: 0,
            background: 'var(--surface, #ffffff)',
            borderRadius: 8,
            border: '1px solid var(--border, #e2e8f0)',
            padding: 12,
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden'
          }}>
            {React.isValidElement(children)
              ? React.cloneElement(children as React.ReactElement<any>, {
                  style: {
                    ...((children.props as any)?.style || {}),
                    width: '100%',
                    height: '100%',
                    minHeight: expandedTable ? 320 : 500,
                  },
                })
              : children}
          </div>

          {/* Bottom Section: Scrollable Data Table with Sticky Header & Footer */}
          {expandedTable && (
            <div style={{
              flex: 1,
              minHeight: 180,
              display: 'flex',
              flexDirection: 'column',
              background: 'var(--surface, #ffffff)',
              borderRadius: 8,
              border: '1px solid var(--border, #e2e8f0)',
              overflow: 'hidden'
            }}>
              <div style={{
                padding: '8px 14px',
                borderBottom: '1px solid var(--border, #e2e8f0)',
                background: 'var(--bg-hover, #f8fafc)',
                fontSize: '0.78rem',
                fontWeight: 700,
                color: 'var(--text-dark, #0f172a)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexShrink: 0
              }}>
                <span>📊 Data Rinci: {title}</span>
                <span style={{ fontSize: '0.7rem', fontWeight: 500, color: 'var(--text-muted, #64748b)' }}>
                  Gunakan scroll pada tabel di bawah untuk menelusuri data (header & total tetap sticky)
                </span>
              </div>
              <div style={{ flex: 1, minHeight: 0, overflow: 'hidden' }}>
                {expandedTable}
              </div>
            </div>
          )}
        </div>
      </DashboardSliderDrawer>
    </>
  );
}
