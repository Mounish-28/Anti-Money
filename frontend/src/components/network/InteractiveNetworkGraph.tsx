import React, { useRef, useEffect, useState, useMemo } from 'react';
import { NetworkGraphData, GraphNode, GraphEdge } from '../../types';
import { formatCurrency, getRiskBadgeHex } from '../../utils/formatters';
import { RiskBadge } from '../common/RiskBadge';
import {
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Search,
  Filter,
  Layers,
  ShieldAlert,
  Info,
  Maximize2,
  Minimize2,
} from 'lucide-react';

interface InteractiveNetworkGraphProps {
  data: NetworkGraphData;
  onSelectNode?: (node: GraphNode | null) => void;
  onSelectEdge?: (edge: GraphEdge | null) => void;
  height?: number | string;
}

interface SimulatedNode extends GraphNode {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
}

export const InteractiveNetworkGraph: React.FC<InteractiveNetworkGraphProps> = ({
  data,
  onSelectNode,
  onSelectEdge,
  height = 650,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Viewport transform
  const [transform, setTransform] = useState<{ x: number; y: number; k: number }>({ x: 0, y: 0, k: 1 });
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [dragStart, setDragStart] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  // Interactive state
  const [selectedNode, setSelectedNode] = useState<GraphNode | null>(null);
  const [selectedEdge, setSelectedEdge] = useState<GraphEdge | null>(null);
  const [hoveredNode, setHoveredNode] = useState<GraphNode | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [minAmountFilter, setMinAmountFilter] = useState<number>(0);
  const [selectedPatternFilter, setSelectedPatternFilter] = useState<string>('ALL');
  const [onlySuspicious, setOnlySuspicious] = useState<boolean>(false);

  // Nodes simulation cache
  const [simulatedNodes, setSimulatedNodes] = useState<SimulatedNode[]>([]);

  // Filtered edges & nodes based on UI controls
  const filteredEdges = useMemo(() => {
    return (data.edges || []).filter((edge) => {
      if (edge.amount < minAmountFilter) return false;
      if (onlySuspicious && !edge.is_suspicious) return false;
      if (selectedPatternFilter !== 'ALL') {
        if (!edge.pattern || !edge.pattern.toLowerCase().includes(selectedPatternFilter.toLowerCase())) {
          return false;
        }
      }
      return true;
    });
  }, [data.edges, minAmountFilter, onlySuspicious, selectedPatternFilter]);

  const activeNodeIds = useMemo(() => {
    const ids = new Set<string>();
    filteredEdges.forEach((e) => {
      ids.add(e.source);
      ids.add(e.target);
    });
    return ids;
  }, [filteredEdges]);

  const filteredNodes = useMemo(() => {
    if (filteredEdges.length === 0 && (data.nodes || []).length > 0) {
      return data.nodes;
    }
    return (data.nodes || []).filter((n) => activeNodeIds.has(n.id) || n.is_suspicious);
  }, [data.nodes, filteredEdges, activeNodeIds]);

  // Initialize Force Simulation positions
  useEffect(() => {
    if (!filteredNodes || filteredNodes.length === 0) return;

    const width = 1000;
    const height = 700;
    const centerX = width / 2;
    const centerY = height / 2;

    const nodes: SimulatedNode[] = filteredNodes.map((n, idx) => {
      // Circular / Organic cluster distribution
      const angle = (idx / filteredNodes.length) * 2 * Math.PI;
      const dist = 140 + Math.random() * 260 + (n.is_suspicious ? -40 : 60);
      return {
        ...n,
        x: centerX + Math.cos(angle) * dist,
        y: centerY + Math.sin(angle) * dist,
        vx: 0,
        vy: 0,
        radius: n.is_suspicious ? 14 : 10 + (n.risk_score / 100) * 8,
      };
    });

    // Run 40 iterations of force relaxation
    const nodeMap = new Map<string, SimulatedNode>();
    nodes.forEach((n) => nodeMap.set(n.id, n));

    for (let iter = 0; iter < 45; iter++) {
      // Repulsion
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const dx = nodes[j].x - nodes[i].x;
          const dy = nodes[j].y - nodes[i].y;
          const dist = Math.sqrt(dx * dx + dy * dy) || 1;
          if (dist < 180) {
            const force = (180 - dist) / dist * 0.4;
            nodes[i].x -= dx * force;
            nodes[i].y -= dy * force;
            nodes[j].x += dx * force;
            nodes[j].y += dy * force;
          }
        }
      }

      // Edge Attraction
      filteredEdges.forEach((e) => {
        const u = nodeMap.get(e.source);
        const v = nodeMap.get(e.target);
        if (u && v) {
          const dx = v.x - u.x;
          const dy = v.y - u.y;
          const dist = Math.sqrt(dx * dx + dy * dy) || 1;
          const targetDist = 110;
          const force = (dist - targetDist) * 0.05;
          u.x += (dx / dist) * force;
          u.y += (dy / dist) * force;
          v.x -= (dx / dist) * force;
          v.y -= (dy / dist) * force;
        }
      });

      // Gravity towards center
      nodes.forEach((n) => {
        n.x += (centerX - n.x) * 0.01;
        n.y += (centerY - n.y) * 0.01;
      });
    }

    setSimulatedNodes(nodes);
  }, [filteredNodes, filteredEdges]);

  // Render Canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Handle high DPI
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);

    const width = rect.width;
    const height = rect.height;

    // Clear
    ctx.clearRect(0, 0, width, height);

    ctx.save();
    ctx.translate(transform.x, transform.y);
    ctx.scale(transform.k, transform.k);

    const nodePosMap = new Map<string, SimulatedNode>();
    simulatedNodes.forEach((n) => nodePosMap.set(n.id, n));

    // 1. Draw Edges
    filteredEdges.forEach((e) => {
      const u = nodePosMap.get(e.source);
      const v = nodePosMap.get(e.target);
      if (!u || !v) return;

      const isEdgeSelected = selectedEdge?.id === e.id;
      const isConnectedToSelected = selectedNode && (selectedNode.id === u.id || selectedNode.id === v.id);

      ctx.beginPath();
      ctx.moveTo(u.x, u.y);
      ctx.lineTo(v.x, v.y);

      // Stroke style
      if (e.is_suspicious || e.risk_score >= 50) {
        ctx.strokeStyle = isEdgeSelected ? '#ef4444' : 'rgba(239, 68, 68, 0.7)';
        ctx.lineWidth = isEdgeSelected ? 3.5 : 2;
        ctx.setLineDash([4, 3]);
      } else if (isConnectedToSelected) {
        ctx.strokeStyle = '#3b82f6';
        ctx.lineWidth = 2.5;
        ctx.setLineDash([]);
      } else {
        ctx.strokeStyle = 'rgba(71, 85, 105, 0.4)';
        ctx.lineWidth = Math.min(3, 1 + (e.amount / 50000));
        ctx.setLineDash([]);
      }
      ctx.stroke();

      // Arrow head for direction
      const headlen = 8;
      const angle = Math.atan2(v.y - u.y, v.x - u.x);
      // Offset from node radius
      const targetX = v.x - Math.cos(angle) * (v.radius + 3);
      const targetY = v.y - Math.sin(angle) * (v.radius + 3);

      ctx.beginPath();
      ctx.moveTo(targetX, targetY);
      ctx.lineTo(targetX - headlen * Math.cos(angle - Math.PI / 6), targetY - headlen * Math.sin(angle - Math.PI / 6));
      ctx.lineTo(targetX - headlen * Math.cos(angle + Math.PI / 6), targetY - headlen * Math.sin(angle + Math.PI / 6));
      ctx.fillStyle = ctx.strokeStyle;
      ctx.fill();

      // Edge amount label on zoom or hover
      if (transform.k > 1.2 || isEdgeSelected || isConnectedToSelected) {
        const midX = (u.x + v.x) / 2;
        const midY = (u.y + v.y) / 2;
        ctx.fillStyle = '#94a3b8';
        ctx.font = '9px JetBrains Mono, monospace';
        ctx.fillText(`$${Math.round(e.amount / 1000)}k`, midX + 4, midY - 4);
      }
    });

    // 2. Draw Nodes
    simulatedNodes.forEach((n) => {
      const isNodeSelected = selectedNode?.id === n.id;
      const isHovered = hoveredNode?.id === n.id;
      const isMatchSearch = searchQuery && n.label.toLowerCase().includes(searchQuery.toLowerCase());
      const ringColor = getRiskBadgeHex(n.risk_score);

      // Node Shadow / Glow
      if (n.is_suspicious || isNodeSelected || isMatchSearch) {
        ctx.shadowColor = ringColor;
        ctx.shadowBlur = isNodeSelected ? 18 : 10;
      } else {
        ctx.shadowBlur = 0;
      }

      // Outer ring
      ctx.beginPath();
      ctx.arc(n.x, n.y, n.radius + (isNodeSelected ? 4 : 2), 0, 2 * Math.PI);
      ctx.strokeStyle = ringColor;
      ctx.lineWidth = isNodeSelected ? 3.5 : 2;
      ctx.stroke();

      // Inner fill
      ctx.beginPath();
      ctx.arc(n.x, n.y, n.radius, 0, 2 * Math.PI);
      ctx.fillStyle = n.is_suspicious ? '#450a0a' : '#0f172a';
      ctx.fill();

      // Node labels
      ctx.shadowBlur = 0;
      ctx.fillStyle = isNodeSelected || isMatchSearch ? '#ffffff' : '#cbd5e1';
      ctx.font = `${isNodeSelected ? 'bold 11px' : '10px'} Plus Jakarta Sans, sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText(n.label.length > 16 ? n.label.substring(0, 14) + '..' : n.label, n.x, n.y + n.radius + 13);
      
      // Node Account Number
      ctx.fillStyle = '#64748b';
      ctx.font = '8px JetBrains Mono, monospace';
      ctx.fillText(n.id, n.x, n.y + n.radius + 22);
    });

    ctx.restore();
  }, [simulatedNodes, filteredEdges, transform, selectedNode, selectedEdge, hoveredNode, searchQuery]);

  // Mouse event handlers for Pan & Zoom
  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const clickX = (e.clientX - rect.left - transform.x) / transform.k;
    const clickY = (e.clientY - rect.top - transform.y) / transform.k;

    // Check if clicked a node
    let clickedNode: SimulatedNode | null = null;
    for (const node of simulatedNodes) {
      const dist = Math.hypot(node.x - clickX, node.y - clickY);
      if (dist <= node.radius + 4) {
        clickedNode = node;
        break;
      }
    }

    if (clickedNode) {
      setSelectedNode(clickedNode);
      setSelectedEdge(null);
      onSelectNode?.(clickedNode);
    } else {
      setIsDragging(true);
      setDragStart({ x: e.clientX - transform.x, y: e.clientY - transform.y });
    }
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (isDragging) {
      setTransform((prev) => ({
        ...prev,
        x: e.clientX - dragStart.x,
        y: e.clientY - dragStart.y,
      }));
    }
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const zoomFactor = e.deltaY < 0 ? 1.15 : 0.85;
    const newK = Math.max(0.3, Math.min(4.0, transform.k * zoomFactor));

    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    setTransform({
      x: mouseX - (mouseX - transform.x) * (newK / transform.k),
      y: mouseY - (mouseY - transform.y) * (newK / transform.k),
      k: newK,
    });
  };

  const handleResetZoom = () => {
    setTransform({ x: 0, y: 0, k: 1 });
    setSelectedNode(null);
    setSelectedEdge(null);
    onSelectNode?.(null);
  };

  return (
    <div ref={containerRef} className="relative rounded-2xl border border-slate-800 bg-slate-950 overflow-hidden shadow-2xl">
      {/* Control Bar Overlay */}
      <div className="absolute top-4 left-4 right-4 z-10 flex flex-wrap items-center justify-between gap-3 bg-slate-900/90 backdrop-blur-md p-3 rounded-xl border border-slate-800 shadow-xl">
        {/* Search */}
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-800/80 border border-slate-700 w-64 text-xs">
          <Search className="w-3.5 h-3.5 text-slate-400" />
          <input
            type="text"
            placeholder="Search account or entity..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="bg-transparent text-white placeholder-slate-400 focus:outline-none w-full text-xs"
          />
        </div>

        {/* Pattern Filter Selector */}
        <div className="flex items-center gap-2">
          <Layers className="w-3.5 h-3.5 text-slate-400" />
          <select
            value={selectedPatternFilter}
            onChange={(e) => setSelectedPatternFilter(e.target.value)}
            className="bg-slate-800 border border-slate-700 text-slate-200 text-xs rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-1 focus:ring-blue-500 font-medium"
          >
            <option value="ALL">All Network Topologies</option>
            <option value="Circular">Circular Loops (A→B→C→A)</option>
            <option value="Fan-In">Fan-In (Aggregation)</option>
            <option value="Fan-Out">Fan-Out (Dispersion)</option>
            <option value="Layering">Layering Chains</option>
            <option value="Structuring">Structuring / Smurfing</option>
          </select>
        </div>

        {/* Suspicious Only Toggle */}
        <button
          onClick={() => setOnlySuspicious(!onlySuspicious)}
          className={`flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg border transition-all ${
            onlySuspicious
              ? 'bg-rose-600/20 text-rose-300 border-rose-500/50 shadow-sm'
              : 'bg-slate-800/80 text-slate-300 border-slate-700 hover:bg-slate-800'
          }`}
        >
          <ShieldAlert className="w-3.5 h-3.5 text-rose-400" />
          <span>Suspicious Subgraph</span>
        </button>

        {/* Zoom Controls */}
        <div className="flex items-center gap-1 border-l border-slate-700 pl-2">
          <button
            onClick={() => setTransform((t) => ({ ...t, k: Math.min(4, t.k * 1.2) }))}
            className="p-1.5 rounded-lg bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700"
            title="Zoom In"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            onClick={() => setTransform((t) => ({ ...t, k: Math.max(0.3, t.k * 0.8) }))}
            className="p-1.5 rounded-lg bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700"
            title="Zoom Out"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <button
            onClick={handleResetZoom}
            className="p-1.5 rounded-lg bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700"
            title="Reset View"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Interactive Canvas */}
      <canvas
        ref={canvasRef}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onWheel={handleWheel}
        className="w-full cursor-grab active:cursor-grabbing block"
        style={{ height }}
      />

      {/* Node Inspector Drawer */}
      {selectedNode && (
        <div className="absolute bottom-4 left-4 z-20 w-80 bg-slate-900/95 border border-slate-800 rounded-xl p-4 shadow-2xl backdrop-blur-xl animate-in slide-in-from-bottom-5">
          <div className="flex items-start justify-between mb-3">
            <div>
              <span className="text-[10px] font-mono uppercase text-slate-400">Account Inspector</span>
              <h4 className="text-sm font-bold text-white">{selectedNode.label}</h4>
              <p className="text-xs font-mono text-blue-400">{selectedNode.id}</p>
            </div>
            <RiskBadge level={selectedNode.risk_level} score={selectedNode.risk_score} size="sm" />
          </div>

          <div className="space-y-2 text-xs border-t border-slate-800 pt-2.5 mb-3">
            <div className="flex justify-between">
              <span className="text-slate-400">Jurisdiction:</span>
              <span className="font-semibold text-slate-200">{selectedNode.country}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Current Balance:</span>
              <span className="font-mono font-bold text-slate-200">
                {formatCurrency(selectedNode.balance || 0)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Connected Transactions:</span>
              <span className="font-semibold text-slate-200">
                In: {selectedNode.details?.in_degree || 0} | Out: {selectedNode.details?.out_degree || 0}
              </span>
            </div>
          </div>

          <button
            onClick={() => setSelectedNode(null)}
            className="w-full text-center text-xs text-slate-400 hover:text-white py-1 rounded bg-slate-800/80"
          >
            Close Inspector
          </button>
        </div>
      )}

      {/* Legend & Stats Overlay */}
      <div className="absolute bottom-4 right-4 z-10 bg-slate-900/90 backdrop-blur-md p-3 rounded-xl border border-slate-800 text-[11px] text-slate-300 flex items-center gap-4">
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-rose-500"></span>
          <span>Critical / Anomaly</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span>
          <span>Medium Risk</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
          <span>Low Risk</span>
        </div>
        <span className="text-slate-400 font-mono">
          Nodes: {filteredNodes.length} | Edges: {filteredEdges.length}
        </span>
      </div>
    </div>
  );
};
