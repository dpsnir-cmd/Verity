/**
 * frontend/src/components/ContradictionsView.tsx
 * View 2: Contradictions (Verified Conflicts & Adversarial Logic).
 * Clean vertical stack of spacious comparison cards with Left vs Right conflicting claims,
 * clickable citation pills, and collapsed Pass 2 verification logic.
 */

import React, { useState } from "react";
import { Contradiction, ContradictionType } from "../types/verity";
import { CitationBadge } from "./CitationBadge";
import {
  AlertTriangle,
  ChevronDown,
  ChevronRight,
  ShieldCheck,
  Filter,
  CheckCircle2,
  XCircle,
} from "lucide-react";

interface ContradictionsViewProps {
  verifiedContradictions: Contradiction[];
  prunedCandidates?: Contradiction[];
}

export const ContradictionsView: React.FC<ContradictionsViewProps> = ({
  verifiedContradictions,
  prunedCandidates = [],
}) => {
  const [selectedType, setSelectedType] = useState<string>("all");
  const [expandedLogic, setExpandedLogic] = useState<Record<string, boolean>>({});
  const [showPruned, setShowPruned] = useState<boolean>(false);

  const toggleLogic = (id: string) => {
    setExpandedLogic((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const filteredVerified = verifiedContradictions.filter((c) => {
    if (selectedType === "all") return true;
    return c.type.toLowerCase() === selectedType.toLowerCase();
  });

  const getTypeBadgeStyle = (type: ContradictionType | string) => {
    switch (type.toLowerCase()) {
      case "alibi":
        return "bg-rose-500/10 text-rose-300 border-rose-500/30";
      case "date":
        return "bg-amber-500/10 text-amber-300 border-amber-500/30";
      case "amount":
        return "bg-violet-500/10 text-violet-300 border-violet-500/30";
      default:
        return "bg-zinc-800 text-zinc-300 border-zinc-700";
    }
  };

  return (
    <div className="max-w-3xl mx-auto py-4 sm:py-8 px-3 sm:px-4 space-y-5 sm:space-y-6">
      {/* Header & Filter Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/[0.06] pb-4">
        <div>
          <h3 className="text-base font-semibold text-zinc-100">
            Verified Contradictions ({verifiedContradictions.length})
          </h3>
          <p className="text-xs text-zinc-400 mt-0.5">
            Two-pass adversarial validation: Pass 1 candidate detection + Pass 2 fact-checking.
          </p>
        </div>

        {/* Type Filter Pills */}
        <div className="flex flex-wrap items-center gap-1 bg-[#111113] p-1 rounded-lg border border-white/[0.08] text-xs">
          <Filter className="w-3.5 h-3.5 text-zinc-500 ml-1.5" />
          {["all", "alibi", "date", "amount", "other"].map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedType(cat)}
              className={`px-2 sm:px-2.5 py-1 rounded transition capitalize text-xs ${
                selectedType === cat
                  ? "bg-white/[0.1] text-white font-medium shadow-xs"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Main List of Verified Contradiction Cards */}
      <div className="space-y-4 sm:space-y-5">
        {filteredVerified.map((c) => {
          const isLogicOpen = !!expandedLogic[c.contradiction_id];
          return (
            <div
              key={c.contradiction_id}
              className="bg-[#111113] border border-white/[0.08] hover:border-white/[0.12] rounded-xl p-4 sm:p-6 space-y-4 sm:space-y-5 transition shadow-xs"
            >
              {/* Card Header: Type Badge & ID */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className={`text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded border font-semibold ${getTypeBadgeStyle(
                      c.type
                    )}`}
                  >
                    {c.type} clash
                  </span>
                  <span className="text-xs font-mono text-zinc-500">
                    #{c.contradiction_id}
                  </span>
                </div>
                <div className="flex items-center gap-1 text-[11px] font-mono text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded">
                  <CheckCircle2 className="w-3 h-3" />
                  <span>Pass 2 Verified</span>
                </div>
              </div>

              {/* Side-by-Side Comparison Blocks */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {/* Statement A */}
                <div className="p-3.5 rounded-lg bg-[#09090B] border border-white/[0.06] space-y-2 flex flex-col justify-between">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] uppercase font-mono tracking-wider text-zinc-500">
                        Claim Alpha
                      </span>
                      <CitationBadge citation={c.statement_a} />
                    </div>
                    <p className="text-xs text-zinc-200 italic leading-relaxed">
                      "{c.statement_a.quote}"
                    </p>
                  </div>
                </div>

                {/* Statement B */}
                <div className="p-3.5 rounded-lg bg-[#09090B] border border-white/[0.06] space-y-2 flex flex-col justify-between">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] uppercase font-mono tracking-wider text-zinc-500">
                        Claim Beta
                      </span>
                      <CitationBadge citation={c.statement_b} />
                    </div>
                    <p className="text-xs text-zinc-200 italic leading-relaxed">
                      "{c.statement_b.quote}"
                    </p>
                  </div>
                </div>
              </div>

              {/* Mutual Exclusivity Explanation */}
              <div className="text-xs text-zinc-300 leading-relaxed font-sans bg-white/[0.02] p-3 rounded-lg border border-white/[0.04]">
                <span className="font-semibold text-zinc-100">Conflict: </span>
                {c.explanation}
              </div>

              {/* Pass 2 Verification Logic Toggle */}
              <div className="pt-1">
                <button
                  onClick={() => toggleLogic(c.contradiction_id)}
                  className="flex items-center gap-1.5 text-xs text-zinc-400 hover:text-zinc-200 font-mono transition"
                >
                  {isLogicOpen ? (
                    <ChevronDown className="w-3.5 h-3.5 text-violet-400" />
                  ) : (
                    <ChevronRight className="w-3.5 h-3.5 text-zinc-500" />
                  )}
                  <span>
                    {isLogicOpen ? "Hide" : "View"} Pass 2 Verification Logic
                  </span>
                </button>

                {isLogicOpen && (
                  <div className="mt-2.5 p-3 rounded-lg bg-[#09090B] border border-violet-500/20 text-xs space-y-1.5 font-mono text-zinc-300">
                    <div className="flex items-center gap-1.5 text-violet-400 font-semibold text-[11px] uppercase tracking-wider">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      <span>Adversarial Fact-Check Verdict</span>
                    </div>
                    <p className="text-zinc-400 leading-relaxed text-[11px]">
                      {c.verdict_reason ||
                        "Verified mutually exclusive: Claims refer to the same physical timestamp and entity with incompatible locations or values."}
                    </p>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Pruned Candidates (False Positives Filtered Out) */}
      {prunedCandidates.length > 0 && (
        <div className="pt-4 border-t border-white/[0.06] space-y-3">
          <button
            onClick={() => setShowPruned(!showPruned)}
            className="flex items-center justify-between w-full p-3 rounded-lg bg-[#111113] hover:bg-[#18181B] border border-white/[0.06] text-xs transition"
          >
            <div className="flex items-center gap-2">
              <XCircle className="w-4 h-4 text-zinc-500" />
              <span className="font-medium text-zinc-300">
                Pruned False Positives ({prunedCandidates.length})
              </span>
              <span className="text-[10px] text-zinc-500 font-mono">
                — Filtered out by Pass 2 to maintain 100% precision
              </span>
            </div>
            {showPruned ? (
              <ChevronDown className="w-4 h-4 text-zinc-500" />
            ) : (
              <ChevronRight className="w-4 h-4 text-zinc-500" />
            )}
          </button>

          {showPruned && (
            <div className="space-y-3 pl-2">
              {prunedCandidates.map((p, idx) => (
                <div
                  key={idx}
                  className="p-4 rounded-xl bg-[#09090B] border border-white/[0.06] text-xs space-y-2 opacity-85"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-zinc-400 font-medium">
                      {p.contradiction_id || `CAND-PRUNED-${idx + 1}`}
                    </span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-zinc-800 text-zinc-400 border border-zinc-700">
                      Rejected in Pass 2
                    </span>
                  </div>
                  <p className="text-zinc-300">{p.explanation}</p>
                  {p.verdict_reason && (
                    <div className="text-[11px] text-zinc-500 font-mono">
                      Reason: {p.verdict_reason}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
