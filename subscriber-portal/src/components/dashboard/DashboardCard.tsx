'use client';

import React, { useState, ReactNode } from 'react';
import styles from './DashboardCard.module.css';
import DashboardSliderDrawer from './DashboardSliderDrawer';

export interface DashboardCardProps {
  title?: string;
  subtitle?: string;
  badge?: ReactNode;
  headerRight?: ReactNode;
  children: ReactNode;
  expandedContent?: ReactNode;
  allowExpand?: boolean;
  className?: string;
  style?: React.CSSProperties;
  bodyStyle?: React.CSSProperties;
}

export default function DashboardCard({
  title,
  subtitle,
  badge,
  headerRight,
  children,
  expandedContent,
  allowExpand = true,
  className = '',
  style = {},
  bodyStyle = {},
}: DashboardCardProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  return (
    <>
      <div className={`${styles.card} ${className}`} style={style}>
        {(title || headerRight || allowExpand) && (
          <div className={styles.header}>
            <div className={styles.titleBox}>
              <div className={styles.titleRow}>
                {title && <span className={styles.title}>{title}</span>}
                {badge}
              </div>
              {subtitle && <span className={styles.subtitle}>{subtitle}</span>}
            </div>

            <div className={styles.tools}>
              {headerRight}
              {allowExpand && (
                <button
                  type="button"
                  className={styles.expandBtn}
                  onClick={() => setIsExpanded(true)}
                  title="Perbesar Tampilan (Slider Kanan 95%)"
                >
                  Perbesar 95%
                </button>
              )}
            </div>
          </div>
        )}

        <div className={styles.body} style={bodyStyle}>
          {children}
        </div>
      </div>

      {allowExpand && (
        <DashboardSliderDrawer
          isOpen={isExpanded}
          onClose={() => setIsExpanded(false)}
          title={title || 'Detail Dashboard'}
          subtitle={subtitle}
          badge={badge}
        >
          {expandedContent || (
            <div style={{ width: '100%', height: '100%', minHeight: 480 }}>
              {children}
            </div>
          )}
        </DashboardSliderDrawer>
      )}
    </>
  );
}
