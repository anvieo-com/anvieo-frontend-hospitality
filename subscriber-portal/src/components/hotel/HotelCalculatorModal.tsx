'use client';

import React, { useState } from 'react';
import {
  Calculator, X, Delete, RotateCcw, DollarSign,
  ArrowRight, Equal, Percent, Check
} from 'lucide-react';

interface HotelCalculatorModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function HotelCalculatorModal({ isOpen, onClose }: HotelCalculatorModalProps) {
  const [activeTab, setActiveTab] = useState<'standard' | 'cashier' | 'room_tax'>('standard');

  // Standard Calc State
  const [display, setDisplay] = useState('0');
  const [prevValue, setPrevValue] = useState<number | null>(null);
  const [operator, setOperator] = useState<string | null>(null);
  const [waitingForOperand, setWaitingForOperand] = useState(false);

  // Cashier Change State
  const [billAmount, setBillAmount] = useState<string>('750000');
  const [cashTendered, setCashTendered] = useState<string>('1000000');

  // Room & Tax Estimator State
  const [baseRate, setBaseRate] = useState<string>('650000');
  const [nights, setNights] = useState<number>(2);
  const [rooms, setRooms] = useState<number>(1);
  const [taxPct, setTaxPct] = useState<number>(10);
  const [servicePct, setServicePct] = useState<number>(11);

  if (!isOpen) return null;

  // Standard Calc Functions
  const inputDigit = (digit: string) => {
    if (waitingForOperand) {
      setDisplay(digit);
      setWaitingForOperand(false);
    } else {
      setDisplay(display === '0' ? digit : display + digit);
    }
  };

  const inputDot = () => {
    if (waitingForOperand) {
      setDisplay('0.');
      setWaitingForOperand(false);
    } else if (!display.includes('.')) {
      setDisplay(display + '.');
    }
  };

  const clearAll = () => {
    setDisplay('0');
    setPrevValue(null);
    setOperator(null);
    setWaitingForOperand(false);
  };

  const performOperation = (nextOperator: string) => {
    const inputValue = parseFloat(display);

    if (prevValue === null) {
      setPrevValue(inputValue);
    } else if (operator) {
      const currentValue = prevValue || 0;
      let newValue = currentValue;

      switch (operator) {
        case '+':
          newValue = currentValue + inputValue;
          break;
        case '-':
          newValue = currentValue - inputValue;
          break;
        case '×':
          newValue = currentValue * inputValue;
          break;
        case '÷':
          newValue = inputValue !== 0 ? currentValue / inputValue : 0;
          break;
        default:
          break;
      }

      setPrevValue(newValue);
      setDisplay(String(newValue));
    }

    setWaitingForOperand(true);
    setOperator(nextOperator === '=' ? null : nextOperator);
  };

  const formatRupiah = (val: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0
    }).format(val);
  };

  // Cashier Change Calculations
  const numBill = parseFloat(billAmount) || 0;
  const numTendered = parseFloat(cashTendered) || 0;
  const changeDue = numTendered - numBill;

  // Room Tax Calculations
  const numRate = parseFloat(baseRate) || 0;
  const rawTotal = numRate * (nights || 1) * (rooms || 1);
  const serviceAmount = rawTotal * (servicePct / 100);
  const taxAmount = (rawTotal + serviceAmount) * (taxPct / 100);
  const grandTotal = rawTotal + serviceAmount + taxAmount;

  return (
    <div className="erp-overlay" onClick={onClose} style={{ zIndex: 9999 }}>
      <div
        className="erp-modal"
        style={{ maxWidth: 440, padding: 0, overflow: 'hidden' }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="erp-modal-header" style={{ padding: '12px 18px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Calculator size={17} color="var(--brand)" />
            <span style={{ fontWeight: 700, fontSize: 14 }}>Kalkulator Front Desk & Kasir</span>
          </div>
          <button className="erp-modal-close" onClick={onClose} title="Tutup Modal">
            <X size={16} />
          </button>
        </div>

        {/* Tab Switcher */}
        <div
          style={{
            display: 'flex',
            borderBottom: '1px solid var(--border)',
            background: 'var(--surface)',
            padding: '4px 8px',
            gap: 4
          }}
        >
          <button
            className={`erp-btn ${activeTab === 'standard' ? 'erp-btn-primary' : ''}`}
            style={{ flex: 1, height: 30, fontSize: 11, padding: '0 8px' }}
            onClick={() => setActiveTab('standard')}
          >
            Standar
          </button>
          <button
            className={`erp-btn ${activeTab === 'cashier' ? 'erp-btn-primary' : ''}`}
            style={{ flex: 1, height: 30, fontSize: 11, padding: '0 8px' }}
            onClick={() => setActiveTab('cashier')}
          >
            Uang Kembalian
          </button>
          <button
            className={`erp-btn ${activeTab === 'room_tax' ? 'erp-btn-primary' : ''}`}
            style={{ flex: 1, height: 30, fontSize: 11, padding: '0 8px' }}
            onClick={() => setActiveTab('room_tax')}
          >
            Tarif & Pajak
          </button>
        </div>

        <div className="erp-modal-body" style={{ padding: 18 }}>
          {activeTab === 'standard' && (
            <div>
              {/* LCD Display */}
              <div
                style={{
                  background: 'var(--surface-sunken, #0f172a)',
                  color: '#38bdf8',
                  padding: '14px 16px',
                  borderRadius: 8,
                  textAlign: 'right',
                  fontFamily: 'monospace',
                  fontSize: 26,
                  fontWeight: 800,
                  marginBottom: 14,
                  border: '1px solid var(--border)',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis'
                }}
              >
                {display}
              </div>

              {/* Keypad Grid */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8 }}>
                <button className="erp-btn" style={{ height: 42, fontWeight: 700, color: '#ef4444' }} onClick={clearAll}>C</button>
                <button className="erp-btn" style={{ height: 42, fontWeight: 700 }} onClick={() => performOperation('÷')}>÷</button>
                <button className="erp-btn" style={{ height: 42, fontWeight: 700 }} onClick={() => performOperation('×')}>×</button>
                <button className="erp-btn" style={{ height: 42, fontWeight: 700, color: '#f59e0b' }} onClick={() => performOperation('-')}>−</button>

                <button className="erp-btn" style={{ height: 42, fontWeight: 700, fontSize: 16 }} onClick={() => inputDigit('7')}>7</button>
                <button className="erp-btn" style={{ height: 42, fontWeight: 700, fontSize: 16 }} onClick={() => inputDigit('8')}>8</button>
                <button className="erp-btn" style={{ height: 42, fontWeight: 700, fontSize: 16 }} onClick={() => inputDigit('9')}>9</button>
                <button className="erp-btn" style={{ height: 42, fontWeight: 700, color: '#10b981' }} onClick={() => performOperation('+')}>+</button>

                <button className="erp-btn" style={{ height: 42, fontWeight: 700, fontSize: 16 }} onClick={() => inputDigit('4')}>4</button>
                <button className="erp-btn" style={{ height: 42, fontWeight: 700, fontSize: 16 }} onClick={() => inputDigit('5')}>5</button>
                <button className="erp-btn" style={{ height: 42, fontWeight: 700, fontSize: 16 }} onClick={() => inputDigit('6')}>6</button>
                <button className="erp-btn erp-btn-primary" style={{ height: 92, gridRow: 'span 2', fontWeight: 800, fontSize: 20 }} onClick={() => performOperation('=')}>=</button>

                <button className="erp-btn" style={{ height: 42, fontWeight: 700, fontSize: 16 }} onClick={() => inputDigit('1')}>1</button>
                <button className="erp-btn" style={{ height: 42, fontWeight: 700, fontSize: 16 }} onClick={() => inputDigit('2')}>2</button>
                <button className="erp-btn" style={{ height: 42, fontWeight: 700, fontSize: 16 }} onClick={() => inputDigit('3')}>3</button>

                <button className="erp-btn" style={{ height: 42, gridColumn: 'span 2', fontWeight: 700, fontSize: 16 }} onClick={() => inputDigit('0')}>0</button>
                <button className="erp-btn" style={{ height: 42, fontWeight: 700, fontSize: 16 }} onClick={inputDot}>.</button>
              </div>
            </div>
          )}

          {activeTab === 'cashier' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="erp-field">
                <label className="erp-label">Total Tagihan Folio (IDR)</label>
                <input
                  type="number"
                  className="erp-input"
                  value={billAmount}
                  onChange={(e) => setBillAmount(e.target.value)}
                  placeholder="0"
                />
              </div>

              <div className="erp-field">
                <label className="erp-label">Uang Tunai Diterima (Tendered)</label>
                <input
                  type="number"
                  className="erp-input"
                  value={cashTendered}
                  onChange={(e) => setCashTendered(e.target.value)}
                  placeholder="0"
                />
                <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
                  {[100000, 200000, 500000, 1000000].map((quick) => (
                    <button
                      key={quick}
                      type="button"
                      className="erp-btn"
                      style={{ height: 26, fontSize: 10, padding: '0 8px' }}
                      onClick={() => setCashTendered(String(quick))}
                    >
                      {formatRupiah(quick)}
                    </button>
                  ))}
                </div>
              </div>

              {/* Result Banner */}
              <div
                style={{
                  padding: '14px 16px',
                  borderRadius: 8,
                  marginTop: 6,
                  background: changeDue >= 0 ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)',
                  border: `1px solid ${changeDue >= 0 ? '#10b981' : '#ef4444'}`
                }}
              >
                <div style={{ fontSize: 11, fontWeight: 700, color: changeDue >= 0 ? '#10b981' : '#ef4444' }}>
                  {changeDue >= 0 ? 'KEMBALIAN YANG HARUS DIBERIKAN:' : 'UANG PEMBAYARAN KURANG:'}
                </div>
                <div style={{ fontSize: 24, fontWeight: 800, marginTop: 4, color: changeDue >= 0 ? '#10b981' : '#ef4444' }}>
                  {formatRupiah(Math.abs(changeDue))}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'room_tax' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div className="erp-field">
                <label className="erp-label">Tarif Dasar Kamar per Malam</label>
                <input
                  type="number"
                  className="erp-input"
                  value={baseRate}
                  onChange={(e) => setBaseRate(e.target.value)}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div className="erp-field">
                  <label className="erp-label">Jumlah Malam</label>
                  <input
                    type="number"
                    min="1"
                    className="erp-input"
                    value={nights}
                    onChange={(e) => setNights(parseInt(e.target.value) || 1)}
                  />
                </div>
                <div className="erp-field">
                  <label className="erp-label">Jumlah Kamar</label>
                  <input
                    type="number"
                    min="1"
                    className="erp-input"
                    value={rooms}
                    onChange={(e) => setRooms(parseInt(e.target.value) || 1)}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div className="erp-field">
                  <label className="erp-label">Pajak Daerah (PB1 %)</label>
                  <input
                    type="number"
                    min="0"
                    className="erp-input"
                    value={taxPct}
                    onChange={(e) => setTaxPct(parseFloat(e.target.value) || 0)}
                  />
                </div>
                <div className="erp-field">
                  <label className="erp-label">Service Charge (%)</label>
                  <input
                    type="number"
                    min="0"
                    className="erp-input"
                    value={servicePct}
                    onChange={(e) => setServicePct(parseFloat(e.target.value) || 0)}
                  />
                </div>
              </div>

              <div
                style={{
                  background: 'var(--surface)',
                  border: '1px solid var(--border)',
                  borderRadius: 8,
                  padding: 12,
                  marginTop: 4,
                  fontSize: 12
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                  <span style={{ color: 'var(--text-sub)' }}>Subtotal Kamar:</span>
                  <span style={{ fontWeight: 600 }}>{formatRupiah(rawTotal)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                  <span style={{ color: 'var(--text-sub)' }}>Service Charge ({servicePct}%):</span>
                  <span>{formatRupiah(serviceAmount)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                  <span style={{ color: 'var(--text-sub)' }}>Pajak Daerah ({taxPct}%):</span>
                  <span>{formatRupiah(taxAmount)}</span>
                </div>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    borderTop: '1px solid var(--border)',
                    paddingTop: 6,
                    fontSize: 14,
                    fontWeight: 800,
                    color: 'var(--brand)'
                  }}
                >
                  <span>Grand Total:</span>
                  <span>{formatRupiah(grandTotal)}</span>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="erp-modal-footer" style={{ padding: '10px 18px' }}>
          <button className="erp-btn" onClick={onClose} style={{ width: '100%' }}>
            Tutup Kalkulator
          </button>
        </div>
      </div>
    </div>
  );
}
