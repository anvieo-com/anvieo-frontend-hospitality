'use client';

import React, { useMemo } from 'react';
import { Background, BackgroundVariant, Controls, Handle, Position, ReactFlow, type Node, type NodeProps, type Edge, type SmoothStepPathOptions } from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { Briefcase, Building2, Hotel } from 'lucide-react';
import styles from './org-chart.module.css';
import { cardHeight, cardWidth, layoutOrgTree, type OrgView, type TreeNode } from './orgTree';

type CardNode = Node<{ item: TreeNode; clickable: boolean }, 'card'>;

const ICONS = { root: Hotel, department: Building2, position: Briefcase };
const NAMES_SHOWN = 4;

const OrgCard = ({ data: { item, clickable } }: NodeProps<CardNode>) => {
  const Icon = ICONS[item.kind];
  const people = item.people || [];
  const names = people.length > NAMES_SHOWN ? [...people.slice(0, NAMES_SHOWN - 1), `+${people.length - NAMES_SHOWN + 1} lainnya`] : people;
  return (
    <div className={`${styles.card} ${styles[item.kind]}`} title={people.join(', ') || undefined}
      style={{ width: cardWidth(item), height: cardHeight(item), cursor: clickable ? 'pointer' : 'default' }}>
      <Handle id="top" type="target" position={Position.Top} className={styles.handle} />
      <Handle id="left" type="target" position={Position.Left} className={styles.handle} />
      <div className={styles.cardTitle}><Icon size={14} /><span>{item.title}</span></div>
      {item.subtitle && <div className={styles.cardSub}>{item.subtitle}</div>}
      {item.note && <div className={styles.cardNote}>{item.note}</div>}
      {item.kind === 'position' && (
        <div className={styles.cardPeople}>
          {names.length ? names.map((name, i) => <span key={i}>{name}</span>) : <em>Belum terisi</em>}
        </div>
      )}
      <Handle id="bottom" type="source" position={Position.Bottom} className={styles.handle} />
      <Handle id="stack" type="source" position={Position.Bottom} className={styles.handle} style={{ left: 8 }} />
    </div>
  );
};

const nodeTypes = { card: OrgCard };

interface OrgChartCanvasProps {
  tree: TreeNode;
  view: OrgView;
  canOpen: (item: TreeNode) => boolean;
  onOpen: (item: TreeNode) => void;
}

export default function OrgChartCanvas({ tree, view, canOpen, onOpen }: OrgChartCanvasProps) {
  const { nodes, edges } = useMemo(() => {
    const layout = layoutOrgTree(tree, view);
    return {
      nodes: layout.nodes.map(({ node, x, y }): CardNode => ({
        id: node.id, type: 'card', position: { x, y }, data: { item: node, clickable: canOpen(node) },
      })),
      edges: layout.edges.map(({ source, target, side }): Edge & { pathOptions: SmoothStepPathOptions } => ({
        id: `${source}-${target}`, source, target, type: 'smoothstep', pathOptions: { offset: 8, borderRadius: 6 },
        sourceHandle: side ? 'stack' : 'bottom', targetHandle: side ? 'left' : 'top',
        style: { stroke: 'var(--text-faint)', strokeWidth: 1.5 },
      })),
    };
  }, [tree, view, canOpen]);

  return (
    <ReactFlow
      key={`${view}-${nodes.map((n) => n.id).join()}`}
      nodes={nodes}
      edges={edges}
      nodeTypes={nodeTypes}
      nodesDraggable={false}
      nodesConnectable={false}
      onNodeClick={(_, node) => { if (node.data.clickable) onOpen(node.data.item); }}
      fitView
      fitViewOptions={{ padding: 0.08, maxZoom: 1 }}
      minZoom={0.1}
      className={styles.canvas}
    >
      <Controls showInteractive={false} />
      <Background variant={BackgroundVariant.Dots} gap={14} size={1} color="var(--border)" />
    </ReactFlow>
  );
}
