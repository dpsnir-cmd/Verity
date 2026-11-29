/**
 * frontend/src/components/EntityGraphView.tsx
 * View 4: Entity Graph (3D Force-Directed Interactive Network).
 * Features WebGL Three.js 3D spatial layout with smooth spring/damping physics,
 * 3D orbit & inertia, scroll-to-zoom, camera fly-to focus, fluid hover-to-highlight
 * lerp with directional flow particles, and Top-N / min-weight density controls.
 */

import React, { useState, useMemo } from "react";
import { GraphNode, GraphEdge } from "../types/verity";
import { CitationBadge } from "./CitationBadge";
import { EntityGraph3DCanvas, TypeStyle } from "./EntityGraph3DCanvas";
import {
  Share2,
  Search,
  X,
  Layers,
  ZoomIn,
  ZoomOut,
  Maximize2,
  SlidersHorizontal,
} from "lucide-react";

interface EntityGraphViewProps {
  nodes: GraphNode[];
  edges: GraphEdge[];
}

const TYPE_COLORS: Record<string, TypeStyle> = {
  person: {
    bg: "rgba(139, 92, 246, 0.15)",
    text: "#C4B5FD",
    border: "rgba(139, 92, 246, 0.45)",
    accent: "#8B5CF6",
  },
  org: {
    bg: "rgba(6, 182, 212, 0.15)",
    text: "#67E8F9",
    border: "rgba(6, 182, 212, 0.45)",
    accent: "#06B6D4",
  },
  place: {
    bg: "rgba(16, 185, 129, 0.15)",
    text: "#6EE7B7",
    border: "rgba(16, 185, 129, 0.45)",
    accent: "#10B981",
  },
  phone: {
    bg: "rgba(245, 158, 11, 0.15)",
    text: "#FCD34D",
    border: "rgba(245, 158, 11, 0.45)",
    accent: "#F59E0B",
  },
  amount: {
    bg: "rgba(236, 72, 153, 0.15)",
    text: "#F472B6",
    border: "rgba(236, 72, 153, 0.45)",
    accent: "#EC4899",
  },
  date: {
    bg: "rgba(59, 130, 246, 0.15)",
    text: "#93C5FD",
    border: "rgba(59, 130, 246, 0.45)",
    accent: "#3B82F6",
  },
};

export const EntityGraphView: React.FC<EntityGraphViewProps> = ({
  nodes,
  edges,
}) => {
  const [search, setSearch] = useState("");
  const [selectedType, setSelectedType] = useState<string>("all");
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  const [hoveredEdgeIdx, setHoveredEdgeIdx] = useState<number | null>(null);
  const [viewMode, setViewMode] = useState<"graph" | "cards">("graph");

  // Density controls
  const [topN, setTopN] = useState<number>(20);
  const [minWeight, setMinWeight] = useState<number>(1);

  // 3D Camera controls signals
  const [resetSignal, setResetSignal] = useState<number>(0);
  const [zoomAction, setZoomAction] = useState<{ seq: number; factor: number } | null>(null);

  // Rank nodes by total relationship weight + degree so Top-N keeps key characters
  const rankedNodes = useMemo(() => {
    const scoreMap: Record<string, number> = {};
    for (const e of edges) {
      const w = e.weight || 1;
      scoreMap[e.source] = (scoreMap[e.source] || 0) + w + 2;
      scoreMap[e.target] = (scoreMap[e.target] || 0) + w + 2;
    }
    return [...nodes].sort((a, b) => (scoreMap[b.id] || 0) - (scoreMap[a.id] || 0));
  }, [nodes, edges]);

  // Filter nodes by type, search, and Top-N cap
  const filteredNodes = useMemo(() => {
    const matching = rankedNodes.filter((n) => {
      const matchesType =
        selectedType === "all" || n.type.toLowerCase() === selectedType.toLowerCase();
      const matchesSearch =
        !search ||
        n.label.toLowerCase().includes(search.toLowerCase()) ||
        n.id.toLowerCase().includes(search.toLowerCase());
      return matchesType && matchesSearch;
    });
    return topN > 0 ? matching.slice(0, topN) : matching;
  }, [rankedNodes, selectedType, search, topN]);

  // Visible edges connecting visible nodes and meeting minWeight
  const visibleEdges = useMemo(() => {
    const visibleIds = new Set(filteredNodes.map((n) => n.id));
    return edges.filter(
      (e) =>
        visibleIds.has(e.source) &&
        visibleIds.has(e.target) &&
        (e.weight || 1) >= minWeight
    );
  }, [edges, filteredNodes, minWeight]);

  // Focus mode (hover takes precedence over click selection for transient preview)
  const focusNodeId = hoveredNodeId || selectedNodeId;
  const neighborSet = useMemo(() => {
    const set = new Set<string>();
    if (!focusNodeId) return set;
    set.add(focusNodeId);
    for (const e of visibleEdges) {
      if (e.source === focusNodeId) set.add(e.target);
      if (e.target === focusNodeId) set.add(e.source);
    }
    return set;
  }, [focusNodeId, visibleEdges]);

  const selectedNode = useMemo(() => {
    if (!selectedNodeId) return null;
    return nodes.find((n) => n.id === selectedNodeId) || null;
  }, [nodes, selectedNodeId]);

  const connectedEdges = useMemo(() => {
    if (!selectedNodeId) return [];
    return edges
      .filter((e) => e.source === selectedNodeId || e.target === selectedNodeId)
      .sort((a, b) => (b.weight || 1) - (a.weight || 1));
  }, [edges, selectedNodeId]);

  const handleZoom = (factor: number) => {
    setZoomAction((prev) => ({ seq: (prev?.seq || 0) + 1, factor }));
  };

  const handleResetView = () => {
    setResetSignal((s) => s + 1);
  };

  return (
    <div className="flex flex-col h-full bg-[#09090B]">
      {/* Top Filter, Density & Search Bar */}
      <div className="p-3.5 border-b border-white/[0.06] flex flex-wrap items-center justify-between gap-3 bg-[#09090B] shrink-0">
        <div className="flex flex-wrap items-center gap-2">
          {/* Search Input */}
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-2.5 top-2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search & focus entity..."
              className="pl-8 pr-7 py-1 bg-[#111113] border border-white/[0.08] focus:border-violet-500/50 rounded-lg text-xs text-zinc-200 placeholder:text-zinc-500 focus:outline-none w-44"
            />
            {search && (
              <button
                onClick={() => setSearch("")}
                className="absolute right-2 top-1.5 text-zinc-500 hover:text-zinc-200"
                title="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Type Filter Pills */}
          <div className="flex items-center gap-1 bg-[#111113] p-0.5 rounded-lg border border-white/[0.08] text-xs">
            {["all", "person", "place", "org", "phone"].map((type) => (
              <button
                key={type}
                onClick={() => setSelectedType(type)}
                className={`px-2 py-0.5 rounded text-xs capitalize transition cursor-pointer ${
                  selectedType === type
                    ? "bg-white/[0.1] text-white font-medium"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                {type}
              </button>
            ))}
          </div>

          {/* Density Controls: Top N Entities & Min Edge Weight */}
          <div className="flex items-center gap-2 bg-[#111113] px-2.5 py-0.5 rounded-lg border border-white/[0.08] text-[11px] text-zinc-400">
            <SlidersHorizontal className="w-3 h-3 text-violet-400" />
            <label className="flex items-center gap-1">
              <span>Top</span>
              <select
                value={topN}
                onChange={(e) => setTopN(Number(e.target.value))}
                className="bg-transparent text-zinc-200 font-mono focus:outline-none cursor-pointer"
              >
                <option value={10} className="bg-[#111113]">10</option>
                <option value={15} className="bg-[#111113]">15</option>
                <option value={20} className="bg-[#111113]">20</option>
                <option value={30} className="bg-[#111113]">30</option>
                <option value={0} className="bg-[#111113]">All</option>
              </select>
            </label>
            <span className="text-white/10">|</span>
            <label className="flex items-center gap-1">
              <span>Min Weight</span>
              <select
                value={minWeight}
                onChange={(e) => setMinWeight(Number(e.target.value))}
                className="bg-transparent text-zinc-200 font-mono focus:outline-none cursor-pointer"
              >
                <option value={1} className="bg-[#111113]">≥ 1</option>
                <option value={2} className="bg-[#111113]">≥ 2</option>
                <option value={5} className="bg-[#111113]">≥ 5</option>
                <option value={10} className="bg-[#111113]">≥ 10</option>
                <option value={25} className="bg-[#111113]">≥ 25</option>
              </select>
            </label>
          </div>
        </div>

        {/* View Mode Toggle: Interactive Graph vs Grid Cards */}
        <div className="flex items-center gap-1 bg-[#111113] p-0.5 rounded-lg border border-white/[0.08] text-xs">
          <button
            onClick={() => setViewMode("graph")}
            className={`px-2.5 py-1 rounded transition flex items-center gap-1 cursor-pointer ${
              viewMode === "graph"
                ? "bg-white/[0.1] text-white font-medium"
                : "text-zinc-400 hover:text-zinc-200"
            }`}
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>Interactive Graph</span>
          </button>
          <button
            onClick={() => setViewMode("cards")}
            className={`px-2.5 py-1 rounded transition flex items-center gap-1 cursor-pointer ${
              viewMode === "cards"
                ? "bg-white/[0.1] text-white font-medium"
                : "text-zinc-400 hover:text-zinc-200"
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Entity Directory</span>
          </button>
        </div>
      </div>

      {/* Main Graph Canvas Area */}
      <div className="flex-1 relative overflow-hidden flex">
        {viewMode === "graph" ? (
          <div className="flex-1 h-full relative overflow-hidden bg-[#09090B]">
            <EntityGraph3DCanvas
              nodes={filteredNodes}
              edges={visibleEdges}
              selectedNodeId={selectedNodeId}
              hoveredNodeId={hoveredNodeId}
              hoveredEdgeIdx={hoveredEdgeIdx}
              focusNodeId={focusNodeId}
              neighborSet={neighborSet}
              onSelectNode={setSelectedNodeId}
              onHoverNode={setHoveredNodeId}
              onHoverEdge={setHoveredEdgeIdx}
              typeColors={TYPE_COLORS}
              resetSignal={resetSignal}
              zoomAction={zoomAction}
            />

            {/* Bottom-Left Graph Stats & Hint */}
            <div className="absolute bottom-3 left-3 px-3 py-1.5 rounded-lg bg-[#111113]/90 backdrop-blur-md border border-white/[0.08] text-[11px] font-mono text-zinc-400 flex items-center gap-3 pointer-events-none">
              <span>
                {filteredNodes.length}/{nodes.length} nodes · {visibleEdges.length}/{edges.length} edges
              </span>
              <span className="text-zinc-600">•</span>
              <span className="text-zinc-500">
                Drag to orbit · Scroll to zoom · Drag spheres · Click to fly-to &amp; focus
              </span>
            </div>

            {/* Bottom-Right Zoom & Reset Controls */}
            <div className="absolute bottom-3 right-3 flex items-center gap-1 bg-[#111113]/95 backdrop-blur-md border border-white/[0.08] rounded-lg p-1 shadow-lg">
              <button
                onClick={() => handleZoom(0.78)}
                className="p-1.5 rounded text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.06] transition cursor-pointer"
                title="Zoom In"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => handleZoom(1.28)}
                className="p-1.5 rounded text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.06] transition cursor-pointer"
                title="Zoom Out"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <div className="w-px h-4 bg-white/[0.08] mx-0.5" />
              <button
                onClick={handleResetView}
                className="p-1.5 rounded text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.06] transition cursor-pointer"
                title="Reset 3D Camera & Layout"
              >
                <Maximize2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ) : (
          /* Cards Directory View */
          <div className="flex-1 overflow-y-auto p-8 max-w-4xl mx-auto w-full">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredNodes.map((n) => {
                const styling = TYPE_COLORS[n.type] || TYPE_COLORS.person;
                return (
                  <div
                    key={n.id}
                    onClick={() => setSelectedNodeId(n.id)}
                    className="p-5 rounded-xl bg-[#111113] border border-white/[0.08] hover:border-white/[0.14] cursor-pointer transition space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className="text-[10px] font-mono uppercase px-2 py-0.5 rounded border font-semibold"
                        style={{
                          backgroundColor: styling.bg,
                          color: styling.text,
                          borderColor: styling.border,
                        }}
                      >
                        {n.type}
                      </span>
                      <span className="text-[11px] font-mono text-zinc-500">#{n.id}</span>
                    </div>

                    <h4 className="text-sm font-semibold text-zinc-100">{n.label}</h4>

                    {n.citations && n.citations.length > 0 && (
                      <div className="pt-2 border-t border-white/[0.06] flex items-center gap-1.5 flex-wrap">
                        {n.citations.map((c, i) => (
                          <CitationBadge key={i} citation={c} />
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Selected Entity Inspector Slide-in Panel */}
        {selectedNode && (
          <div className="w-80 border-l border-white/[0.08] bg-[#111113] p-5 flex flex-col justify-between shrink-0 shadow-2xl overflow-y-auto">
            <div className="space-y-4">
              {/* Header */}
              <div className="flex items-start justify-between">
                <div>
                  <span
                    className="text-[10px] font-mono uppercase px-2 py-0.5 rounded border font-semibold"
                    style={{
                      backgroundColor:
                        TYPE_COLORS[selectedNode.type]?.bg || TYPE_COLORS.person.bg,
                      color:
                        TYPE_COLORS[selectedNode.type]?.text || TYPE_COLORS.person.text,
                      borderColor:
                        TYPE_COLORS[selectedNode.type]?.border || TYPE_COLORS.person.border,
                    }}
                  >
                    {selectedNode.type}
                  </span>
                  <h3 className="text-base font-semibold text-zinc-100 mt-2">
                    {selectedNode.label}
                  </h3>
                </div>
                <button
                  onClick={() => setSelectedNodeId(null)}
                  className="p-1 rounded text-zinc-500 hover:text-zinc-200 hover:bg-white/[0.04]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Connected Relationships */}
              <div className="space-y-2 pt-2 border-t border-white/[0.06]">
                <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-500">
                  Relationships ({connectedEdges.length})
                </span>
                {connectedEdges.length > 0 ? (
                  <div className="space-y-2">
                    {connectedEdges.map((edge, idx) => {
                      const isSource = edge.source === selectedNode.id;
                      const otherId = isSource ? edge.target : edge.source;
                      const otherNode = nodes.find((n) => n.id === otherId);

                      return (
                        <div
                          key={idx}
                          className="p-2.5 rounded-lg bg-[#09090B] border border-white/[0.06] text-xs space-y-1 cursor-pointer hover:border-violet-500/40 transition"
                          onClick={() => setSelectedNodeId(otherId)}
                        >
                          <div className="flex items-center justify-between text-zinc-400">
                            <span className="font-mono text-[11px] text-violet-400">
                              {edge.label}
                            </span>
                            <span className="text-[10px] text-zinc-500 font-mono">
                              {isSource ? "outgoing →" : "← incoming"}
                            </span>
                          </div>
                          <div className="text-zinc-200 font-medium">
                            {otherNode ? otherNode.label : otherId}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="text-xs text-zinc-500 italic py-1">
                    No connected relations mapped.
                  </div>
                )}
              </div>

              {/* Attached Citations */}
              <div className="space-y-2 pt-2 border-t border-white/[0.06]">
                <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-500">
                  Verbatim Citations
                </span>
                {selectedNode.citations && selectedNode.citations.length > 0 ? (
                  <div className="space-y-2">
                    {selectedNode.citations.map((c, i) => (
                      <div
                        key={i}
                        className="p-2.5 rounded-lg bg-[#09090B] border border-white/[0.06] space-y-1.5"
                      >
                        <div className="flex items-center justify-between">
                          <CitationBadge citation={c} />
                        </div>
                        <p className="text-xs text-zinc-300 italic leading-relaxed">
                          "{c.quote}"
                        </p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-xs text-zinc-500 italic">No citations attached.</div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
