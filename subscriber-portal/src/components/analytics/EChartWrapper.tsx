'use client';

import React, { useEffect, useRef, useCallback, useState } from 'react';
import * as echarts from 'echarts';
import type { EChartsCoreOption, EChartsType } from 'echarts';
import { useTheme } from '@/components/ThemeProvider';

interface EChartWrapperProps {
  option: EChartsCoreOption;
  style?: React.CSSProperties;
  className?: string;
  chartId?: string;
  onChartReady?: (chart: EChartsType) => void;
}

export default function EChartWrapper({
  option,
  style,
  className,
  chartId,
  onChartReady,
}: EChartWrapperProps) {
  const ref = useRef<HTMLDivElement>(null);
  const chartRef = useRef<EChartsType | null>(null);
  const latestOptionRef = useRef<EChartsCoreOption>(option);
  latestOptionRef.current = option;

  const { theme } = useTheme();

  // Helper to determine whether dark mode is currently active
  const checkIsDark = useCallback(() => {
    if (theme === 'dark') return true;
    if (theme === 'light') return false;
    if (typeof document !== 'undefined') {
      const dataTheme = document.documentElement.getAttribute('data-theme');
      if (dataTheme === 'dark') return true;
      if (dataTheme === 'light') return false;
      return document.documentElement.classList.contains('dark');
    }
    return false;
  }, [theme]);

  const [isDark, setIsDark] = useState<boolean>(() => checkIsDark());

  useEffect(() => {
    setIsDark(checkIsDark());
  }, [theme, checkIsDark]);

  const initChart = useCallback(() => {
    if (!ref.current) return;
    if (chartRef.current) {
      chartRef.current.dispose();
      chartRef.current = null;
    }

    const currentIsDark = checkIsDark();
    // In light theme, pass undefined so ECharts uses its clean default light theme.
    // In dark theme, pass 'dark'.
    const chartTheme = currentIsDark ? 'dark' : undefined;

    const chart = echarts.init(ref.current, chartTheme, { renderer: 'canvas' });
    chartRef.current = chart;

    const currentOption = (latestOptionRef.current || {}) as any;
    // Ensure transparent background so chart canvas seamlessly inherits card background,
    // and ensure tooltip is confined inside canvas boundaries with high z-index so it never clips
    const finalOption = {
      backgroundColor: 'transparent',
      ...currentOption,
      tooltip: {
        extraCssText: 'z-index: 99999; box-shadow: 0 4px 14px rgba(0,0,0,0.15); pointer-events: none;',
        ...(currentOption?.tooltip || {}),
        confine: currentOption?.tooltip?.confine ?? true,
      },
    };

    chart.setOption(finalOption);
    if (onChartReady) onChartReady(chart);
  }, [checkIsDark, onChartReady]);

  // Re-initialize chart whenever theme mode (light / dark) changes
  useEffect(() => {
    initChart();
    return () => {
      chartRef.current?.dispose();
      chartRef.current = null;
    };
  }, [isDark, initChart]);

  // Update option smoothly when option prop changes without disposing chart
  useEffect(() => {
    if (chartRef.current && !chartRef.current.isDisposed()) {
      const opt = (option || {}) as any;
      chartRef.current.setOption(
        {
          backgroundColor: 'transparent',
          ...opt,
          tooltip: {
            extraCssText: 'z-index: 99999; box-shadow: 0 4px 14px rgba(0,0,0,0.15); pointer-events: none;',
            ...(opt?.tooltip || {}),
            confine: opt?.tooltip?.confine ?? true,
          },
        },
        { notMerge: false, lazyUpdate: false }
      );
    }
  }, [option]);

  // Observe direct DOM changes on documentElement as fallback
  useEffect(() => {
    if (typeof MutationObserver === 'undefined') return;
    const observer = new MutationObserver(() => {
      const currentDark = checkIsDark();
      setIsDark((prev) => (prev !== currentDark ? currentDark : prev));
    });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme', 'class'],
    });
    return () => observer.disconnect();
  }, [checkIsDark]);

  // ResizeObserver to adapt dynamically when widget width or window resizes
  useEffect(() => {
    const ro = new ResizeObserver(() => {
      chartRef.current?.resize();
    });
    if (ref.current) ro.observe(ref.current);
    return () => ro.disconnect();
  }, []);

  // Export chart as PNG
  const exportPNG = useCallback(() => {
    if (!chartRef.current) return;
    const currentDark = checkIsDark();
    const url = chartRef.current.getDataURL({
      pixelRatio: 2,
      backgroundColor: currentDark ? '#0f172a' : '#ffffff',
    });
    const a = document.createElement('a');
    a.href = url;
    a.download = `${chartId || 'chart'}-export.png`;
    a.click();
  }, [chartId, checkIsDark]);

  // Expose export function globally for toolbar use
  useEffect(() => {
    if (chartId) {
      (window as any)[`__echart_export_${chartId}`] = exportPNG;
    }
    return () => {
      if (chartId) delete (window as any)[`__echart_export_${chartId}`];
    };
  }, [chartId, exportPNG]);

  return (
    <div
      ref={ref}
      className={className}
      style={{ width: '100%', height: 300, minHeight: 260, ...style }}
      data-chart-id={chartId}
    />
  );
}
