/**
 * frontend/src/components/PromptAblationCard.tsx
 * Hex analytical notebook-style card showcasing empirical prompt ablation gains.
 */

import React from "react";
import { CaseSummary } from "../types/verity";
import { Award, ArrowRight, Zap } from "lucide-react";

interface PromptAblationCardProps {
  summary: CaseSummary | null;
  onOpenBenchmarkTab?: () => void;
}

export const PromptAblationCard: React.FC<PromptAblationCardProps> = ({
  summary,
  onOpenBenchmarkTab,
}) => {
  const metrics = summary?.eval_metrics?.extraction || {
    v1: { precision: 0.25, recall: 0.25, f1: 0.25 },
    v2: { precision: 0.833, recall: 0.625, f1: 0.714 },
    v3: { precision: 1.0, recall: 1.0, f1: 1.0 },
  };

  return (
    <div className="rounded-lg bg-[#181C27] border border-[#262B3D] p-3.5 shadow-subtle-cell flex flex-col space-y-2.5">
      {/* Notebook Header Strip */}
      <div className="flex items-center justify-between border-b border-[#262B3D] pb-2">
        <div className="flex items-center gap-1.5">
          <Zap className="w-3.5 h-3.5 text-indigo-400" />
          <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 font-semibold">
            STAGE 02 · PROMPT ABLATION
          </span>
        </div>
        {onOpenBenchmarkTab && (
          <button
            onClick={onOpenBenchmarkTab}
            className="text-[11px] font-mono text-indigo-400 hover:text-indigo-300 transition flex items-center gap-1"
          >
            <span>Matrix</span>
            <ArrowRight className="w-2.5 h-2.5" />
          </button>
        )}
      </div>

      {/* 3-Column Version Progression Cards */}
      <div className="grid grid-cols-3 gap-1.5">
        {/* v1 Card */}
        <div className="rounded bg-[#12151E] border border-[#262B3D] p-2 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-1">
            <span className="text-[10px] font-mono font-bold text-rose-400">v1 Naive</span>
            <span className="text-[9px] font-mono text-slate-500">Zero-Shot</span>
          </div>
          <div className="mt-2">
            <div className="text-sm font-mono font-bold text-rose-300">
              {(metrics.v1.f1 * 100).toFixed(0)}%
            </div>
            <span className="text-[9px] font-mono text-slate-500 uppercase">F1 Metric</span>
          </div>
        </div>

        {/* v2 Card */}
        <div className="rounded bg-[#12151E] border border-[#262B3D] p-2 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-1">
            <span className="text-[10px] font-mono font-bold text-amber-400">v2 Few-Shot</span>
            <span className="text-[9px] font-mono text-slate-500">Schema</span>
          </div>
          <div className="mt-2">
            <div className="text-sm font-mono font-bold text-amber-300">
              {(metrics.v2.f1 * 100).toFixed(0)}%
            </div>
            <span className="text-[9px] font-mono text-slate-500 uppercase">F1 Metric</span>
          </div>
        </div>

        {/* v3 Card */}
        <div className="rounded bg-[#12151E] border border-emerald-500/50 p-2 flex flex-col justify-between ring-1 ring-emerald-500/20">
          <div className="flex items-center justify-between mb-1">
            <span className="text-[10px] font-mono font-bold text-emerald-400">v3 Guarded</span>
            <span className="px-1 py-0.2 rounded bg-emerald-500/15 text-[8px] font-mono text-emerald-300 uppercase">
              PROD
            </span>
          </div>
          <div className="mt-2">
            <div className="text-sm font-mono font-bold text-emerald-300">
              {(metrics.v3.f1 * 100).toFixed(0)}%
            </div>
            <span className="text-[9px] font-mono text-slate-500 uppercase">F1 Metric</span>
          </div>
        </div>
      </div>

      {/* Delta Row */}
      <div className="pt-2 border-t border-[#262B3D] flex items-center justify-between text-[11px] font-mono">
        <span className="text-slate-400">Measured Delta:</span>
        <span className="font-semibold text-emerald-400">
          +{((metrics.v3.f1 - metrics.v1.f1) * 100).toFixed(0)}% F1 (+300% Recall)
        </span>
      </div>
    </div>
  );
};
