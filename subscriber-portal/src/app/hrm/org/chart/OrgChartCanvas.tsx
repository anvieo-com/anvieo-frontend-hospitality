'use client';

import React, { useCallback, useEffect } from 'react';
import {
  ReactFlow,
  MiniMap,
  Controls,
  Background,
  useNodesState,
  useEdgesState,
  Handle,
  Position,
  BackgroundVariant,
  NodeProps
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import dagre from 'dagre';
import { User, Users, Briefcase } from 'lucide-react';

const dagreGraph = new dagre.graphlib.Graph();
dagreGraph.setDefaultEdgeLabel(() => ({}));

const nodeWidth = 280;
const nodeHeight = 140;

import { Save, RefreshCw } from 'lucide-react';

const getLayoutedElements = (nodes: any[], edges: any[], direction = 'TB', forceAuto = false) => {
  const isHorizontal = direction === 'LR';
  
  const hasPositions = nodes.some(n => n.data?.pos_x !== undefined && n.data?.pos_x !== null);
  
  if (!forceAuto && hasPositions) {
    const newNodes = nodes.map((node) => ({
      ...node,
      targetPosition: isHorizontal ? 'left' : 'top',
      sourcePosition: isHorizontal ? 'right' : 'bottom',
      position: {
        x: node.data?.pos_x ?? 0,
        y: node.data?.pos_y ?? 0,
      },
    }));
    return { nodes: newNodes, edges };
  }

  dagreGraph.setGraph({ rankdir: direction, nodesep: 100, ranksep: 100 });

  nodes.forEach((node) => {
    dagreGraph.setNode(node.id, { width: nodeWidth, height: nodeHeight });
  });

  edges.forEach((edge) => {
    dagreGraph.setEdge(edge.source, edge.target);
  });

  dagre.layout(dagreGraph);

  const newNodes = nodes.map((node) => {
    const nodeWithPosition = dagreGraph.node(node.id);
    const newNode = {
      ...node,
      targetPosition: isHorizontal ? 'left' : 'top',
      sourcePosition: isHorizontal ? 'right' : 'bottom',
      position: {
        x: nodeWithPosition.x - nodeWidth / 2,
        y: nodeWithPosition.y - nodeHeight / 2,
      },
    };
    return newNode;
  });

  return { nodes: newNodes, edges };
};

const OrgChartNode = ({ data }: NodeProps) => {
  const isMulti = data.employee_ids && (data.employee_ids as string[]).length > 1;
  return (
    <div className="bg-white border-2 border-indigo-200 rounded-xl shadow-sm overflow-hidden transition-all hover:border-indigo-500 hover:shadow-md cursor-pointer" style={{ padding: 4, minWidth: 280 }}>
      <Handle type="target" position={Position.Top} className="!bg-indigo-500 !w-3 !h-3" />
      
      <div style={{ background: '#eef2ff', padding: '10px 16px', borderBottom: '1px solid #e0e7ff', display: 'flex', alignItems: 'center', gap: 8, borderRadius: '8px 8px 0 0' }}>
        <div className="flex items-center gap-2">
          <Briefcase size={16} className="text-indigo-600" />
          <span className="font-semibold text-sm text-indigo-900 truncate" title={data.label as string}>
            {data.label as string}
          </span>
        </div>
      </div>
      
      <div style={{ padding: '14px 16px', display: 'flex', alignItems: 'center', gap: 12 }}>
        {data.employee_foto && !isMulti ? (
          <img src={data.employee_foto as string} alt="avatar" className="w-10 h-10 rounded-full object-cover ring-2 ring-gray-100" />
        ) : (
          <div className={`w-10 h-10 rounded-full flex items-center justify-center ring-2 ${isMulti ? 'bg-indigo-100 ring-indigo-50 text-indigo-600' : 'bg-gray-100 ring-gray-50 text-gray-400'}`}>
            {isMulti ? <Users size={20} /> : <User size={20} />}
          </div>
        )}
        <div className="flex flex-col overflow-hidden">
          <span className="text-sm font-medium text-gray-900 truncate" title={data.employee_name as string}>
            {(data.employee_name as string) || 'Vacant'}
          </span>
          <span className="text-xs text-gray-500 truncate" title={data.department as string}>
            {(data.department as string) || 'No Department'}
          </span>
        </div>
      </div>

      <Handle type="source" position={Position.Bottom} className="!bg-indigo-500 !w-3 !h-3" />
    </div>
  );
};

const nodeTypes = {
  customNode: OrgChartNode,
};

import { Panel } from '@xyflow/react';

interface OrgChartCanvasProps {
  initialNodes: any[];
  initialEdges: any[];
  onNodeClick: (node: any) => void;
  onSaveLayout?: (nodes: any[]) => void;
}

export default function OrgChartCanvas({ initialNodes, initialEdges, onNodeClick, onSaveLayout }: OrgChartCanvasProps) {
  const [nodes, setNodes, onNodesChange] = useNodesState<any>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<any>([]);

  useEffect(() => {
    const { nodes: layoutedNodes, edges: layoutedEdges } = getLayoutedElements(
      initialNodes,
      initialEdges
    );
    setNodes(layoutedNodes);
    setEdges(layoutedEdges);
  }, [initialNodes, initialEdges, setNodes, setEdges]);

  const handleNodeClick = useCallback((event: React.MouseEvent, node: any) => {
    onNodeClick(node);
  }, [onNodeClick]);

  const resetLayout = useCallback(() => {
    const { nodes: layoutedNodes, edges: layoutedEdges } = getLayoutedElements(
      nodes,
      edges,
      'TB',
      true
    );
    setNodes(layoutedNodes);
    setEdges(layoutedEdges);
  }, [nodes, edges, setNodes, setEdges]);

  return (
    <div style={{ width: '100%', height: '100%' }}>
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onNodeClick={handleNodeClick}
        nodeTypes={nodeTypes}
        fitView
        attributionPosition="bottom-right"
        className="bg-slate-50"
      >
        <Panel position="top-right" style={{ margin: '10px', display: 'flex', flexDirection: 'row', gap: '8px', zIndex: 10 }}>
          {onSaveLayout && (
            <button 
              onClick={() => onSaveLayout(nodes)} 
              style={{ 
                display: 'inline-flex', 
                alignItems: 'center', 
                gap: 8, 
                padding: '8px 14px', 
                backgroundColor: '#4f46e5', 
                color: '#ffffff', 
                border: 'none', 
                borderRadius: '6px', 
                fontSize: '13px', 
                fontWeight: 600,
                cursor: 'pointer',
                boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
              }}
            >
              <Save size={14} /> Simpan Layout
            </button>
          )}
          <button 
            onClick={resetLayout} 
            style={{ 
              display: 'inline-flex', 
              alignItems: 'center', 
              gap: 8, 
              padding: '8px 14px', 
              backgroundColor: '#ffffff', 
              color: '#374151', 
              border: '1px solid #d1d5db', 
              borderRadius: '6px', 
              fontSize: '13px', 
              fontWeight: 600,
              cursor: 'pointer',
              boxShadow: '0 1px 2px rgba(0,0,0,0.05)'
            }}
          >
            <RefreshCw size={14} /> Auto-Layout
          </button>
        </Panel>
        <Controls />
        <MiniMap zoomable pannable nodeClassName={(node) => 'bg-indigo-500'} />
        <Background variant={BackgroundVariant.Dots} gap={12} size={1} />
      </ReactFlow>
    </div>
  );
}
