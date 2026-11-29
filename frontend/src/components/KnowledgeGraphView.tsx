/**
 * frontend/src/components/KnowledgeGraphView.tsx
 * Hex-styled entity-relationship topology canvas with dot-grid background,
 * 1px hairline controls, and 3px left accent borders on node inspector cards.
 */

import React, { useState, useMemo } from "react";
import { GraphNode, GraphEdge, EntityType } from "../types/verity";
import { CitationBadge } from "./CitationBadge";
import { useEvidenceFocus } from "../context/EvidenceFocusContext";
import { Network, ZoomIn, ZoomOut, RotateCcw } from "lucide-react";

interface KnowledgeGraphViewProps {
  nodes: GraphNode[];
  edges: GraphEdge[];
}

const TYPE_BORDER_MAP: Record<EntityType, string> = {
  person: "border-l-purple-400",
  phone: "border-l-emerald-400",
  place: "border-l-sky-400",
  date: "border-l-orange-400",
  amount: "border-l-amber-400",
  org: "border-l-rose-400",
};

export const KnowledgeGraphView: React.FC<KnowledgeGraphViewProps> = ({ nodes, edges }) => {
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const { setSelectedEntity } = useEvidenceFocus();

  // Layout positions calculated deterministically in a clean circular / bipartite ring
  const positionedNodes = useMemo(() => {
    const width = 800;
    const height = 520;
    const centerX = width / 2;
    const centerY = height / 2;
    const total = nodes.length;

    return nodes.map((node, i) => {
      const isCore = node.type === "person" || node.type === "org";
      const radius = isCore ? 140 : 255;
      const angle = (i / total) * 2 * Math.PI - Math.PI / 2;

      return {
        ...node,
        x: centerX + radius * Math.cos(angle),
        y: centerY + radius * Math.sin(angle),
      };
    });
  }, [nodes]);

  const nodeMap = useMemo(() => {
    const map = new Map<string, typeof positionedNodes[0]>();
    positionedNodes.forEach((n) => map.set(n.id, n));
    return map;
  }, [positionedNodes]);

  const selectedNode = selectedNodeId ? nodeMap.get(selectedNodeId) : null;

  const connectedEdges = useMemo(() => {
    if (!selectedNodeId) return edges;
    return edges.filter((e) => e.source === selectedNodeId || e.target === selectedNodeId);
  }, [selectedNodeId, edges]);

  const handleNodeClick = (nodeId: string) => {
    const next = selectedNodeId === nodeId ? null : nodeId;
    setSelectedNodeId(next);
    setSelectedEntity(next);
  };

  return (
    <div className="flex flex-col h-full bg-[#0B0D12] bg-dot-grid relative overflow-hidden">
      {/* Graph Toolbar */}
      <div className="absolute top-3.5 left-3.5 z-10 flex items-center gap-2 bg-[#12151E]/95 backdrop-blur-xs px-3 py-1.5 rounded-lg border border-[#262B3D] text-xs shadow-subtle-cell">
        <Network className="w-3.5 h-3.5 text-indigo-400" />
        <span className="font-semibold text-slate-200">Decomposed Entity Graph</span>
        <span className="text-slate-500 font-mono text-[10px]">
          ({nodes.length} nodes · {edges.length} edges)
        </span>
      </div>

      <div className="absolute top-3.5 right-3.5 z-10 flex items-center gap-1 bg-[#12151E]/95 backdrop-blur-xs p-1 rounded-lg border border-[#262B3D] text-xs shadow-subtle-cell">
        <button
          onClick={() => setZoom((z) => Math.min(z + 0.15, 2.0))}
          className="p-1 hover:bg-[#181C27] rounded text-slate-300 hover:text-white transition"
          title="Zoom In"
        >
          <ZoomIn className="w-3.5 h-3.5" />
        </button>
        <button
          onClick={() => setZoom((z) => Math.max(z - 0.15, 0.5))}
          className="p-1 hover:bg-[#181C27] rounded text-slate-300 hover:text-white transition"
          title="Zoom Out"
        >
          <ZoomOut className="w-3.5 h-3.5" />
        </button>
        <button
          onClick={() => {
            setZoom(1);
            setSelectedNodeId(null);
          }}
          className="p-1 hover:bg-[#181C27] rounded text-slate-300 hover:text-white transition"
          title="Reset View"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* SVG Canvas with subtle grid */}
      <div className="flex-1 flex items-center justify-center overflow-hidden cursor-grab active:cursor-grabbing">
        <svg
          viewBox="0 0 800 520"
          className="w-full h-full max-h-[600px] select-none transition-transform duration-200"
          style={{ transform: `scale(${zoom})` }}
        >
          <defs>
            <marker
              id="arrow"
              viewBox="0 0 10 10"
              refX="18"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 0 L 10 5 L 0 10 z" fill="#333A52" />
            </marker>
            <marker
              id="arrow-active"
              viewBox="0 0 10 10"
              refX="18"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 0 L 10 5 L 0 10 z" fill="#6366F1" />
            </marker>
          </defs>

          {/* Render Edges */}
          {edges.map((edge, i) => {
            const s = nodeMap.get(edge.source);
            const t = nodeMap.get(edge.target);
            if (!s || !t) return null;

            const isHighlighted =
              selectedNodeId && (edge.source === selectedNodeId || edge.target === selectedNodeId);
            const isDimmed = selectedNodeId && !isHighlighted;

            return (
              <g key={`edge-${i}`} className="transition-opacity duration-200" opacity={isDimmed ? 0.15 : 1}>
                <line
                  x1={s.x}
                  y1={s.y}
                  x2={t.x}
                  y2={t.y}
                  stroke={isHighlighted ? "#6366F1" : "#262B3D"}
                  strokeWidth={isHighlighted ? 2.2 : 1.2}
                  strokeDasharray={isHighlighted ? "none" : "3 3"}
                  markerEnd={isHighlighted ? "url(#arrow-active)" : "url(#arrow)"}
                />
                {edge.label && (
                  <text
                    x={(s.x + t.x) / 2}
                    y={(s.y + t.y) / 2 - 4}
                    fill={isHighlighted ? "#818CF8" : "#58627A"}
                    fontSize="9"
                    fontFamily="JetBrains Mono, monospace"
                    textAnchor="middle"
                    className="select-none font-semibold"
                  >
                    {edge.label}
                  </text>
                )}
              </g>
            );
          })}

          {/* Render Nodes */}
          {positionedNodes.map((node) => {
            const isSelected = selectedNodeId === node.id;
            const isConnected =
              !selectedNodeId ||
              selectedNodeId === node.id ||
              edges.some(
                (e) =>
                  (e.source === selectedNodeId && e.target === node.id) ||
                  (e.target === selectedNodeId && e.source === node.id)
              );

            return (
              <g
                key={node.id}
                onClick={() => handleNodeClick(node.id)}
                className="cursor-pointer transition-all duration-150"
                opacity={isConnected ? 1 : 0.2}
              >
                {/* Glow ring if selected */}
                {isSelected && (
                  <circle
                    cx={node.x}
                    cy={node.y}
                    r={22}
                    fill="none"
                    stroke="#6366F1"
                    strokeWidth="2.5"
                    strokeOpacity="0.8"
                    className="animate-pulse"
                  />
                )}
                {/* Node circle */}
                <circle
                  cx={node.x}
                  cy={node.y}
                  r={15}
                  fill={node.color || "#64748b"}
                  stroke={isSelected ? "#FFFFFF" : "#181C27"}
                  strokeWidth={isSelected ? 2 : 1.5}
                />
                {/* Label */}
                <text
                  x={node.x}
                  y={node.y + 24}
                  fill={isSelected ? "#818CF8" : "#E2E8F0"}
                  fontSize="11"
                  fontWeight={isSelected ? "bold" : "normal"}
                  textAnchor="middle"
                  className="select-none font-sans"
                >
                  {node.label}
                </text>
                {/* Type Tag */}
                <text
                  x={node.x}
                  y={node.y + 35}
                  fill="#8A94A6"
                  fontSize="8"
                  fontFamily="JetBrains Mono, monospace"
                  textAnchor="middle"
                  className="uppercase select-none"
                >
                  {node.type}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Selected Node Details Floating Analytical Inspector Card with 3px Left Accent */}
      {selectedNode && (
        <div
          className={`absolute bottom-3.5 left-3.5 right-3.5 z-10 bg-[#181C27]/98 backdrop-blur-md p-3.5 rounded-lg border border-[#262B3D] border-l-[3px] ${
            TYPE_BORDER_MAP[selectedNode.type] || "border-l-indigo-400"
          } shadow-subtle-cell flex flex-wrap items-center justify-between gap-3`}
        >
          <div className="flex items-center gap-3">
            <div
              className="w-3.5 h-3.5 rounded-full shrink-0"
              style={{ backgroundColor: selectedNode.color }}
            />
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-xs text-slate-100">{selectedNode.label}</span>
                <span className="px-1.5 py-0.2 rounded text-[10px] font-mono uppercase bg-[#12151E] text-slate-300 border border-[#262B3D]">
                  {selectedNode.type}
                </span>
                <span className="text-[10px] font-mono text-slate-500">ID: {selectedNode.id}</span>
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5 font-mono">
                Connected to {connectedEdges.length} relation(s)
              </div>
            </div>
          </div>

          {/* Citations */}
          {selectedNode.citations && selectedNode.citations.length > 0 && (
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-mono text-slate-500 uppercase">CITATIONS:</span>
              <div className="flex flex-wrap gap-1">
                {selectedNode.citations.map((c, i) => (
                  <CitationBadge key={i} citation={c} />
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
