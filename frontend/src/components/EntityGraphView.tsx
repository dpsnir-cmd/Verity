/**
 * frontend/src/components/EntityGraphView.tsx
 * View 4: Entity Graph (3D Force-Directed Interactive Network).
 * Features WebGL Three.js 3D spatial layout with smooth spring/damping physics,
 * 3D orbit & inertia, scroll-to-zoom, camera fly-to focus, fluid hover-to-highlight
 * lerp with directional flow particles, and Top-N / min-weight density controls.
 */

import React, { useState, useMemo, useEffect } from "react";
import { GraphNode, GraphEdge, EntityDetailResponse } from "../types/verity";
import { fetchEntityDetail } from "../services/api";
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
  Box,
  Route,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  FileText,
  Loader2,
} from "lucide-react";

interface EntityGraphViewProps {
  nodes: GraphNode[];
  edges: GraphEdge[];
  caseId?: string;
  theme?: "dark" | "light";
}

interface PathStep {
  from: string;
  to: string;
  edge: GraphEdge;
  edgeIdx: number;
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
  caseId = "blackwood-heist",
  theme = "dark",
}) => {
  const [search, setSearch] = useState("");
  const [selectedType, setSelectedType] = useState<string>("all");
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  const [hoveredEdgeIdx, setHoveredEdgeIdx] = useState<number | null>(null);
  const [viewMode, setViewMode] = useState<"3d" | "graph" | "cards">("3d");

  // Density controls
  const [topN, setTopN] = useState<number>(20);
  const [minWeight, setMinWeight] = useState<number>(1);

  // 3D Camera controls signals
  const [resetSignal, setResetSignal] = useState<number>(0);
  const [zoomAction, setZoomAction] = useState<{ seq: number; factor: number } | null>(null);

  // Shortest-Path Relationship Finder state
  const [pathEntityA, setPathEntityA] = useState<string>("");
  const [pathEntityB, setPathEntityB] = useState<string>("");

  // Click-to-Inspect Entity Drawer state
  const [entityDetail, setEntityDetail] = useState<EntityDetailResponse | null>(null);
  const [expandedChunks, setExpandedChunks] = useState<Record<string, boolean>>({});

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

  // Fetch rich entity metadata, neighbors, and verbatim chunks when a sphere is clicked
  useEffect(() => {
    if (!selectedNodeId) return;
    let cancelled = false;
    fetchEntityDetail(caseId, selectedNodeId)
      .then((res) => {
        if (!cancelled) setEntityDetail(res);
      })
      .catch(() => {
        if (!cancelled) setEntityDetail(null);
      });
    return () => {
      cancelled = true;
    };
  }, [caseId, selectedNodeId]);

  const activeEntityDetail =
    selectedNodeId && entityDetail?.entity.id === selectedNodeId ? entityDetail : null;
  const isDetailLoading = Boolean(selectedNodeId && !activeEntityDetail);

  // BFS Shortest-Path Relationship Finder across visibleEdges
  const shortestPath = useMemo(() => {
    const empty = {
      active: false,
      found: false,
      nodeIds: new Set<string>(),
      edgeIndices: new Set<number>(),
      steps: [] as PathStep[],
    };
    if (!pathEntityA || !pathEntityB) return empty;
    if (pathEntityA === pathEntityB) {
      return {
        active: true,
        found: true,
        nodeIds: new Set<string>([pathEntityA]),
        edgeIndices: new Set<number>(),
        steps: [],
      };
    }

    const adj = new Map<string, { neighbor: string; edge: GraphEdge; edgeIdx: number }[]>();
    visibleEdges.forEach((edge, idx) => {
      if (!adj.has(edge.source)) adj.set(edge.source, []);
      if (!adj.has(edge.target)) adj.set(edge.target, []);
      adj.get(edge.source)!.push({ neighbor: edge.target, edge, edgeIdx: idx });
      adj.get(edge.target)!.push({ neighbor: edge.source, edge, edgeIdx: idx });
    });

    const queue: string[] = [pathEntityA];
    const visited = new Set<string>([pathEntityA]);
    const parent = new Map<string, { prev: string; edge: GraphEdge; edgeIdx: number }>();

    let reached = false;
    while (queue.length > 0) {
      const curr = queue.shift()!;
      if (curr === pathEntityB) {
        reached = true;
        break;
      }
      for (const next of adj.get(curr) || []) {
        if (!visited.has(next.neighbor)) {
          visited.add(next.neighbor);
          parent.set(next.neighbor, { prev: curr, edge: next.edge, edgeIdx: next.edgeIdx });
          queue.push(next.neighbor);
        }
      }
    }

    if (!reached) {
      return { ...empty, active: true, found: false };
    }

    const steps: PathStep[] = [];
    const nodeIds = new Set<string>([pathEntityA]);
    const edgeIndices = new Set<number>();
    let cur = pathEntityB;
    while (cur !== pathEntityA) {
      const p = parent.get(cur);
      if (!p) break;
      nodeIds.add(cur);
      edgeIndices.add(p.edgeIdx);
      steps.push({ from: p.prev, to: cur, edge: p.edge, edgeIdx: p.edgeIdx });
      cur = p.prev;
    }
    steps.reverse();

    return { active: true, found: true, nodeIds, edgeIndices, steps };
  }, [pathEntityA, pathEntityB, visibleEdges]);

  const sortedPathOptions = useMemo(
    () => [...filteredNodes].sort((a, b) => a.label.localeCompare(b.label)),
    [filteredNodes]
  );

  const handleZoom = (factor: number) => {
    setZoomAction((prev) => ({ seq: (prev?.seq || 0) + 1, factor }));
  };

  const handleResetView = () => {
    setResetSignal((s) => s + 1);
  };

  return (
    <div className="flex flex-col h-full bg-[#09090B]">
      {/* Top Filter, Density & Search Bar */}
      <div className="p-2.5 sm:p-3.5 border-b border-white/[0.06] flex flex-wrap items-center justify-between gap-2 sm:gap-3 bg-[#09090B] shrink-0">
        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          {/* Search Input */}
          <div className="relative flex-1 min-w-[160px] sm:flex-none">
            <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-2.5 top-2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search & focus entity..."
              className="pl-8 pr-7 py-1 bg-[#111113] border border-white/[0.08] focus:border-violet-500/50 rounded-lg text-xs text-zinc-200 placeholder:text-zinc-500 focus:outline-none w-full sm:w-44"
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
          <div className="flex flex-wrap items-center gap-1 bg-[#111113] p-0.5 rounded-lg border border-white/[0.08] text-xs">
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

        {/* View Mode Toggle: 3D Constellation vs 2D Force vs Directory */}
        <div className="flex items-center gap-1 bg-[#111113] p-0.5 rounded-lg border border-white/[0.08] text-xs">
          <button
            onClick={() => setViewMode("3d")}
            className={`px-2.5 py-1 rounded transition flex items-center gap-1 cursor-pointer ${
              viewMode === "3d"
                ? "bg-violet-600/25 text-violet-200 border border-violet-500/30 font-medium"
                : "text-zinc-400 hover:text-zinc-200"
            }`}
          >
            <Box className="w-3.5 h-3.5" />
            <span>3D Graph</span>
          </button>
          <button
            onClick={() => setViewMode("graph")}
            className={`px-2.5 py-1 rounded transition flex items-center gap-1 cursor-pointer ${
              viewMode === "graph"
                ? "bg-white/[0.1] text-white font-medium"
                : "text-zinc-400 hover:text-zinc-200"
            }`}
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>2D Graph</span>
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
            <span>Directory</span>
          </button>
        </div>
      </div>

      {/* Compact Shortest-Path "Find Connection" Bar */}
      {viewMode !== "cards" && (
        <div className="px-2.5 sm:px-3.5 py-2 border-b border-white/[0.06] bg-[#0C0C0F] flex flex-wrap items-center gap-2 shrink-0 text-xs">
          <div className="flex items-center gap-1.5 text-cyan-400 font-medium">
            <Route className="w-3.5 h-3.5" />
            <span>Find Connection</span>
          </div>
          <select
            value={pathEntityA}
            onChange={(e) => setPathEntityA(e.target.value)}
            className="bg-[#111113] border border-white/[0.08] focus:border-cyan-500/50 rounded-lg px-2 py-1 text-xs text-zinc-200 focus:outline-none flex-1 min-w-[120px] sm:flex-none sm:max-w-[190px] cursor-pointer"
          >
            <option value="">Entity A...</option>
            {sortedPathOptions.map((n) => (
              <option key={n.id} value={n.id}>
                {n.label} ({n.type})
              </option>
            ))}
          </select>
          <ArrowRight className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
          <select
            value={pathEntityB}
            onChange={(e) => setPathEntityB(e.target.value)}
            className="bg-[#111113] border border-white/[0.08] focus:border-cyan-500/50 rounded-lg px-2 py-1 text-xs text-zinc-200 focus:outline-none flex-1 min-w-[120px] sm:flex-none sm:max-w-[190px] cursor-pointer"
          >
            <option value="">Entity B...</option>
            {sortedPathOptions.map((n) => (
              <option key={n.id} value={n.id}>
                {n.label} ({n.type})
              </option>
            ))}
          </select>

          {shortestPath.active && (
            <span
              className={`px-2 py-0.5 rounded-full text-[11px] font-mono border ${
                shortestPath.found
                  ? "bg-cyan-500/10 text-cyan-300 border-cyan-500/30"
                  : "bg-amber-500/10 text-amber-300 border-amber-500/30"
              }`}
            >
              {shortestPath.found
                ? shortestPath.steps.length === 0
                  ? "Same entity"
                  : `${shortestPath.steps.length} hop${shortestPath.steps.length === 1 ? "" : "s"}`
                : "No path found"}
            </span>
          )}

          {(pathEntityA || pathEntityB) && (
            <button
              onClick={() => {
                setPathEntityA("");
                setPathEntityB("");
              }}
              className="ml-auto flex items-center gap-1 px-2 py-0.5 rounded text-[11px] text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.06] transition cursor-pointer"
              title="Clear pathfinder"
            >
              <X className="w-3 h-3" />
              <span>Clear</span>
            </button>
          )}
        </div>
      )}

      {/* Main Graph Canvas Area */}
      <div className="flex-1 relative overflow-hidden flex">
        {viewMode === "3d" ? (
          <div className="flex-1 h-full relative overflow-hidden bg-[#09090B]">
            <EntityGraph3DCanvas
              nodes={filteredNodes}
              edges={visibleEdges}
              selectedNodeId={selectedNodeId}
              hoveredNodeId={hoveredNodeId}
              hoveredEdgeIdx={hoveredEdgeIdx}
              focusNodeId={focusNodeId}
              neighborSet={neighborSet}
              pathNodeIds={shortestPath.found ? shortestPath.nodeIds : undefined}
              pathEdgeIndices={shortestPath.found ? shortestPath.edgeIndices : undefined}
              onSelectNode={setSelectedNodeId}
              onHoverNode={setHoveredNodeId}
              onHoverEdge={setHoveredEdgeIdx}
              typeColors={TYPE_COLORS}
              resetSignal={resetSignal}
              zoomAction={zoomAction}
              theme={theme}
            />

            {/* Bottom-Left 3D Stats & Hint */}
            <div className="absolute bottom-3 left-3 px-2.5 sm:px-3 py-1.5 rounded-lg bg-[#111113]/80 backdrop-blur-md border border-white/[0.08] text-[10px] sm:text-[11px] font-mono text-zinc-400 flex items-center gap-2 sm:gap-3 pointer-events-none max-w-[calc(100vw-130px)]">
              <span className="truncate">
                {filteredNodes.length}/{nodes.length} nodes · {visibleEdges.length}/{edges.length} edges
              </span>
              <span className="hidden md:inline text-zinc-600">•</span>
              <span className="hidden md:inline text-zinc-500">Orbit to rotate · Scroll to zoom · Drag spheres · Click to fly-to</span>
            </div>

            {/* Bottom-Right 3D Zoom & Reset Controls */}
            <div className="absolute bottom-3 right-3 flex items-center gap-1 bg-[#111113]/90 backdrop-blur-md border border-white/[0.08] rounded-lg p-1 shadow-lg">
              <button
                onClick={() =>
                  setZoomAction((prev) => ({ seq: (prev?.seq || 0) + 1, factor: 0.78 }))
                }
                className="p-1.5 rounded text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.06] transition cursor-pointer"
                title="Zoom In"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() =>
                  setZoomAction((prev) => ({ seq: (prev?.seq || 0) + 1, factor: 1.28 }))
                }
                className="p-1.5 rounded text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.06] transition cursor-pointer"
                title="Zoom Out"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <div className="w-px h-4 bg-white/[0.08] mx-0.5" />
              <button
                onClick={() => setResetSignal((s) => s + 1)}
                className="p-1.5 rounded text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.06] transition cursor-pointer"
                title="Reset Camera & Physics"
              >
                <Maximize2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ) : viewMode === "graph" ? (
          <div className="flex-1 h-full relative overflow-hidden bg-[#09090B]">
            <EntityGraph3DCanvas
              nodes={filteredNodes}
              edges={visibleEdges}
              selectedNodeId={selectedNodeId}
              hoveredNodeId={hoveredNodeId}
              hoveredEdgeIdx={hoveredEdgeIdx}
              focusNodeId={focusNodeId}
              neighborSet={neighborSet}
              pathNodeIds={shortestPath.found ? shortestPath.nodeIds : undefined}
              pathEdgeIndices={shortestPath.found ? shortestPath.edgeIndices : undefined}
              onSelectNode={setSelectedNodeId}
              onHoverNode={setHoveredNodeId}
              onHoverEdge={setHoveredEdgeIdx}
              typeColors={TYPE_COLORS}
              resetSignal={resetSignal}
              zoomAction={zoomAction}
              theme={theme}
            />

            {/* Bottom-Left Graph Stats & Hint */}
            <div className="absolute bottom-3 left-3 px-2.5 sm:px-3 py-1.5 rounded-lg bg-[#111113]/90 backdrop-blur-md border border-white/[0.08] text-[10px] sm:text-[11px] font-mono text-zinc-400 flex items-center gap-2 sm:gap-3 pointer-events-none max-w-[calc(100vw-130px)]">
              <span className="truncate">
                {filteredNodes.length}/{nodes.length} nodes · {visibleEdges.length}/{edges.length} edges
              </span>
              <span className="hidden md:inline text-zinc-600">•</span>
              <span className="hidden md:inline text-zinc-500">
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

        {/* Glassmorphic Entity Inspector & Shortest-Path Side Drawer (Bottom Sheet on mobile, Side Drawer on lg+) */}
        {(selectedNode || shortestPath.active) && (
          <div className="fixed inset-x-0 bottom-0 max-h-[65vh] z-30 rounded-t-2xl border-t lg:static lg:max-h-none lg:w-96 lg:rounded-none lg:border-t-0 lg:border-l border-white/[0.1] bg-[#111113]/95 lg:bg-[#111113]/82 backdrop-blur-xl p-4 sm:p-5 flex flex-col shrink-0 shadow-2xl overflow-y-auto space-y-5">
            {/* Shortest-Path Connection Chain */}
            {shortestPath.active && (
              <div className="p-3.5 rounded-xl bg-[#09090B]/80 border border-cyan-500/30 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-cyan-300">
                    <Route className="w-3.5 h-3.5" />
                    <span>Connection Chain</span>
                  </div>
                  <button
                    onClick={() => {
                      setPathEntityA("");
                      setPathEntityB("");
                    }}
                    className="p-1 rounded text-zinc-500 hover:text-zinc-200 hover:bg-white/[0.06] cursor-pointer"
                    title="Close path"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                {shortestPath.found ? (
                  shortestPath.steps.length === 0 ? (
                    <p className="text-xs text-zinc-400">
                      Both selections point to <span className="text-zinc-200 font-medium">{pathEntityA}</span>.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {shortestPath.steps.map((step, idx) => (
                        <div
                          key={`${step.from}-${step.to}-${idx}`}
                          className="p-2 rounded-lg bg-[#111113]/90 border border-white/[0.06] text-xs space-y-1"
                        >
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <button
                              onClick={() => setSelectedNodeId(step.from)}
                              className="px-1.5 py-0.5 rounded bg-cyan-500/15 text-cyan-200 hover:bg-cyan-500/25 font-medium transition cursor-pointer"
                            >
                              {step.from}
                            </button>
                            <ArrowRight className="w-3 h-3 text-zinc-500 shrink-0" />
                            <button
                              onClick={() => setSelectedNodeId(step.to)}
                              className="px-1.5 py-0.5 rounded bg-cyan-500/15 text-cyan-200 hover:bg-cyan-500/25 font-medium transition cursor-pointer"
                            >
                              {step.to}
                            </button>
                          </div>
                          <div className="flex items-center justify-between text-[10px] font-mono text-zinc-400">
                            <span className="text-violet-300">{step.edge.label || "linked"}</span>
                            <span>w:{step.edge.weight || 1}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )
                ) : (
                  <p className="text-xs text-amber-300/90">
                    No connecting path found between{" "}
                    <span className="font-medium">{pathEntityA}</span> and{" "}
                    <span className="font-medium">{pathEntityB}</span> under current filters.
                  </p>
                )}
              </div>
            )}

            {/* Selected Entity Summary, Neighbor Chips & Verbatim Source Quotes */}
            {selectedNode && (
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-2">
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
                    <p className="text-[11px] font-mono text-zinc-400 mt-0.5">
                      {activeEntityDetail
                        ? `${activeEntityDetail.neighbors.length} connections · ${activeEntityDetail.chunks.length} source chunks`
                        : `${connectedEdges.length} connections · ${selectedNode.citations?.length || 0} citations`}
                    </p>
                  </div>
                  <button
                    onClick={() => setSelectedNodeId(null)}
                    className="p-1 rounded text-zinc-500 hover:text-zinc-200 hover:bg-white/[0.06] cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Clickable Neighbor Chips (fly camera to neighbor) */}
                <div className="space-y-2 pt-2 border-t border-white/[0.08]">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-400">
                      Connected Neighbors
                    </span>
                    {isDetailLoading && <Loader2 className="w-3 h-3 text-violet-400 animate-spin" />}
                  </div>

                  {(() => {
                    const neighborChips = activeEntityDetail
                      ? activeEntityDetail.neighbors
                      : connectedEdges.map((edge) => {
                          const otherId =
                            edge.source === selectedNode.id ? edge.target : edge.source;
                          const otherNode = nodes.find((n) => n.id === otherId);
                          return {
                            id: otherId,
                            label: otherNode ? otherNode.label : otherId,
                            type: otherNode?.type || "person",
                            color: otherNode?.color || "#8B5CF6",
                            relation: edge.relation || edge.label,
                            edge_label: edge.label,
                            weight: edge.weight || 1,
                          };
                        });

                    if (neighborChips.length === 0) {
                      return (
                        <div className="text-xs text-zinc-500 italic py-1">
                          No connected relations mapped.
                        </div>
                      );
                    }

                    return (
                      <div className="flex flex-wrap gap-1.5">
                        {neighborChips.map((nb) => {
                          const styling = TYPE_COLORS[nb.type] || TYPE_COLORS.person;
                          return (
                            <button
                              key={nb.id}
                              onClick={() => setSelectedNodeId(nb.id)}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#09090B]/85 border border-white/[0.08] hover:border-violet-400/50 hover:bg-violet-500/10 text-xs text-zinc-200 transition cursor-pointer"
                              title={`${nb.edge_label} (weight: ${nb.weight}) — Click to fly camera`}
                            >
                              <span
                                className="w-1.5 h-1.5 rounded-full shrink-0"
                                style={{ backgroundColor: styling.accent }}
                              />
                              <span className="font-medium truncate max-w-[145px]">
                                {nb.label}
                              </span>
                              <span className="text-[10px] font-mono text-zinc-400">
                                {nb.weight}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    );
                  })()}
                </div>

                {/* Expandable Verbatim Source Quotes & Chunks */}
                <div className="space-y-2 pt-2 border-t border-white/[0.08]">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-400">
                    Verbatim Source Quotes
                  </span>

                  {activeEntityDetail && activeEntityDetail.chunks.length > 0 ? (
                    <div className="space-y-2">
                      {activeEntityDetail.chunks.map((ch) => {
                        const isExpanded = Boolean(expandedChunks[ch.chunk_id]);
                        const preview =
                          ch.text.length > 160 && !isExpanded
                            ? `${ch.text.slice(0, 160)}…`
                            : ch.text;

                        return (
                          <div
                            key={ch.chunk_id}
                            className="p-2.5 rounded-lg bg-[#09090B]/85 border border-white/[0.08] space-y-1.5"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <CitationBadge
                                citation={{
                                  doc_id: ch.doc_id,
                                  page: ch.page,
                                  quote: ch.text.slice(0, 120),
                                }}
                              />
                              <button
                                onClick={() =>
                                  setExpandedChunks((prev) => ({
                                    ...prev,
                                    [ch.chunk_id]: !isExpanded,
                                  }))
                                }
                                className="inline-flex items-center gap-1 text-[10px] font-mono text-zinc-400 hover:text-zinc-100 cursor-pointer"
                              >
                                <FileText className="w-3 h-3" />
                                <span>{isExpanded ? "Collapse" : "Expand"}</span>
                                {isExpanded ? (
                                  <ChevronUp className="w-3 h-3" />
                                ) : (
                                  <ChevronDown className="w-3 h-3" />
                                )}
                              </button>
                            </div>
                            <p className="text-xs text-zinc-300 leading-relaxed whitespace-pre-wrap">
                              {preview}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  ) : selectedNode.citations && selectedNode.citations.length > 0 ? (
                    <div className="space-y-2">
                      {selectedNode.citations.map((c, i) => {
                        const citKey = `cit-${i}`;
                        const isExpanded = Boolean(expandedChunks[citKey]);
                        const preview =
                          c.quote.length > 140 && !isExpanded
                            ? `${c.quote.slice(0, 140)}…`
                            : c.quote;
                        return (
                          <div
                            key={i}
                            className="p-2.5 rounded-lg bg-[#09090B]/85 border border-white/[0.08] space-y-1.5"
                          >
                            <div className="flex items-center justify-between">
                              <CitationBadge citation={c} />
                              {c.quote.length > 140 && (
                                <button
                                  onClick={() =>
                                    setExpandedChunks((prev) => ({
                                      ...prev,
                                      [citKey]: !isExpanded,
                                    }))
                                  }
                                  className="text-[10px] font-mono text-zinc-400 hover:text-zinc-100 cursor-pointer"
                                >
                                  {isExpanded ? "Collapse" : "Expand"}
                                </button>
                              )}
                            </div>
                            <p className="text-xs text-zinc-300 italic leading-relaxed">
                              "{preview}"
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="text-xs text-zinc-500 italic">No verbatim quotes found.</div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
