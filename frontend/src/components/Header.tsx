/**
 * frontend/src/components/Header.tsx
 * Hex-style 48px Header with Dual-Mode Workspace Toggle:
 * [ 📓 Audit Notebook (For Engineers/Grading) | 📊 Published Brief (Executive Dashboard) ]
 */

import React from "react";
import { CaseSummary, CaseItem, WorkspaceMode } from "../types/verity";
import {
  Shield,
  Play,
  RotateCw,
  FileCheck2,
  Database,
  Layers,
  FileDown,
  Upload,
  BookOpen,
  TrendingUp,
  BookMarked,
  LayoutDashboard,
} from "lucide-react";

interface HeaderProps {
  summary: CaseSummary | null;
  cases: CaseItem[];
  activeCaseId: string;
  onSelectCase: (caseId: string) => void;
  workspaceMode: WorkspaceMode;
  onToggleWorkspaceMode: (mode: WorkspaceMode) => void;
  activePromptVersion: "v1" | "v2" | "v3";
  onSelectPromptVersion: (ver: "v1" | "v2" | "v3") => void;
  onOpenUpload: () => void;
  onLoadSample: () => void;
  isRunning: boolean;
  onRunPipeline: () => void;
  onExportDossier: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  summary,
  cases,
  activeCaseId,
  onSelectCase,
  workspaceMode,
  onToggleWorkspaceMode,
  activePromptVersion,
  onSelectPromptVersion,
  onOpenUpload,
  onLoadSample,
  isRunning,
  onRunPipeline,
  onExportDossier,
}) => {
  return (
    <header className="h-12 border-b border-[#262B3D] bg-[#12151E] px-3.5 flex items-center justify-between shrink-0 z-30 select-none">
      {/* Left: Branding & Dual-Mode Toggle */}
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded bg-indigo-600/20 border border-indigo-500/40 flex items-center justify-center">
            <Shield className="w-3.5 h-3.5 text-indigo-400" />
          </div>
          <span className="font-mono font-bold text-xs tracking-wider text-slate-100 uppercase">
            VERITY
          </span>
        </div>

        <div className="h-4 w-px bg-[#262B3D]" />

        {/* PROMINENT HEX-STYLE DUAL-MODE WORKSPACE SWITCH */}
        <div className="flex items-center bg-[#0B0D12] p-0.5 rounded border border-[#262B3D]">
          <button
            onClick={() => onToggleWorkspaceMode("notebook")}
            title="Inspect 7-stage runnable pipeline cells, raw Chain-of-Thought, and Pass 1/2 verification"
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-semibold transition-all ${
              workspaceMode === "notebook"
                ? "bg-indigo-600 text-white shadow-xs"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <BookMarked className="w-3.5 h-3.5" />
            <span>Audit Notebook</span>
          </button>
          <button
            onClick={() => onToggleWorkspaceMode("brief")}
            title="Switch to executive interactive dashboard view for stakeholders & investigators"
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-semibold transition-all ${
              workspaceMode === "brief"
                ? "bg-indigo-600 text-white shadow-xs"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <LayoutDashboard className="w-3.5 h-3.5" />
            <span>Published Brief</span>
          </button>
        </div>

        <div className="hidden lg:block h-4 w-px bg-[#262B3D]" />

        {/* Dynamic Case Selector */}
        <div className="hidden sm:flex items-center gap-1.5 text-xs">
          <span className="text-slate-500 font-mono text-[10px] uppercase">Case:</span>
          <select
            value={activeCaseId}
            onChange={(e) => onSelectCase(e.target.value)}
            className="px-2 py-0.5 rounded bg-[#181C27] hover:bg-[#1F2433] text-slate-200 font-medium border border-[#262B3D] hover:border-slate-600 text-xs focus:outline-none focus:border-indigo-500 cursor-pointer font-sans"
          >
            {cases.length === 0 ? (
              <option value="blackwood-heist">The Blackwood Heist</option>
            ) : (
              cases.map((c) => (
                <option key={c.case_id} value={c.case_id}>
                  {c.name}
                </option>
              ))
            )}
          </select>
        </div>
      </div>

      {/* Center/Right: Monospace KPI Badges, Segmented Model Toggle & Actions */}
      <div className="flex items-center gap-2">
        {/* Segmented Model Prompt Version Pill */}
        <div className="hidden md:flex items-center bg-[#0B0D12] p-0.5 rounded border border-[#262B3D]">
          <span className="px-1.5 text-[10px] font-mono text-slate-500 uppercase">Model:</span>
          {(["v1", "v2", "v3"] as const).map((v) => {
            const isActive = activePromptVersion === v;
            return (
              <button
                key={v}
                onClick={() => onSelectPromptVersion(v)}
                title={`Switch extraction prompt to ${v.toUpperCase()}`}
                className={`px-2 py-0.5 rounded text-[10px] font-mono font-semibold transition-all ${
                  isActive
                    ? "bg-indigo-600 text-white shadow-xs"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                {v}
              </button>
            );
          })}
        </div>

        {/* Monospace KPI Recall Metric Badge */}
        <div className="hidden xl:flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#181C27] border border-[#262B3D] text-[11px] font-mono">
          <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
          <span className="text-slate-400">Recall:</span>
          <span className="text-rose-400 line-through opacity-70">24%</span>
          <span className="text-slate-500">&rarr;</span>
          <span className="text-emerald-400 font-bold">100%</span>
        </div>

        {/* Compact Counters */}
        {summary && (
          <div className="hidden 2xl:flex items-center gap-2 px-2.5 py-1 rounded bg-[#181C27] border border-[#262B3D] text-[11px] font-mono">
            <span className="text-slate-300 flex items-center gap-1">
              <Database className="w-3 h-3 text-indigo-400" />
              {summary.document_count}d
            </span>
            <span className="text-slate-600">·</span>
            <span className="text-slate-300 flex items-center gap-1">
              <Layers className="w-3 h-3 text-purple-400" />
              {summary.entity_count}e
            </span>
            <span className="text-slate-600">·</span>
            <span className="text-rose-400 font-semibold flex items-center gap-1">
              <FileCheck2 className="w-3 h-3" />
              {summary.verified_contradictions} clashes
            </span>
          </div>
        )}

        {/* Upload PDFs Button */}
        <button
          onClick={onOpenUpload}
          title="Upload real forensic PDF documents"
          className="flex items-center gap-1 px-2.5 py-1 rounded text-xs font-medium text-slate-200 bg-[#181C27] hover:bg-[#1F2433] border border-[#262B3D] hover:border-slate-600 transition"
        >
          <Upload className="w-3 h-3 text-indigo-400" />
          <span>Upload</span>
        </button>

        {/* Load Sample Button */}
        <button
          onClick={onLoadSample}
          title="Load Blackwood Heist benchmark dataset"
          className="hidden sm:flex items-center gap-1 px-2.5 py-1 rounded text-xs font-medium text-slate-300 bg-[#181C27] hover:bg-[#1F2433] border border-[#262B3D] hover:border-slate-600 transition"
        >
          <BookOpen className="w-3 h-3 text-amber-400" />
          <span>Sample</span>
        </button>

        {/* Export Dossier */}
        <button
          onClick={onExportDossier}
          title="Export markdown dossier"
          className="hidden md:flex items-center gap-1 px-2.5 py-1 rounded text-xs font-medium text-slate-300 bg-[#181C27] hover:bg-[#1F2433] border border-[#262B3D] hover:border-slate-600 transition"
        >
          <FileDown className="w-3 h-3" />
          <span>Dossier</span>
        </button>

        {/* Run Pipeline Button */}
        <button
          onClick={onRunPipeline}
          disabled={isRunning}
          className={`flex items-center gap-1.5 px-3 py-1 rounded text-xs font-semibold shadow-xs transition ${
            isRunning
              ? "bg-[#181C27] text-slate-500 border border-[#262B3D] cursor-not-allowed"
              : "bg-indigo-600 hover:bg-indigo-500 text-white shadow-indigo-600/20 active:translate-y-0.5 border border-indigo-500/50"
          }`}
        >
          {isRunning ? (
            <>
              <RotateCw className="w-3 h-3 animate-spin" />
              <span className="font-mono text-[11px]">Running...</span>
            </>
          ) : (
            <>
              <Play className="w-3 h-3 fill-current" />
              <span>Run Flow</span>
            </>
          )}
        </button>
      </div>
    </header>
  );
};
