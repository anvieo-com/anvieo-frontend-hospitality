'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, ChevronUp, Search, X } from 'lucide-react';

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
      className={`erp-pos-pos-select2-container ${fullWidth ? 'erp-pos-pos-select2-full-width' : ''} ${className}`}
      style={{ minWidth: fullWidth ? '100%' : minWidth, width: fullWidth ? '100%' : undefined, ...style }}
    >
      <div
        className={`erp-pos-pos-select2-trigger ${isOpen ? 'erp-pos-pos-select2-trigger-open' : ''}`}
        style={disabled ? { opacity: 0.7, cursor: 'not-allowed' } : undefined}
        onClick={() => {
          if (disabled) return;
          setIsOpen(prev => !prev);
          setSearchQuery('');
        }}
      >
        <div className="erp-pos-pos-select2-trigger-left">
          {icon && <span className="erp-pos-pos-select2-trigger-icon">{icon}</span>}
          {selectedOption?.icon && (
            <span className="erp-pos-pos-select2-trigger-icon">{selectedOption.icon}</span>
          )}
          <span className="erp-pos-pos-select2-trigger-text">
            {selectedOption ? selectedOption.label : placeholder}
          </span>
        </div>
        <span className="erp-pos-pos-select2-trigger-chevron">
          {isOpen ? <ChevronUp size={14} className="erp-pos-text-accent" /> : <ChevronDown size={14} />}
        </span>
      </div>

      {isOpen && (
        <div className="erp-pos-pos-select2-menu">
          {/* Select2 Search Filter Input */}
          <div className="erp-pos-pos-select2-search-wrap">
            <Search size={14} className="erp-pos-text-muted" />
            <input
              ref={searchInputRef}
              type="text"
              placeholder={searchPlaceholder}
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="erp-pos-pos-select2-search-input"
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
                style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: 'var(--text-secondary)', display: 'flex' }}
              >
                <X size={12} />
              </button>
            )}
          </div>

          {/* Options List */}
          <div className="erp-pos-pos-select2-list">
            {filteredOptions.length === 0 ? (
              <div className="erp-pos-pos-select2-empty">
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
                    className={`erp-pos-pos-select2-option ${isSelected ? 'erp-pos-pos-select2-option-active' : ''}`}
                  >
                    <div className="erp-pos-pos-select2-option-left">
                      {opt.icon && <span>{opt.icon}</span>}
                      <span>{opt.label}{opt.subLabel && <small style={{ display: 'block', color: 'var(--text-secondary)' }}>{opt.subLabel}</small>}</span>
                    </div>
                    {isSelected && (
                      <Check size={14} className="erp-pos-text-accent" strokeWidth={2.5} />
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
