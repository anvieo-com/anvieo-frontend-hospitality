'use client';

import React from 'react';
import { Check } from 'lucide-react';
import styles from './AnalyticsPageHeader.module.css';

export interface FilterState {
  period: 'today' | '7d' | 'mtd' | 'custom';
  startDate: string;
  endDate: string;
}

interface AnalyticsPageHeaderProps {
  title: string;
  subtitle: string;
  icon: string;
  filter: FilterState;
  onFilterChange: (f: Partial<FilterState>) => void;
  kpis: { label: string; value: string; sub?: string; trend?: 'up' | 'down' | 'neutral' }[];
  onApply?: (f: FilterState) => void;
}

const PERIODS: { key: FilterState['period']; label: string }[] = [
  { key: 'today', label: 'Hari Ini' },
  { key: '7d', label: '7 Hari' },
  { key: 'mtd', label: 'Bulan Ini' },
];

export default function AnalyticsPageHeader({
  title, subtitle, icon, filter, onFilterChange, kpis, onApply,
}: AnalyticsPageHeaderProps) {
  const [tempStart, setTempStart] = React.useState(filter.startDate || '2026-11-01');
  const [tempEnd, setTempEnd] = React.useState(filter.endDate || '2026-11-23');
  const [applied, setApplied] = React.useState(false);

  React.useEffect(() => {
    if (filter.startDate) setTempStart(filter.startDate);
    if (filter.endDate) setTempEnd(filter.endDate);
  }, [filter.startDate, filter.endDate]);

  const handleApply = () => {
    onFilterChange({ period: 'custom', startDate: tempStart, endDate: tempEnd });
    if (onApply) onApply({ period: 'custom', startDate: tempStart, endDate: tempEnd });
    setApplied(true);
    setTimeout(() => setApplied(false), 2000);
  };

  const handlePeriodClick = (key: FilterState['period']) => {
    let s = tempStart;
    let e = tempEnd;
    const now = new Date();
    const todayStr = now.toISOString().split('T')[0];
    if (key === 'today') {
      s = todayStr;
      e = todayStr;
    } else if (key === '7d') {
      const past = new Date(now.getTime() - 6 * 24 * 3600 * 1000);
      s = past.toISOString().split('T')[0];
      e = todayStr;
    } else if (key === 'mtd') {
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      s = startOfMonth.toISOString().split('T')[0];
      e = todayStr;
    }
    setTempStart(s);
    setTempEnd(e);
    onFilterChange({ period: key, startDate: s, endDate: e });
  };

  return (
    <div className={styles.wrapper}>
      {/* Title row */}
      <div className={styles.topRow}>
        <div className={styles.titleGroup}>
          <div>
            <h1 className={styles.title}>{title}</h1>
            <p className={styles.subtitle}>{subtitle}</p>
          </div>
        </div>
        {/* Period Filter */}
        <div className={styles.filterRow}>
          {PERIODS.map((p) => (
            <button
              key={p.key}
              className={`${styles.periodBtn} ${filter.period === p.key ? styles.active : ''}`}
              onClick={() => handlePeriodClick(p.key)}
            >
              {p.label}
            </button>
          ))}

          {/* Separator between presets and date range */}
          <div className={styles.filterSeparator} />

          {/* Direct Date Range Picker with Icon Apply Button */}
          <div className={styles.dateInputs}>
            <input
              type="date"
              className={styles.dateInput}
              value={tempStart}
              onChange={(e) => setTempStart(e.target.value)}
              title="Tanggal Mulai"
            />
            <span className={styles.dateSep}>–</span>
            <input
              type="date"
              className={styles.dateInput}
              value={tempEnd}
              onChange={(e) => setTempEnd(e.target.value)}
              title="Tanggal Akhir"
            />
            <button
              type="button"
              className={`${styles.applyIconBtn} ${applied ? styles.applied : ''}`}
              onClick={handleApply}
              title="Terapkan Rentang Tanggal"
            >
              <Check size={14} />
            </button>
          </div>
        </div>
      </div>

      {/* KPI Cards Row */}
      <div className={styles.kpiRow}>
        {kpis.map((kpi, i) => (
          <div key={i} className={styles.kpiCard}>
            <div className={styles.kpiLabel}>{kpi.label}</div>
            <div className={styles.kpiValue}>{kpi.value}</div>
            {kpi.sub && (
              <div className={`${styles.kpiSub} ${kpi.trend === 'up' ? styles.trendUp : kpi.trend === 'down' ? styles.trendDown : ''}`}>
                {kpi.trend === 'up' ? '▲ ' : kpi.trend === 'down' ? '▼ ' : ''}{kpi.sub}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
