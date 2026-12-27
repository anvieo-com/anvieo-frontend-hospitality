'use client';

import React, { useCallback, useEffect, useMemo, useRef } from 'react';
import {
  Background, BackgroundVariant, Controls, Node, NodeChange, NodeProps, NodeResizer, ReactFlow, ReactFlowInstance, useNodesState,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { useTheme } from '@/components/ThemeProvider';
import { BIN_STATES, Rack, binState } from '@/components/inventory/racks';

export interface Place { x: number; y: number; width: number; height: number }
type RackData = { rack: Rack; editing: boolean; dimmed: boolean; matches: Set<string> | null; onResized: (id: string, place: Place) => void };
type RackNode = Node<RackData, 'rack'>;

const GRID = 20;
const FIT = { padding: 0.15, maxZoom: 1.3 };
const round = (p: Place): Place => ({ x: Math.round(p.x), y: Math.round(p.y), width: Math.round(p.width), height: Math.round(p.height) });

/** Tampak depan rak: tingkat teratas di atas, satu petak per kotak. */
function RackShape({ data, selected }: NodeProps<RackNode>) {
  const { rack, editing, dimmed, matches, onResized } = data;
  const area = rack.kind === 'area';
  const levels = useMemo(() => {
    const rows = new Map<number, Rack['bins']>();
    rack.bins.forEach(b => rows.set(b.level, [...(rows.get(b.level) || []), b]));
    return [...rows.entries()].sort((a, b) => b[0] - a[0]);
  }, [rack.bins]);
  const slots = Math.max(1, ...rack.bins.map(b => b.slot));
  return (
    <>
      <NodeResizer isVisible={editing && selected} minWidth={80} minHeight={60} onResizeEnd={(_, p) => onResized(rack.id, round(p))} />
      <div data-keep-color title={[rack.zone, rack.code, rack.description].filter(Boolean).join(' · ')} style={{
        width: '100%', height: '100%', display: 'flex', flexDirection: 'column', gap: 5, padding: 8, borderRadius: 6, overflow: 'hidden',
        background: area ? 'var(--surface-hover)' : 'var(--surface)', color: 'var(--text-main)', opacity: dimmed ? 0.3 : 1,
        border: `${selected ? 2 : 1}px ${area ? 'dashed' : 'solid'} ${selected ? 'var(--brand)' : 'var(--border-strong)'}`,
        cursor: editing ? 'grab' : 'pointer', justifyContent: area ? 'center' : undefined, textAlign: area ? 'center' : undefined,
      }}>
        <div style={{ fontSize: 12, fontWeight: 700, lineHeight: 1.25, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {rack.code}{rack.zone && <span style={{ fontWeight: 400, color: 'var(--text-sub)' }}> {rack.zone}</span>}
        </div>
        {!area && (levels.length ? (
          <div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', gap: 3 }}>
            {levels.map(([level, bins]) => (
              <div key={level} style={{ flex: 1, minHeight: 0, display: 'grid', gridTemplateColumns: `repeat(${slots}, minmax(0, 1fr))`, gap: 3 }}>
                {bins.map(b => {
                  const state = BIN_STATES[binState(b)];
                  return <div key={b.id} title={`${b.code}: ${b.items.map(i => i.name).join(', ') || state.label}`} style={{
                    gridColumn: b.slot, borderRadius: 2, background: state.background, border: state.border,
                    outline: matches?.has(b.id) ? '2px solid var(--brand)' : undefined, outlineOffset: 1,
                  }} />;
                })}
              </div>
            ))}
          </div>
        ) : <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>Belum ada kotak</div>)}
      </div>
    </>
  );
}

const nodeTypes = { rack: RackShape };

export default function WarehouseCanvas({ racks, places, editing, selectedId, matches, onSelect, onPlace }: {
  racks: Rack[]; places: Record<string, Place>; editing: boolean; selectedId: string | null; matches: Set<string> | null;
  onSelect: (id: string | null) => void; onPlace: (id: string, place: Place) => void;
}) {
  const { theme } = useTheme();
  const build = useCallback((): RackNode[] => racks.map(rack => {
    const { x, y, width, height } = places[rack.id] || rack;
    return {
      id: rack.id, type: 'rack', position: { x, y }, width, height, selected: rack.id === selectedId,
      zIndex: rack.kind === 'area' ? 0 : 1, ariaLabel: `${rack.kind === 'area' ? 'Area' : 'Rak'} ${rack.code} ${rack.zone}`,
      data: { rack, editing, matches, dimmed: !!matches && !rack.bins.some(b => matches.has(b.id)), onResized: onPlace },
    };
  }), [racks, places, editing, selectedId, matches, onPlace]);
  const [nodes, setNodes, onNodesChange] = useNodesState<RackNode>(build());
  useEffect(() => { setNodes(build()); }, [build, setNodes]);

  // Rak yang baru ditambah bisa berada di luar layar.
  const flow = useRef<Pick<ReactFlowInstance<RackNode>, 'fitView'> | null>(null);
  const count = racks.length;
  useEffect(() => {
    const timer = setTimeout(() => flow.current?.fitView({ ...FIT, duration: 300 }), 50);
    return () => clearTimeout(timer);
  }, [count]);

  const change = useCallback((changes: NodeChange<RackNode>[]) => {
    onNodesChange(changes);
    const picked = changes.find(c => c.type === 'select' && c.selected);
    if (picked?.type === 'select') onSelect(picked.id);
  }, [onNodesChange, onSelect]);

  return (
    <ReactFlow
      nodes={nodes} edges={[]} nodeTypes={nodeTypes} onNodesChange={change} onPaneClick={() => onSelect(null)}
      onNodeDragStop={(_, __, dragged) => dragged.forEach(n => onPlace(n.id, round({ ...n.position, width: n.width ?? 180, height: n.height ?? 110 })))}
      nodesDraggable={editing} nodesConnectable={false} elementsSelectable multiSelectionKeyCode={null} selectionKeyCode={null} deleteKeyCode={null}
      style={{ background: 'var(--bg-app)' }} snapToGrid snapGrid={[GRID, GRID]} fitView fitViewOptions={FIT} onInit={instance => { flow.current = instance; }} minZoom={0.2} maxZoom={2} colorMode={theme === 'dark' ? 'dark' : 'light'}
    >
      <Background variant={editing ? BackgroundVariant.Lines : BackgroundVariant.Dots} gap={GRID} color={editing ? 'var(--border)' : 'var(--border-strong)'} />
      <Controls showInteractive={false} />
    </ReactFlow>
  );
}
