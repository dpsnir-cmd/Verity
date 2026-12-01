/**
 * frontend/src/components/Sidebar.tsx
 * Slim Left Sidebar (240px fixed width, #09090B, right border rgba(255,255,255,0.06)).
 * Minimalist Midnight (Linear/Raycast aesthetic).
 */

import React from "react";
import {
  Sparkles,
  Scale,
  Clock,
  Share2,
  Sliders,
  Plus,
  FileText,
  RotateCcw,
  Shield,
  ChevronDown,
  X,
} from "lucide-react";
import { CaseItem, CaseSummary } from "../types/verity";
import { useEvidenceFocus } from "../context/EvidenceFocusContext";

export type NavView =
  | "investigate"
  | "contradictions"
  | "timeline"
  | "graph"
  | "evaluation";

interface SidebarProps {
  activeView: NavView;
  setActiveView: (view: NavView) => void;
  cases: CaseItem[];
  activeCaseId: string;
  onSelectCase: (caseId: string) => void;
  onOpenUpload: () => void;
  onLoadSample: () => void;
  summary: CaseSummary | null;
  verifiedContradictionsCount: number;
  eventsCount: number;
  entitiesCount: number;
  isMobileOpen?: boolean;
  onCloseMobile?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeView,
  setActiveView,
  cases,
  activeCaseId,
  onSelectCase,
  onOpenUpload,
  onLoadSample,
  summary,
  verifiedContradictionsCount,
  eventsCount,
  entitiesCount,
  isMobileOpen = false,
  onCloseMobile,
}) => {
  const { openDrawer } = useEvidenceFocus();

  const navItems = [
    {
      id: "investigate" as NavView,
      label: "Ask & Investigate",
      icon: Sparkles,
      count: null,
    },
    {
      id: "contradictions" as NavView,
      label: "Contradictions",
      icon: Scale,
      count: verifiedContradictionsCount,
    },
    {
      id: "timeline" as NavView,
      label: "Timeline",
      icon: Clock,
      count: eventsCount,
    },
    {
      id: "graph" as NavView,
      label: "Entity Graph",
      icon: Share2,
      count: entitiesCount,
    },
    {
      id: "evaluation" as NavView,
      label: "Prompt Eval & Pipeline",
      icon: Sliders,
      count: null,
    },
  ];

  const docs = summary?.documents || [];

  return (
    <>
      {/* Mobile Backdrop */}
      {isMobileOpen && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-[2px] z-30 lg:hidden"
          onClick={onCloseMobile}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 w-[260px] lg:w-[240px] lg:static h-dvh shrink-0 bg-[#09090B] border-r border-white/[0.06] flex flex-col select-none transition-transform duration-200 ease-out ${
          isMobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        {/* Brand Header */}
        <div className="p-4 border-b border-white/[0.06] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-6 h-6 rounded-md bg-violet-600/20 border border-violet-500/30 flex items-center justify-center text-violet-400">
              <Shield className="w-3.5 h-3.5" />
            </div>
            <div>
              <h1 className="text-sm font-semibold text-zinc-100 tracking-tight">Verity</h1>
              <p className="text-[10px] text-zinc-500 font-mono tracking-tight">Forensic Intelligence</p>
            </div>
          </div>
          {onCloseMobile && (
            <button
              onClick={onCloseMobile}
              className="lg:hidden p-1.5 rounded text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.06] transition"
              aria-label="Close navigation"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

      {/* Case Switcher & Upload */}
      <div className="p-3 border-b border-white/[0.06] space-y-2">
        <div className="relative">
          <select
            value={activeCaseId}
            onChange={(e) => onSelectCase(e.target.value)}
            className="w-full appearance-none px-2.5 py-1.5 bg-[#111113] hover:bg-[#18181B] border border-white/[0.08] hover:border-white/[0.12] rounded text-xs text-zinc-200 focus:outline-none focus:border-violet-500/50 cursor-pointer pr-7 font-medium transition"
          >
            {cases.length > 0 ? (
              cases.map((c) => (
                <option key={c.case_id} value={c.case_id}>
                  {c.name}
                </option>
              ))
            ) : (
              <option value="blackwood-heist">The Blackwood Heist</option>
            )}
          </select>
          <ChevronDown className="w-3.5 h-3.5 text-zinc-500 absolute right-2.5 top-2.5 pointer-events-none" />
        </div>

        <button
          onClick={() => {
            onOpenUpload();
            onCloseMobile?.();
          }}
          className="w-full flex items-center justify-center gap-1.5 px-2.5 py-1.5 bg-white/[0.04] hover:bg-white/[0.08] text-zinc-300 hover:text-white border border-white/[0.08] hover:border-white/[0.15] rounded text-xs font-medium transition"
        >
          <Plus className="w-3.5 h-3.5 text-violet-400" />
          <span>+ Upload PDFs</span>
        </button>
      </div>

      {/* Primary Navigation */}
      <div className="px-2 py-3 space-y-0.5 flex-1 overflow-y-auto">
        <div className="px-2 pb-1.5 text-[10px] uppercase tracking-wider text-zinc-500 font-medium">
          Investigation
        </div>

        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              onClick={() => {
                setActiveView(item.id);
                onCloseMobile?.();
              }}
              className={`w-full flex items-center justify-between px-2.5 py-2 rounded text-xs transition-colors text-left ${
                isActive
                  ? "bg-white/[0.08] text-white font-medium border border-white/[0.08]"
                  : "text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.04] border border-transparent"
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Icon
                  className={`w-4 h-4 ${
                    isActive ? "text-violet-400" : "text-zinc-500"
                  }`}
                />
                <span>{item.label}</span>
              </div>
              {item.count !== null && item.count > 0 && (
                <span
                  className={`text-[10px] font-mono px-1.5 py-0.2 rounded ${
                    isActive
                      ? "bg-violet-500/20 text-violet-300 border border-violet-500/30 font-semibold"
                      : "bg-white/[0.04] text-zinc-500"
                  }`}
                >
                  {item.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Case Documents List */}
      <div className="p-3 border-t border-white/[0.06] max-h-[220px] flex flex-col shrink-0 bg-[#09090B]">
        <div className="flex items-center justify-between pb-1.5">
          <span className="text-[10px] uppercase tracking-wider text-zinc-500 font-medium">
            Case Files ({docs.length || 12})
          </span>
          <span className="text-[10px] text-zinc-600 font-mono">click to read</span>
        </div>

        <div className="overflow-y-auto space-y-0.5 pr-1 flex-1">
          {docs.length > 0 ? (
            docs.map((doc) => (
              <button
                key={doc.doc_id}
                onClick={() => {
                  openDrawer(doc.doc_id, 1, null);
                  onCloseMobile?.();
                }}
                className="w-full flex items-center gap-2 px-2 py-1.5 rounded hover:bg-white/[0.04] text-zinc-400 hover:text-zinc-200 text-left transition group"
                title={`Open ${doc.filename}`}
              >
                <FileText className="w-3.5 h-3.5 text-zinc-600 group-hover:text-violet-400 shrink-0" />
                <span className="text-[11px] font-mono truncate text-zinc-400 group-hover:text-zinc-200">
                  {doc.doc_id.toLowerCase().replace("-", "_")}
                </span>
                <span className="text-[11px] text-zinc-500 truncate flex-1 font-sans">
                  {doc.filename.replace(".pdf", "")}
                </span>
              </button>
            ))
          ) : (
            <div className="text-[11px] text-zinc-500 py-1 font-mono">
              Loading document index...
            </div>
          )}
        </div>

        <div className="pt-2 mt-1 border-t border-white/[0.04]">
          <button
            onClick={() => {
              onLoadSample();
              onCloseMobile?.();
            }}
            className="w-full flex items-center justify-center gap-1.5 py-1 text-[11px] text-zinc-500 hover:text-zinc-300 hover:bg-white/[0.03] rounded transition"
            title="Reset to Blackwood Heist baseline dataset"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Reset Sample Data</span>
          </button>
        </div>
        </div>
      </aside>
    </>
  );
};
