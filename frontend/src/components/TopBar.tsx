/**
 * frontend/src/components/TopBar.tsx
 * Top Minimal Bar (52px height, #09090B, border-b rgba(255,255,255,0.06)).
 * Displays current view title, subtle prompt selector pill, and connection status.
 */

import React from "react";
import { NavView } from "./Sidebar";
import { Play, Loader2, FileDown, WifiOff } from "lucide-react";

interface TopBarProps {
  activeView: NavView;
  promptVersion: "v1" | "v2" | "v3";
  setPromptVersion: (v: "v1" | "v2" | "v3") => void;
  isConnected: boolean;
  onRetryConnection: () => void;
  isRunningPipeline: boolean;
  onRunPipeline: () => void;
  onOpenDossier: () => void;
  activeHost?: string;
}

const VIEW_TITLES: Record<NavView, { title: string; subtitle: string }> = {
  investigate: {
    title: "Ask & Investigate",
    subtitle: "Grounded forensic Q&A with negative constraint enforcement",
  },
  contradictions: {
    title: "Contradictions",
    subtitle: "Two-pass adversarial verification of mutually exclusive claims",
  },
  timeline: {
    title: "Chronological Timeline",
    subtitle: "Temporal deduction sequence with chain-of-thought provenance",
  },
  graph: {
    title: "Entity Graph",
    subtitle: "Extracted intelligence topology and verbatim citation links",
  },
  evaluation: {
    title: "Prompt Eval & Pipeline",
    subtitle: "Ablation benchmark metrics across prompt engineering iterations",
  },
};

export const TopBar: React.FC<TopBarProps> = ({
  activeView,
  promptVersion,
  setPromptVersion,
  isConnected,
  onRetryConnection,
  isRunningPipeline,
  onRunPipeline,
  onOpenDossier,
  activeHost = "http://127.0.0.1:8000",
}) => {
  const current = VIEW_TITLES[activeView] || {
    title: "Forensic Case Room",
    subtitle: "Intelligence investigation",
  };

  const hostDisplay = activeHost.replace(/^https?:\/\//, "");

  return (
    <header className="h-[52px] shrink-0 bg-[#09090B] border-b border-white/[0.06] px-6 flex items-center justify-between z-10">
      {/* View Title & Subtitle */}
      <div className="flex items-center gap-3">
        <h2 className="text-sm font-semibold text-zinc-100">{current.title}</h2>
        <span className="hidden sm:inline-block text-zinc-600 font-mono text-xs">/</span>
        <span className="hidden sm:inline-block text-xs text-zinc-400">
          {current.subtitle}
        </span>
      </div>

      {/* Right Controls */}
      <div className="flex items-center gap-3">
        {/* Backend Connectivity Status */}
        <div className="flex items-center">
          {isConnected ? (
            <div
              className="flex items-center gap-1.5 px-2 py-1 rounded bg-emerald-500/10 border border-emerald-500/20 text-[11px] text-emerald-400 font-mono"
              title={`Backend API connected at ${activeHost}`}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              <span>{hostDisplay}</span>
            </div>
          ) : (
            <button
              onClick={onRetryConnection}
              className="flex items-center gap-1.5 px-2 py-1 rounded bg-rose-500/10 border border-rose-500/30 text-[11px] text-rose-300 font-mono hover:bg-rose-500/20 transition cursor-pointer"
              title="Backend unreachable. Click to retry connection."
            >
              <WifiOff className="w-3 h-3 text-rose-400" />
              <span>Offline · Retry</span>
            </button>
          )}
        </div>

        {/* Prompt Model Selector Segmented Pill */}
        <div className="flex items-center bg-[#111113] border border-white/[0.08] rounded p-0.5 text-xs font-mono">
          <button
            onClick={() => setPromptVersion("v1")}
            className={`px-2 py-0.5 rounded transition ${
              promptVersion === "v1"
                ? "bg-violet-600/30 text-violet-200 border border-violet-500/30 font-medium"
                : "text-zinc-500 hover:text-zinc-300"
            }`}
            title="v1: Direct Few-Shot (Baseline)"
          >
            v1
          </button>
          <button
            onClick={() => setPromptVersion("v2")}
            className={`px-2 py-0.5 rounded transition ${
              promptVersion === "v2"
                ? "bg-violet-600/30 text-violet-200 border border-violet-500/30 font-medium"
                : "text-zinc-500 hover:text-zinc-300"
            }`}
            title="v2: Grounded Citations (100% Recall)"
          >
            v2
          </button>
          <button
            onClick={() => setPromptVersion("v3")}
            className={`px-2 py-0.5 rounded transition ${
              promptVersion === "v3"
                ? "bg-violet-600/30 text-violet-200 border border-violet-500/30 font-medium"
                : "text-zinc-500 hover:text-zinc-300"
            }`}
            title="v3: Chain-of-Thought + Adversarial Verification"
          >
            v3
          </button>
        </div>

        {/* Dossier Report Export */}
        <button
          onClick={onOpenDossier}
          className="hidden md:flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-white/[0.04] hover:bg-white/[0.08] text-zinc-300 hover:text-white border border-white/[0.08] text-xs font-medium transition cursor-pointer"
          title="View and export intelligence report"
        >
          <FileDown className="w-3.5 h-3.5 text-zinc-400" />
          <span>Brief</span>
        </button>

        {/* Run Pipeline Button */}
        <button
          onClick={onRunPipeline}
          disabled={isRunningPipeline}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white text-xs font-medium transition shadow-xs cursor-pointer"
          title="Run pipeline stages 1-7 on current case documents"
        >
          {isRunningPipeline ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>Running...</span>
            </>
          ) : (
            <>
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Run Pipeline</span>
            </>
          )}
        </button>
      </div>
    </header>
  );
};
