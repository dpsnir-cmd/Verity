/**
 * frontend/src/components/CenterPane.tsx
 * Multi-tab forensic workspace supporting Dual-Mode Architecture:
 * - "notebook": Live 7-stage sequential runnable cells (with deep-dive tab options)
 * - "brief": Executive interactive dashboard for stakeholders and investigators
 */

import React from "react";
import { TimelineView } from "./TimelineView";
import { ContradictionsView } from "./ContradictionsView";
import { KnowledgeGraphView } from "./KnowledgeGraphView";
import { EvaluationBenchmarkView } from "./EvaluationBenchmarkView";
import { NotebookAuditView } from "./NotebookAuditView";
import { PublishedBriefView } from "./PublishedBriefView";
import {
  Event,
  Contradiction,
  GraphNode,
  GraphEdge,
  CaseSummary,
  Entity,
  WorkspaceMode,
  EvidenceCell,
  StageExecutionInfo,
} from "../types/verity";
import { Calendar, FileDiff, Network, Award, BookMarked, Layers } from "lucide-react";

export type WorkspaceTab = "all-cells" | "timeline" | "contradictions" | "graph" | "evaluation";

interface CenterPaneProps {
  workspaceMode: WorkspaceMode;
  activeTab: WorkspaceTab;
  onTabChange: (tab: WorkspaceTab) => void;
  summary: CaseSummary | null;
  entities: Entity[];
  events: Event[];
  cotReasoning: string;
  verifiedContradictions: Contradiction[];
  prunedCandidates: Contradiction[];
  graphNodes: GraphNode[];
  graphEdges: GraphEdge[];
  activePromptVersion: "v1" | "v2" | "v3";
  onSelectPromptVersion: (v: "v1" | "v2" | "v3") => void;
  stageStatus: Record<number, StageExecutionInfo>;
  onRerunStage: (stage: number) => Promise<void>;
  evidenceCells: EvidenceCell[];
  onTogglePinCell: (cellId: string) => void;
  onDeleteCell: (cellId: string) => void;
  onFilterGraphByEntities: (entityIds: string[]) => void;
  onAskQuestion: (q: string) => Promise<any>;
  isAsking: boolean;
}

export const CenterPane: React.FC<CenterPaneProps> = ({
  workspaceMode,
  activeTab,
  onTabChange,
  summary,
  entities,
  events,
  cotReasoning,
  verifiedContradictions,
  prunedCandidates,
  graphNodes,
  graphEdges,
  activePromptVersion,
  onSelectPromptVersion,
  stageStatus,
  onRerunStage,
  evidenceCells,
  onTogglePinCell,
  onDeleteCell,
  onFilterGraphByEntities,
  onAskQuestion,
  isAsking,
}) => {
  // If in Published Brief Mode, render the executive dashboard directly
  if (workspaceMode === "brief") {
    return (
      <div className="flex-1 flex flex-col h-full bg-[#0B0D12] overflow-hidden min-w-[420px]">
        <PublishedBriefView
          summary={summary}
          entities={entities}
          events={events}
          verifiedContradictions={verifiedContradictions}
          graphNodes={graphNodes}
          graphEdges={graphEdges}
          pinnedCells={evidenceCells.filter((c) => c.isPinned)}
          onUnpinCell={onTogglePinCell}
          onAskQuestion={onAskQuestion}
          isAsking={isAsking}
        />
      </div>
    );
  }

  // Notebook Audit Mode
  return (
    <div className="flex-1 flex flex-col h-full bg-[#0B0D12] overflow-hidden min-w-[420px]">
      {/* Top Tab Bar for Notebook View */}
      <div className="h-10 border-b border-[#262B3D] bg-[#12151E] px-3.5 flex items-center justify-between shrink-0 select-none">
        <div className="flex items-center gap-1">
          {/* All 7 Cells (Stream) */}
          <button
            onClick={() => onTabChange("all-cells")}
            className={`flex items-center gap-1.5 px-3 py-1 rounded text-xs font-semibold transition ${
              activeTab === "all-cells"
                ? "bg-[#181C27] text-indigo-400 border border-[#262B3D] shadow-xs"
                : "text-slate-400 hover:text-slate-200 hover:bg-[#181C27]/60"
            }`}
          >
            <BookMarked className="w-3.5 h-3.5" />
            <span>7-Stage Pipeline Stream</span>
          </button>

          <div className="h-3 w-px bg-[#262B3D] mx-1" />

          {/* Timeline Tab */}
          <button
            onClick={() => onTabChange("timeline")}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-semibold transition ${
              activeTab === "timeline"
                ? "bg-[#181C27] text-amber-400 border border-[#262B3D] shadow-xs"
                : "text-slate-400 hover:text-slate-200 hover:bg-[#181C27]/60"
            }`}
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>Timeline</span>
            <span className="px-1.5 py-0.2 rounded text-[10px] font-mono bg-[#0B0D12] text-slate-400 border border-[#262B3D]">
              {events.length}
            </span>
          </button>

          {/* Contradictions Tab */}
          <button
            onClick={() => onTabChange("contradictions")}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-semibold transition ${
              activeTab === "contradictions"
                ? "bg-[#181C27] text-rose-400 border border-[#262B3D] shadow-xs"
                : "text-slate-400 hover:text-slate-200 hover:bg-[#181C27]/60"
            }`}
          >
            <FileDiff className="w-3.5 h-3.5" />
            <span>Contradictions</span>
            <span className="px-1.5 py-0.2 rounded text-[10px] font-mono bg-rose-950/60 text-rose-400 border border-rose-900/60 font-bold">
              {verifiedContradictions.length}
            </span>
          </button>

          {/* Knowledge Graph Tab */}
          <button
            onClick={() => onTabChange("graph")}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-semibold transition ${
              activeTab === "graph"
                ? "bg-[#181C27] text-purple-400 border border-[#262B3D] shadow-xs"
                : "text-slate-400 hover:text-slate-200 hover:bg-[#181C27]/60"
            }`}
          >
            <Network className="w-3.5 h-3.5" />
            <span>Topology Graph</span>
          </button>

          {/* Prompt Ablation Tab */}
          <button
            onClick={() => onTabChange("evaluation")}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-semibold transition ${
              activeTab === "evaluation"
                ? "bg-[#181C27] text-emerald-400 border border-[#262B3D] shadow-xs"
                : "text-slate-400 hover:text-slate-200 hover:bg-[#181C27]/60"
            }`}
          >
            <Award className="w-3.5 h-3.5" />
            <span>Prompt Benchmark</span>
          </button>
        </div>

        <span className="text-[10px] font-mono text-slate-500 uppercase">
          Notebook Stream Mode
        </span>
      </div>

      {/* Content Body */}
      <div className="flex-1 overflow-hidden relative">
        {activeTab === "all-cells" && (
          <NotebookAuditView
            summary={summary}
            entities={entities}
            events={events}
            cotReasoning={cotReasoning}
            verifiedContradictions={verifiedContradictions}
            prunedCandidates={prunedCandidates}
            graphNodes={graphNodes}
            graphEdges={graphEdges}
            activePromptVersion={activePromptVersion}
            onSelectPromptVersion={onSelectPromptVersion}
            stageStatus={stageStatus}
            onRerunStage={onRerunStage}
            evidenceCells={evidenceCells}
            onTogglePinCell={onTogglePinCell}
            onDeleteCell={onDeleteCell}
            onFilterGraphByEntities={onFilterGraphByEntities}
            onAskQuestion={onAskQuestion}
            isAsking={isAsking}
          />
        )}
        {activeTab === "timeline" && (
          <TimelineView events={events} cotReasoning={cotReasoning} />
        )}
        {activeTab === "contradictions" && (
          <ContradictionsView
            verifiedContradictions={verifiedContradictions}
            prunedCandidates={prunedCandidates}
          />
        )}
        {activeTab === "graph" && (
          <KnowledgeGraphView nodes={graphNodes} edges={graphEdges} />
        )}
        {activeTab === "evaluation" && (
          <EvaluationBenchmarkView summary={summary} />
        )}
      </div>
    </div>
  );
};
