'use client';

import React, { createContext, useContext, useRef, useState, useCallback, useEffect } from 'react';
import styles from './DraggableGrid.module.css';

export interface GridContextType {
  widths: Record<string, number>;
  setWidgetWidth: (widgetId: string, colSpan: number) => void;
  storageKey: string;
}

export const GridContext = createContext<GridContextType>({
  widths: {},
  setWidgetWidth: () => {},
  storageKey: '',
});

export const useGridContext = () => useContext(GridContext);

interface DraggableGridProps {
  children: React.ReactNode;
  storageKey: string; // e.g. 'anvieo_layout_reservation'
  onSave?: (order: string[], widths: Record<string, number>) => void;
}

function getCardIds(container: HTMLElement): string[] {
  return Array.from(container.querySelectorAll('[data-widget-id]')).map(
    (el) => (el as HTMLElement).dataset.widgetId!
  );
}

export default function DraggableGrid({ children, storageKey, onSave }: DraggableGridProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const draggedRef = useRef<HTMLElement | null>(null);
  const [widths, setWidths] = useState<Record<string, number>>({});
  const widthsRef = useRef<Record<string, number>>({});
  widthsRef.current = widths;

  // Auto-save order and widths debounced
  const autoSave = useCallback((overrideWidths?: Record<string, number>) => {
    if (!containerRef.current) return;
    const order = getCardIds(containerRef.current);
    const currentWidths = overrideWidths ?? widthsRef.current;
    try {
      localStorage.setItem(
        storageKey,
        JSON.stringify({
          savedAt: new Date().toISOString(),
          order,
          widths: currentWidths,
        })
      );
    } catch {}
    if (onSave) onSave(order, currentWidths);
  }, [storageKey, onSave]);

  const setWidgetWidth = useCallback((widgetId: string, colSpan: number) => {
    const clamped = Math.max(3, Math.min(12, colSpan));
    setWidths((prev) => {
      const next = { ...prev, [widgetId]: clamped };
      widthsRef.current = next;
      if (containerRef.current) {
        const order = getCardIds(containerRef.current);
        try {
          localStorage.setItem(
            storageKey,
            JSON.stringify({
              savedAt: new Date().toISOString(),
              order,
              widths: next,
            })
          );
        } catch {}
        if (onSave) onSave(order, next);
      }
      return next;
    });

    // Trigger chart resize across grid
    setTimeout(() => {
      window.dispatchEvent(new Event('resize'));
    }, 60);
  }, [storageKey, onSave]);

  // Restore saved order and widths on mount
  useEffect(() => {
    if (!containerRef.current) return;
    try {
      const saved = localStorage.getItem(storageKey);
      if (!saved) return;
      const parsed = JSON.parse(saved);
      if (parsed.widths && typeof parsed.widths === 'object') {
        setWidths(parsed.widths);
        widthsRef.current = parsed.widths;
      }
      if (parsed.order && Array.isArray(parsed.order)) {
        const container = containerRef.current;
        parsed.order.forEach((id: string) => {
          const el = container.querySelector(`[data-widget-id="${id}"]`);
          if (el) container.appendChild(el);
        });
      }
    } catch {}
  }, [storageKey]);

  // Setup drag & drop events using event delegation
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const onDragStart = (e: DragEvent) => {
      const card = (e.target as HTMLElement).closest('[data-widget-id]') as HTMLElement | null;
      if (!card) return;
      draggedRef.current = card;
      card.classList.add(styles.dragging);
      if (e.dataTransfer) {
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', card.dataset.widgetId || '');
      }
    };

    const onDragEnd = (e: DragEvent) => {
      const card = (e.target as HTMLElement).closest('[data-widget-id]') as HTMLElement | null;
      if (card) card.classList.remove(styles.dragging);
      container.querySelectorAll('[data-widget-id]').forEach((el) =>
        (el as HTMLElement).classList.remove(styles.dragOver)
      );
      draggedRef.current = null;
    };

    const onDragOver = (e: DragEvent) => {
      e.preventDefault();
      if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
      const target = (e.target as HTMLElement).closest('[data-widget-id]') as HTMLElement | null;
      container.querySelectorAll('[data-widget-id]').forEach((el) =>
        (el as HTMLElement).classList.remove(styles.dragOver)
      );
      if (target && target !== draggedRef.current) {
        target.classList.add(styles.dragOver);
      }
    };

    const onDrop = (e: DragEvent) => {
      e.preventDefault();
      container.querySelectorAll('[data-widget-id]').forEach((el) =>
        (el as HTMLElement).classList.remove(styles.dragOver)
      );
      const dragged = draggedRef.current;
      if (!dragged) return;

      const targetCard = (e.target as HTMLElement).closest('[data-widget-id]') as HTMLElement | null;

      if (targetCard && targetCard !== dragged) {
        // Dropped onto another card: determine whether before or after based on horizontal position
        const rect = targetCard.getBoundingClientRect();
        const isAfter = (e.clientX - rect.left) > rect.width / 2;
        if (isAfter) {
          targetCard.after(dragged);
        } else {
          targetCard.before(dragged);
        }
      } else {
        // Dropped into empty space within the grid container
        const allCards = Array.from(container.querySelectorAll('[data-widget-id]')).filter(
          (c) => c !== dragged
        ) as HTMLElement[];

        if (allCards.length > 0) {
          // Find card closest to drop coordinates
          let closestCard: HTMLElement | null = null;
          let closestDist = Infinity;
          let placeAfter = true;

          allCards.forEach((card) => {
            const rect = card.getBoundingClientRect();
            const centerX = rect.left + rect.width / 2;
            const centerY = rect.top + rect.height / 2;
            const dist = Math.hypot(e.clientX - centerX, e.clientY - centerY);
            if (dist < closestDist) {
              closestDist = dist;
              closestCard = card;
              // If drop cursor is to the right or below card center, place after
              placeAfter = e.clientY > centerY || (Math.abs(e.clientY - centerY) < rect.height / 2 && e.clientX > centerX);
            }
          });

          if (closestCard) {
            if (placeAfter) {
              (closestCard as HTMLElement).after(dragged);
            } else {
              (closestCard as HTMLElement).before(dragged);
            }
          } else {
            container.appendChild(dragged);
          }
        } else {
          container.appendChild(dragged);
        }
      }

      // Trigger ECharts resize after reorder
      setTimeout(() => {
        window.dispatchEvent(new Event('resize'));
      }, 60);

      autoSave();
    };

    container.addEventListener('dragstart', onDragStart);
    container.addEventListener('dragend', onDragEnd);
    container.addEventListener('dragover', onDragOver);
    container.addEventListener('drop', onDrop);

    return () => {
      container.removeEventListener('dragstart', onDragStart);
      container.removeEventListener('dragend', onDragEnd);
      container.removeEventListener('dragover', onDragOver);
      container.removeEventListener('drop', onDrop);
    };
  }, [autoSave]);

  return (
    <GridContext.Provider value={{ widths, setWidgetWidth, storageKey }}>
      <div ref={containerRef} className={styles.grid}>
        {children}
      </div>
    </GridContext.Provider>
  );
}
