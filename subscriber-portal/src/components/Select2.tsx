'use client';

import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { Search, ChevronDown, Check, X } from 'lucide-react';

export interface Select2Option {
  value: string | number;
  label: string;
  subLabel?: string;
  badge?: string;
  badgeClass?: string;
  icon?: React.ReactNode;
  disabled?: boolean;
}

export interface Select2Props {
  value?: string | number | null;
  onChange: (value: string) => void;
  options: Select2Option[];
  placeholder?: string;
  searchPlaceholder?: string;
  allowClear?: boolean;
  disabled?: boolean;
  icon?: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
  dropdownStyle?: React.CSSProperties;
  maxHeight?: number;
  minWidth?: number;
  size?: 'sm' | 'md';
}

export function Select2({
  value,
  onChange,
  options,
  placeholder = '-- Pilih --',
  searchPlaceholder = 'Cari pilihan...',
  allowClear = false,
  disabled = false,
  icon,
  className = '',
  style,
  dropdownStyle,
  maxHeight = 270,
  minWidth,
  size = 'md'
}: Select2Props) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const [dropdownPos, setDropdownPos] = useState<{
    top?: number;
    bottom?: number;
    left: number;
    width: number;
    placement: 'top' | 'bottom';
  } | null>(null);

  const selectedOption = useMemo(() => {
    if (value === undefined || value === null || value === '') return null;
    return options.find(opt => String(opt.value) === String(value)) || null;
  }, [options, value]);

  const filteredOptions = useMemo(() => {
    if (!search.trim()) return options;
    const q = search.toLowerCase().trim();
    return options.filter(opt => {
      const matchLabel = opt.label.toLowerCase().includes(q);
      const matchSub = opt.subLabel ? opt.subLabel.toLowerCase().includes(q) : false;
      const matchVal = String(opt.value).toLowerCase().includes(q);
      const matchBadge = opt.badge ? opt.badge.toLowerCase().includes(q) : false;
      return matchLabel || matchSub || matchVal || matchBadge;
    });
  }, [options, search]);

  const syncPosition = useCallback(() => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const estHeight = maxHeight + 10;
    const spaceBelow = window.innerHeight - rect.bottom;
    const shouldFlip = spaceBelow < estHeight && rect.top > estHeight;

    const computedWidth = Math.max(rect.width, minWidth || 0);

    setDropdownPos({
      left: Math.max(8, Math.min(rect.left, window.innerWidth - computedWidth - 12)),
      width: computedWidth,
      placement: shouldFlip ? 'top' : 'bottom',
      top: shouldFlip ? undefined : rect.bottom + 4,
      bottom: shouldFlip ? window.innerHeight - rect.top + 4 : undefined,
    });
  }, [maxHeight, minWidth]);

  useEffect(() => {
    if (!open) return;
    syncPosition();

    const handleScrollOrResize = () => syncPosition();
    window.addEventListener('resize', handleScrollOrResize);
    window.addEventListener('scroll', handleScrollOrResize, true);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    // Focus input on next tick
    const timer = setTimeout(() => {
      searchInputRef.current?.focus();
    }, 50);

    return () => {
      window.removeEventListener('resize', handleScrollOrResize);
      window.removeEventListener('scroll', handleScrollOrResize, true);
      window.removeEventListener('keydown', handleKeyDown);
      clearTimeout(timer);
    };
  }, [open, syncPosition]);

  // Click outside listener
  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        containerRef.current && !containerRef.current.contains(target) &&
        dropdownRef.current && !dropdownRef.current.contains(target)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [open]);

  const handleToggle = () => {
    if (disabled) return;
    if (!open) {
      setSearch('');
    }
    setOpen(prev => !prev);
  };

  const handleSelect = (val: string | number) => {
    onChange(String(val));
    setOpen(false);
    setSearch('');
  };

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation();
    onChange('');
    setSearch('');
  };

  return (
    <div ref={containerRef} style={{ position: 'relative', width: '100%', ...style }} className={className}>
      {/* Trigger Box */}
      <div
        className={`erp-input ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: size === 'sm' ? '0 8px' : '0 10px',
          width: '100%',
          minHeight: size === 'sm' ? '28px' : '34px',
          height: size === 'sm' ? '28px' : undefined,
          borderRadius: size === 'sm' ? 6 : undefined,
          gap: size === 'sm' ? 4 : 6,
          borderColor: open ? 'var(--brand)' : undefined,
          boxShadow: open ? '0 0 0 2px var(--brand-light)' : undefined,
          transition: 'border-color 0.15s, box-shadow 0.15s'
        }}
        onClick={handleToggle}
        title={selectedOption ? selectedOption.label : placeholder}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: size === 'sm' ? 4 : 6, minWidth: 0, flex: 1, overflow: 'hidden' }}>
          {icon && <span style={{ flexShrink: 0, display: 'inline-flex', color: 'var(--text-faint)' }}>{icon}</span>}
          {selectedOption?.icon && <span style={{ flexShrink: 0, display: 'inline-flex' }}>{selectedOption.icon}</span>}
          <span
            style={{
              fontSize: size === 'sm' ? 11 : 12,
              fontWeight: selectedOption ? 500 : 400,
              color: selectedOption ? 'var(--text-main)' : 'var(--text-faint)',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis'
            }}
          >
            {selectedOption ? selectedOption.label : placeholder}
          </span>
          {selectedOption?.badge && (
            <span className={selectedOption.badgeClass || 'chip chip-info'} style={{ fontSize: size === 'sm' ? 8.5 : 9, padding: size === 'sm' ? '0 4px' : '1px 5px' }}>
              {selectedOption.badge}
            </span>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: size === 'sm' ? 2 : 4, flexShrink: 0 }}>
          {allowClear && selectedOption && !disabled && (
            <button
              type="button"
              onClick={handleClear}
              title="Hapus pilihan"
              style={{
                border: 'none',
                background: 'transparent',
                cursor: 'pointer',
                padding: 2,
                color: 'var(--text-faint)',
                display: 'flex',
                alignItems: 'center',
                borderRadius: '50%'
              }}
              onMouseEnter={e => (e.currentTarget.style.color = '#ef4444')}
              onMouseLeave={e => (e.currentTarget.style.color = 'var(--text-faint)')}
            >
              <X size={size === 'sm' ? 11 : 13} />
            </button>
          )}
          <ChevronDown
            size={size === 'sm' ? 12 : 14}
            style={{
              color: 'var(--text-faint)',
              transform: open ? 'rotate(180deg)' : 'none',
              transition: 'transform 0.15s'
            }}
          />
        </div>
      </div>

      {/* Portal Dropdown Menu */}
      {open && dropdownPos && typeof document !== 'undefined' && createPortal(
        <div
          ref={dropdownRef}
          className="erp-select2-dropdown"
          style={{
            left: dropdownPos.left,
            width: dropdownPos.width,
            top: dropdownPos.placement === 'bottom' ? dropdownPos.top : undefined,
            bottom: dropdownPos.placement === 'top' ? dropdownPos.bottom : undefined,
            maxHeight,
            zIndex: 35000,
            ...dropdownStyle
          }}
        >
          {/* Search Box */}
          <div className="erp-select2-search">
            <div style={{ position: 'relative' }}>
              <Search
                size={13}
                style={{
                  position: 'absolute',
                  left: 8,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: 'var(--text-faint)'
                }}
              />
              <input
                ref={searchInputRef}
                className="erp-input"
                style={{ height: 30, paddingLeft: 28, fontSize: 12, width: '100%' }}
                placeholder={searchPlaceholder}
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  style={{
                    position: 'absolute',
                    right: 8,
                    top: '50%',
                    transform: 'translateY(-50%)',
                    border: 'none',
                    background: 'transparent',
                    cursor: 'pointer',
                    color: 'var(--text-faint)',
                    padding: 0
                  }}
                >
                  <X size={12} />
                </button>
              )}
            </div>
          </div>

          {/* Options List */}
          <div className="erp-select2-list">
            {allowClear && value && (
              <div className="erp-select2-clear" onClick={() => handleSelect('')}>
                <span>— Kosongkan Pilihan —</span>
              </div>
            )}

            {filteredOptions.length === 0 ? (
              <div className="erp-select2-empty">
                Tidak ada pilihan yang cocok.
              </div>
            ) : (
              filteredOptions.map(opt => {
                const isSelected = String(opt.value) === String(value);
                return (
                  <div
                    key={String(opt.value)}
                    className={`erp-select2-option ${isSelected ? 'erp-select2-option-selected' : ''} ${opt.disabled ? 'opacity-40 cursor-not-allowed' : ''}`}
                    onClick={() => {
                      if (!opt.disabled) handleSelect(opt.value);
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0, flex: 1 }}>
                      {opt.icon && <span style={{ flexShrink: 0, display: 'inline-flex' }}>{opt.icon}</span>}
                      <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <span style={{ fontWeight: isSelected ? 600 : 400, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {opt.label}
                          </span>
                          {opt.badge && (
                            <span className={opt.badgeClass || 'chip chip-info'} style={{ fontSize: 9, padding: '1px 5px' }}>
                              {opt.badge}
                            </span>
                          )}
                        </div>
                        {opt.subLabel && (
                          <span style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 1 }}>
                            {opt.subLabel}
                          </span>
                        )}
                      </div>
                    </div>
                    {isSelected && <Check size={14} style={{ flexShrink: 0, marginLeft: 8 }} />}
                  </div>
                );
              })
            )}
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}

export interface Select2MultiProps {
  values: (string | number)[];
  onChange: (values: string[]) => void;
  options: Select2Option[];
  placeholder?: string;
  searchPlaceholder?: string;
  disabled?: boolean;
  className?: string;
  style?: React.CSSProperties;
  maxHeight?: number;
}

export function Select2Multi({
  values = [],
  onChange,
  options,
  placeholder = '-- Pilih Beberapa --',
  searchPlaceholder = 'Cari opsi...',
  disabled = false,
  className = '',
  style,
  maxHeight = 280
}: Select2MultiProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const [dropdownPos, setDropdownPos] = useState<{
    top?: number;
    bottom?: number;
    left: number;
    width: number;
    placement: 'top' | 'bottom';
  } | null>(null);

  const stringValues = useMemo(() => values.map(v => String(v)), [values]);

  const selectedOptions = useMemo(() => {
    return options.filter(opt => stringValues.includes(String(opt.value)));
  }, [options, stringValues]);

  const filteredOptions = useMemo(() => {
    if (!search.trim()) return options;
    const q = search.toLowerCase().trim();
    return options.filter(opt => {
      const matchLabel = opt.label.toLowerCase().includes(q);
      const matchSub = opt.subLabel ? opt.subLabel.toLowerCase().includes(q) : false;
      const matchVal = String(opt.value).toLowerCase().includes(q);
      return matchLabel || matchSub || matchVal;
    });
  }, [options, search]);

  const syncPosition = useCallback(() => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const estHeight = maxHeight + 10;
    const spaceBelow = window.innerHeight - rect.bottom;
    const shouldFlip = spaceBelow < estHeight && rect.top > estHeight;

    setDropdownPos({
      left: Math.max(8, Math.min(rect.left, window.innerWidth - rect.width - 12)),
      width: rect.width,
      placement: shouldFlip ? 'top' : 'bottom',
      top: shouldFlip ? undefined : rect.bottom + 4,
      bottom: shouldFlip ? window.innerHeight - rect.top + 4 : undefined,
    });
  }, [maxHeight]);

  useEffect(() => {
    if (!open) return;
    syncPosition();

    const handleScrollOrResize = () => syncPosition();
    window.addEventListener('resize', handleScrollOrResize);
    window.addEventListener('scroll', handleScrollOrResize, true);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);

    const timer = setTimeout(() => {
      searchInputRef.current?.focus();
    }, 50);

    return () => {
      window.removeEventListener('resize', handleScrollOrResize);
      window.removeEventListener('scroll', handleScrollOrResize, true);
      window.removeEventListener('keydown', handleKeyDown);
      clearTimeout(timer);
    };
  }, [open, syncPosition]);

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        containerRef.current && !containerRef.current.contains(target) &&
        dropdownRef.current && !dropdownRef.current.contains(target)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [open]);

  const handleToggleOption = (optVal: string | number) => {
    const sVal = String(optVal);
    if (stringValues.includes(sVal)) {
      onChange(stringValues.filter(v => v !== sVal));
    } else {
      onChange([...stringValues, sVal]);
    }
  };

  const handleRemoveChip = (e: React.MouseEvent, sVal: string) => {
    e.stopPropagation();
    onChange(stringValues.filter(v => v !== sVal));
  };

  return (
    <div ref={containerRef} style={{ position: 'relative', width: '100%', ...style }} className={className}>
      {/* Multi-Select Trigger Box */}
      <div
        className={`erp-input ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '4px 8px',
          width: '100%',
          minHeight: '36px',
          height: 'auto',
          flexWrap: 'wrap',
          gap: 4,
          borderColor: open ? 'var(--brand)' : undefined,
          boxShadow: open ? '0 0 0 2px var(--brand-light)' : undefined,
        }}
        onClick={() => !disabled && setOpen(prev => !prev)}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexWrap: 'wrap', flex: 1, minWidth: 0 }}>
          {selectedOptions.length === 0 ? (
            <span style={{ fontSize: 12, color: 'var(--text-faint)', padding: '2px 4px' }}>
              {placeholder}
            </span>
          ) : (
            selectedOptions.map(opt => (
              <span
                key={String(opt.value)}
                className="chip chip-info"
                style={{
                  fontSize: 11,
                  padding: '2px 6px',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4
                }}
              >
                {opt.icon && <span style={{ display: 'inline-flex' }}>{opt.icon}</span>}
                <span>{opt.label}</span>
                <button
                  type="button"
                  onClick={e => handleRemoveChip(e, String(opt.value))}
                  style={{
                    border: 'none',
                    background: 'transparent',
                    cursor: 'pointer',
                    padding: 0,
                    color: 'inherit',
                    display: 'flex',
                    alignItems: 'center'
                  }}
                >
                  <X size={11} />
                </button>
              </span>
            ))
          )}
        </div>

        <ChevronDown
          size={14}
          style={{
            color: 'var(--text-faint)',
            transform: open ? 'rotate(180deg)' : 'none',
            transition: 'transform 0.15s',
            flexShrink: 0,
            marginRight: 4
          }}
        />
      </div>

      {/* Dropdown with Checkboxes */}
      {open && dropdownPos && typeof document !== 'undefined' && createPortal(
        <div
          ref={dropdownRef}
          className="erp-select2-dropdown"
          style={{
            left: dropdownPos.left,
            width: dropdownPos.width,
            top: dropdownPos.placement === 'bottom' ? dropdownPos.top : undefined,
            bottom: dropdownPos.placement === 'top' ? dropdownPos.bottom : undefined,
            maxHeight,
            zIndex: 35000
          }}
        >
          <div className="erp-select2-search">
            <div style={{ position: 'relative' }}>
              <Search
                size={13}
                style={{
                  position: 'absolute',
                  left: 8,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: 'var(--text-faint)'
                }}
              />
              <input
                ref={searchInputRef}
                className="erp-input"
                style={{ height: 30, paddingLeft: 28, fontSize: 12, width: '100%' }}
                placeholder={searchPlaceholder}
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>
          </div>

          <div className="erp-select2-list">
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                padding: '6px 12px',
                borderBottom: '1px solid var(--border)',
                fontSize: 11,
                color: 'var(--text-sub)'
              }}
            >
              <span>{stringValues.length} dipilih</span>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  onClick={() => onChange(options.map(o => String(o.value)))}
                  className="erp-btn"
                  style={{ height: 20, padding: '0 6px', fontSize: 10 }}
                >
                  Pilih Semua
                </button>
                <button
                  type="button"
                  onClick={() => onChange([])}
                  className="erp-btn"
                  style={{ height: 20, padding: '0 6px', fontSize: 10 }}
                >
                  Hapus Semua
                </button>
              </div>
            </div>

            {filteredOptions.length === 0 ? (
              <div className="erp-select2-empty">Tidak ada pilihan yang cocok.</div>
            ) : (
              filteredOptions.map(opt => {
                const isSelected = stringValues.includes(String(opt.value));
                return (
                  <div
                    key={String(opt.value)}
                    className={`erp-select2-option ${isSelected ? 'erp-select2-option-selected' : ''}`}
                    onClick={() => handleToggleOption(opt.value)}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => {}} // handled by parent div
                        style={{ accentColor: 'var(--brand)', cursor: 'pointer' }}
                      />
                      {opt.icon && <span style={{ display: 'inline-flex' }}>{opt.icon}</span>}
                      <span>{opt.label}</span>
                    </div>
                    {opt.badge && (
                      <span className={opt.badgeClass || 'chip chip-secondary'} style={{ fontSize: 9 }}>
                        {opt.badge}
                      </span>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}

export default Select2;
