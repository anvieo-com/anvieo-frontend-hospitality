'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, ChevronUp, Search, X } from 'lucide-react';
import styles from './pos.module.css';

export interface PosSelect2Option {
  value: string;
  label: string;
  subLabel?: string;
  icon?: React.ReactNode;
}

export default function PosSelect2({
  value,
  onChange,
  options,
  icon,
  placeholder = 'Pilih...',
  searchPlaceholder = 'Cari pilihan...',
  className = '',
  style,
  minWidth = 140,
  fullWidth = false,
  disabled = false
}: {
  value: string;
  onChange: (val: string) => void;
  options: PosSelect2Option[];
  icon?: React.ReactNode;
  placeholder?: string;
  searchPlaceholder?: string;
  className?: string;
  style?: React.CSSProperties;
  minWidth?: number | string;
  fullWidth?: boolean;
  disabled?: boolean;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
        setSearchQuery('');
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  useEffect(() => {
    if (isOpen) {
      const timer = setTimeout(() => {
        searchInputRef.current?.focus();
      }, 50);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  const selectedOption = options.find(o => o.value === value);

  const filteredOptions = options.filter(o => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase().trim();
    return o.label.toLowerCase().includes(q) || o.value.toLowerCase().includes(q);
  });

  return (
    <div
      ref={containerRef}
      className={`${styles.posSelect2Container} ${fullWidth ? styles.posSelect2FullWidth : ''} ${className}`}
      style={{ minWidth: fullWidth ? '100%' : minWidth, width: fullWidth ? '100%' : undefined, ...style }}
    >
      <div
        className={`${styles.posSelect2Trigger} ${isOpen ? styles.posSelect2TriggerOpen : ''}`}
        style={disabled ? { opacity: 0.7, cursor: 'not-allowed' } : undefined}
        onClick={() => {
          if (disabled) return;
          setIsOpen(prev => !prev);
          setSearchQuery('');
        }}
      >
        <div className={styles.posSelect2TriggerLeft}>
          {icon && <span className={styles.posSelect2TriggerIcon}>{icon}</span>}
          {selectedOption?.icon && (
            <span className={styles.posSelect2TriggerIcon}>{selectedOption.icon}</span>
          )}
          <span className={styles.posSelect2TriggerText}>
            {selectedOption ? selectedOption.label : placeholder}
          </span>
        </div>
        <span className={styles.posSelect2TriggerChevron}>
          {isOpen ? <ChevronUp size={14} color="#ea580c" /> : <ChevronDown size={14} />}
        </span>
      </div>

      {isOpen && (
        <div className={styles.posSelect2Menu}>
          {/* Select2 Search Filter Input */}
          <div className={styles.posSelect2SearchWrap}>
            <Search size={14} color="#94a3b8" />
            <input
              ref={searchInputRef}
              type="text"
              placeholder={searchPlaceholder}
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className={styles.posSelect2SearchInput}
              onClick={e => e.stopPropagation()}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={e => {
                  e.stopPropagation();
                  setSearchQuery('');
                  searchInputRef.current?.focus();
                }}
                style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: '#94a3b8', display: 'flex' }}
              >
                <X size={12} />
              </button>
            )}
          </div>

          {/* Options List */}
          <div className={styles.posSelect2List}>
            {filteredOptions.length === 0 ? (
              <div className={styles.posSelect2Empty}>
                Tidak ada data yang cocok
              </div>
            ) : (
              filteredOptions.map(opt => {
                const isSelected = opt.value === value;
                return (
                  <div
                    key={opt.value}
                    onClick={() => {
                      onChange(opt.value);
                      setIsOpen(false);
                      setSearchQuery('');
                    }}
                    className={`${styles.posSelect2Option} ${isSelected ? styles.posSelect2OptionActive : ''}`}
                  >
                    <div className={styles.posSelect2OptionLeft}>
                      {opt.icon && <span>{opt.icon}</span>}
                      <span>{opt.label}{opt.subLabel && <small style={{ display: 'block', color: '#94a3b8' }}>{opt.subLabel}</small>}</span>
                    </div>
                    {isSelected && (
                      <Check size={14} color="#ea580c" strokeWidth={2.5} />
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
