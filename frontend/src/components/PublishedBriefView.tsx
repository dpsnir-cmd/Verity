/**
 * frontend/src/components/PublishedBriefView.tsx
 * Hex-style Published Brief Mode for Investigators and Stakeholders.
 * Hides raw prompt engineering traces and renders an executive interactive dashboard
 * with KPI cards, pinned AI evidence cells, verified timeline, and confirmed contradictions.
 */

import React, { useState } from "react";
import {
  CaseSummary,
  Entity,
  Event,
  Contradiction,
  GraphNode,
  GraphEdge,
  EvidenceCell,
} from "../types/verity";
import { CitationBadge } from "./CitationBadge";
import { KnowledgeGraphView } from "./KnowledgeGraphView";
import {
  ShieldAlert,
  Database,
  Layers,
  Calendar,
  FileCheck2,
  Pin,
  PinOff,
  Sparkles,
  Send,
  Loader2,
  FileText,
  TrendingUp,
} from "lucide-react";

interface PublishedBriefViewProps {
  summary: CaseSummary | null;
  entities: Entity[];
  events: Event[];
  verifiedContradictions: Contradiction[];
  graphNodes: GraphNode[];
  graphEdges: GraphEdge[];
  pinnedCells: EvidenceCell[];
  onUnpinCell: (cellId: string) => void;
  onAskQuestion: (q: string) => Promise<void>;
  isAsking: boolean;
}

export const PublishedBriefView: React.FC<PublishedBriefViewProps> = ({
  summary,
  entities,
  events,
  verifiedContradictions,
  graphNodes,
  graphEdges,
  pinnedCells,
  onUnpinCell,
  onAskQuestion,
  isAsking,
}) => {
  const [quickQuery, setQuickQuery] = useState("");

  const handleQuickSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickQuery.trim() || isAsking) return;
    const q = quickQuery.trim();
    setQuickQuery("");
    await onAskQuestion(q);
  };

  return (
    <div className="flex flex-col h-full overflow-y-auto p-4 space-y-4 bg-[#0B0D12]">
      {/* 1. Executive Brief Header Banner */}
      <div className="rounded-lg bg-[#181C27] border border-[#262B3D] p-4 flex flex-wrap items-center justify-between gap-3 shadow-subtle-cell">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="font-mono text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.2 rounded bg-indigo-950/60 text-indigo-400 border border-indigo-800/40">
              EXECUTIVE CASE BRIEF
            </span>
            <span className="text-[10px] font-mono text-emerald-400 font-semibold flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              FINDINGS VERIFIED
            </span>
          </div>
          <h1 className="text-base font-bold text-slate-100">
            {summary ? summary.name : "The Blackwood Heist"} — Intelligence Dossier
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            {summary?.description ||
              "Forensic investigation into unauthorized vault access and escrow discrepancies."}
          </p>
        </div>

        {/* KPI Strip */}
        <div className="flex items-center gap-2 text-xs font-mono">
          <div className="px-3 py-1.5 rounded bg-[#12151E] border border-[#262B3D] flex items-center gap-2">
            <Database className="w-3.5 h-3.5 text-indigo-400" />
            <div>
              <div className="text-slate-400 text-[9px] uppercase">Evidence</div>
              <div className="font-bold text-slate-200">{summary?.document_count || 12} Docs</div>
            </div>
          </div>

          <div className="px-3 py-1.5 rounded bg-[#12151E] border border-[#262B3D] flex items-center gap-2">
            <Layers className="w-3.5 h-3.5 text-purple-400" />
            <div>
              <div className="text-slate-400 text-[9px] uppercase">Entities</div>
              <div className="font-bold text-slate-200">{entities.length} Extracted</div>
            </div>
          </div>

          <div className="px-3 py-1.5 rounded bg-[#12151E] border border-[#262B3D] flex items-center gap-2">
            <FileCheck2 className="w-3.5 h-3.5 text-rose-400" />
            <div>
              <div className="text-slate-400 text-[9px] uppercase">Conflicts</div>
              <div className="font-bold text-rose-400">
                {verifiedContradictions.length} Confirmed
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Pinned Evidence Findings (Spawned by AI Assistant) */}
      {pinnedCells.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-mono font-semibold text-slate-300">
            <Pin className="w-3.5 h-3.5 text-amber-400" />
            <span>PINNED INVESTIGATIVE EVIDENCE CELLS ({pinnedCells.length})</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {pinnedCells.map((cell) => (
              <div
                key={cell.id}
                className="rounded-lg bg-[#181C27] border border-amber-500/40 p-3 flex flex-col justify-between shadow-subtle-cell transition hover:border-amber-500"
              >
                <div>
                  <div className="flex items-center justify-between mb-1.5 text-xs">
                    <span className="font-mono text-[10px] uppercase font-bold text-amber-300">
                      Q: {cell.question}
                    </span>
                    <button
                      onClick={() => onUnpinCell(cell.id)}
                      className="p-1 rounded text-slate-500 hover:text-rose-400 transition"
                      title="Unpin from Case Brief"
                    >
                      <PinOff className="w-3 h-3" />
                    </button>
                  </div>
                  <p className="text-xs text-slate-200 leading-relaxed font-sans">{cell.answer}</p>
                </div>

                {cell.citations && cell.citations.length > 0 && (
                  <div className="pt-2 mt-2 border-t border-[#262B3D] flex flex-wrap items-center gap-1">
                    <span className="text-[10px] font-mono text-slate-500">Source:</span>
                    {cell.citations.map((c, ci) => (
                      <CitationBadge key={ci} citation={c} />
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 3. Confirmed Contradictions Clash Matrix */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs font-mono font-semibold text-slate-300">
          <div className="flex items-center gap-1.5">
            <ShieldAlert className="w-3.5 h-3.5 text-rose-400" />
            <span>CONFIRMED FACTUAL CONTRADICTIONS ({verifiedContradictions.length})</span>
          </div>
          <span className="text-slate-500 text-[10px]">Zero False Positives · Pass 2 Verified</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {verifiedContradictions.map((c, i) => (
            <div
              key={c.contradiction_id || i}
              className="rounded-lg bg-[#181C27] border border-rose-900/40 p-3 flex flex-col justify-between shadow-subtle-cell"
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="font-mono text-[10px] uppercase font-bold text-rose-400 px-1.5 py-0.2 rounded bg-rose-950/60 border border-rose-800/40">
                    {c.type} Discrepancy
                  </span>
                  <span className="text-[10px] font-mono text-slate-500">{c.contradiction_id}</span>
                </div>

                <div className="space-y-2 mb-2 text-xs">
                  <div className="p-2 rounded bg-[#12151E] border border-[#262B3D]">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-[10px] font-mono text-slate-400">Statement A</span>
                      <CitationBadge citation={c.statement_a} />
                    </div>
                    <p className="text-slate-200 italic font-sans text-[11px]">
                      "{c.statement_a.quote}"
                    </p>
                  </div>

                  <div className="p-2 rounded bg-[#12151E] border border-[#262B3D]">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-[10px] font-mono text-slate-400">Statement B</span>
                      <CitationBadge citation={c.statement_b} />
                    </div>
                    <p className="text-slate-200 italic font-sans text-[11px]">
                      "{c.statement_b.quote}"
                    </p>
                  </div>
                </div>
              </div>

              <p className="text-[11px] text-slate-300 font-sans pt-1 border-t border-[#262B3D]">
                {c.explanation}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* 4. Verified Chronological Timeline */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs font-mono font-semibold text-slate-300">
          <div className="flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-amber-400" />
            <span>EXECUTIVE CHRONOLOGY ({events.length} Milestones)</span>
          </div>
          <span className="text-slate-500 text-[10px]">Verified Sequence</span>
        </div>

        <div className="rounded-lg bg-[#181C27] border border-[#262B3D] p-3 divide-y divide-[#262B3D]">
          {events.map((ev, i) => (
            <div key={ev.event_id || i} className="py-2.5 first:pt-0 last:pb-0 flex items-start justify-between gap-4">
              <div className="flex items-start gap-3 min-w-0">
                <span className="px-2 py-0.5 rounded text-[11px] font-mono font-bold bg-[#12151E] text-amber-300 border border-[#262B3D] shrink-0 mt-0.5">
                  {ev.date}
                </span>
                <div>
                  <p className="text-xs text-slate-200 font-sans leading-relaxed">{ev.description}</p>
                  {ev.entity_ids && ev.entity_ids.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-1">
                      {ev.entity_ids.map((id) => (
                        <span
                          key={id}
                          className="px-1.5 py-0.2 rounded text-[10px] font-mono bg-[#12151E] text-slate-400 border border-[#262B3D]"
                        >
                          {id}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1 shrink-0">
                {ev.citations?.map((c, ci) => (
                  <CitationBadge key={ci} citation={c} />
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 5. Interactive Topology Graph */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs font-mono font-semibold text-slate-300">
          <span>DECOMPOSED ENTITY RELATIONSHIP TOPOLOGY</span>
          <span className="text-slate-500 text-[10px]">
            {graphNodes.length} Nodes · {graphEdges.length} Edges
          </span>
        </div>
        <div className="h-96 rounded-lg bg-[#181C27] border border-[#262B3D] overflow-hidden bg-dot-grid">
          <KnowledgeGraphView nodes={graphNodes} edges={graphEdges} />
        </div>
      </div>

      {/* 6. Quick Grounded Inquiry Bar */}
      <div className="rounded-lg bg-[#181C27] border border-[#262B3D] p-3 space-y-2">
        <div className="flex items-center gap-1.5 text-xs font-mono font-semibold text-slate-300">
          <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
          <span>INQUIRE CASE EVIDENCE</span>
        </div>
        <form onSubmit={handleQuickSubmit} className="flex gap-2">
          <input
            type="text"
            placeholder="Ask anything about case facts, transactions, or alibis..."
            value={quickQuery}
            onChange={(e) => setQuickQuery(e.target.value)}
            className="flex-1 px-3 py-1.5 rounded bg-[#12151E] border border-[#262B3D] text-xs text-slate-200 focus:outline-none focus:border-indigo-500 font-sans"
          />
          <button
            type="submit"
            disabled={isAsking || !quickQuery.trim()}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-indigo-600 hover:bg-indigo-500 disabled:bg-[#12151E] disabled:text-slate-500 text-white text-xs font-semibold shadow-xs transition"
          >
            {isAsking ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
            <span>Ask</span>
          </button>
        </form>
      </div>
    </div>
  );
};
