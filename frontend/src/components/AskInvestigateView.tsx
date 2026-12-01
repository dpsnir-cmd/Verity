/**
 * frontend/src/components/AskInvestigateView.tsx
 * View 1: Ask & Investigate (Grounded Q&A + Live Evidence Feed).
 * Linear / Perplexity aesthetic with prominent search bar, custom question input,
 * starter chips, loading states, and editorial answer cards with inline citation pills.
 */

import React, { useState } from "react";
import {
  Sparkles,
  Loader2,
  ShieldAlert,
  Clock,
  Trash2,
  Search,
  HelpCircle,
} from "lucide-react";
import { CitationBadge } from "./CitationBadge";
import { Citation, AnswerStatus } from "../types/verity";
import { askForensicQuestion } from "../services/api";

export interface InvestigationEntry {
  id: string;
  question: string;
  answer: string;
  status: AnswerStatus;
  citations: Citation[];
  timestamp: string;
  latencyMs?: number;
}

interface AskInvestigateViewProps {
  activeCaseId: string;
  entries: InvestigationEntry[];
  onAddEntry: (entry: InvestigationEntry) => void;
  onClearEntries: () => void;
}

const STARTER_PROMPTS = [
  "What was the authorized escrow payment amount and who signed the authorization?",
  "Who met with private dealer Elena Rostova regarding appraisal protocols?",
  "What brand of laser cutter or thermal lance was used?",
];

export const AskInvestigateView: React.FC<AskInvestigateViewProps> = ({
  activeCaseId,
  entries,
  onAddEntry,
  onClearEntries,
}) => {
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleAsk = async (textToAsk: string) => {
    const q = textToAsk.trim();
    if (!q || loading) return;

    setLoading(true);
    setError(null);

    const startTime = Date.now();
    try {
      const res = await askForensicQuestion(activeCaseId, q);
      const latency = res.latency_ms || Date.now() - startTime;

      const newEntry: InvestigationEntry = {
        id: `q-${Date.now()}`,
        question: q,
        answer: res.answer,
        status: res.status,
        citations: res.citations || [],
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        latencyMs: latency,
      };

      onAddEntry(newEntry);
      setQuery("");
    } catch (err: any) {
      console.error("Forensic Q&A Error:", err);
      setError(err.message || "Failed to query case documents.");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleAsk(query);
  };

  return (
    <div className="max-w-3xl mx-auto py-4 sm:py-8 px-3 sm:px-4 space-y-6 sm:space-y-8">
      {/* Centered Perplexity/Linear-Style Query Box */}
      <div className="space-y-3">
        <form
          onSubmit={handleSubmit}
          className="relative bg-[#111113] border border-white/[0.08] focus-within:border-violet-500/50 focus-within:ring-1 focus-within:ring-violet-500/20 rounded-xl transition shadow-xl overflow-hidden"
        >
          <div className="flex items-center px-3 sm:px-4 py-2.5 sm:py-3 gap-2 sm:gap-3">
            <Search className="w-4 h-4 sm:w-5 sm:h-5 text-zinc-500 shrink-0" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  if (query.trim() && !loading) {
                    handleAsk(query);
                  }
                }
              }}
              placeholder="Ask any forensic question..."
              className="flex-1 min-w-0 bg-transparent text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none"
              disabled={loading}
            />
            <button
              type="submit"
              disabled={!query.trim() || loading}
              className="flex items-center gap-1.5 px-3 sm:px-3.5 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 disabled:opacity-30 disabled:hover:bg-violet-600 text-white text-xs font-semibold tracking-wide transition shrink-0 cursor-pointer shadow-xs"
              title="Submit query (Enter)"
            >
              {loading ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span className="hidden sm:inline">Investigating...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Investigate</span>
                  <span className="sm:hidden">Ask</span>
                </>
              )}
            </button>
          </div>
        </form>

        {/* 3 Subtle Starter Prompt Chips */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <span className="text-[11px] text-zinc-500 font-mono flex items-center gap-1">
            <HelpCircle className="w-3 h-3 text-zinc-500" />
            Suggested Prompts:
          </span>
          {STARTER_PROMPTS.map((prompt, idx) => (
            <button
              key={idx}
              onClick={() => handleAsk(prompt)}
              disabled={loading}
              className="text-left px-2.5 py-1.5 rounded-md bg-white/[0.03] hover:bg-white/[0.06] text-zinc-400 hover:text-zinc-200 border border-white/[0.06] hover:border-white/[0.12] text-xs transition whitespace-normal max-w-full cursor-pointer"
            >
              {prompt}
            </button>
          ))}
        </div>

        {/* Clear Visible Error Banner */}
        {error && (
          <div className="p-3.5 rounded-lg bg-rose-500/10 border border-rose-500/25 text-rose-300 text-xs flex items-start gap-2.5 shadow-sm">
            <ShieldAlert className="w-4 h-4 text-rose-400 mt-0.5 shrink-0" />
            <div className="space-y-1">
              <span className="font-semibold text-rose-200">Query Execution Notice</span>
              <p className="text-rose-300/90 leading-relaxed font-mono text-[11px]">{error}</p>
            </div>
          </div>
        )}
      </div>

      {/* Answer Cards Feed */}
      <div className="space-y-6">
        <div className="flex items-center justify-between border-b border-white/[0.06] pb-2">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-violet-400" />
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-300">
              Evidence Dossier ({entries.length})
            </h3>
          </div>
          {entries.length > 0 && (
            <button
              onClick={onClearEntries}
              className="text-zinc-500 hover:text-zinc-300 text-xs flex items-center gap-1 transition cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear History</span>
            </button>
          )}
        </div>

        {entries.length === 0 && !loading && (
          <div className="text-center py-16 text-zinc-500 space-y-2">
            <Sparkles className="w-8 h-8 text-zinc-600 mx-auto opacity-50" />
            <p className="text-sm font-medium text-zinc-400">No active queries in this session</p>
            <p className="text-xs text-zinc-500 max-w-md mx-auto">
              Type any question above or click one of the suggested prompts to investigate the case
              files with verifiable citation tracking.
            </p>
          </div>
        )}

        {/* Loading placeholder card */}
        {loading && (
          <div className="bg-[#111113] border border-white/[0.08] rounded-xl p-6 space-y-3 animate-pulse">
            <div className="flex items-center justify-between">
              <div className="h-4 bg-white/[0.06] rounded w-1/3" />
              <div className="h-3 bg-white/[0.06] rounded w-12" />
            </div>
            <div className="h-3 bg-white/[0.04] rounded w-full" />
            <div className="h-3 bg-white/[0.04] rounded w-4/5" />
          </div>
        )}

        {entries.map((item) => (
          <article
            key={item.id}
            className="bg-[#111113] border border-white/[0.08] hover:border-white/[0.12] rounded-xl p-6 space-y-4 transition shadow-xs"
          >
            {/* Card Header: Question & Metadata */}
            <div className="flex items-start justify-between gap-4">
              <h4 className="text-sm font-semibold text-zinc-100 leading-snug">
                {item.question}
              </h4>
              <div className="flex items-center gap-2 shrink-0 text-zinc-500 font-mono text-[11px]">
                {item.latencyMs && <span>{item.latencyMs}ms</span>}
                <span>·</span>
                <span className="flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  {item.timestamp}
                </span>
              </div>
            </div>

            {/* Negative Guardrail Muted Banner */}
            {item.status === "not_found" ? (
              <div className="p-3.5 rounded-lg bg-zinc-900 border border-white/[0.06] text-zinc-400 text-xs flex items-start gap-2.5">
                <ShieldAlert className="w-4 h-4 text-zinc-400 mt-0.5 shrink-0" />
                <div className="space-y-1">
                  <span className="font-semibold text-zinc-300">
                    Not found in the uploaded documents.
                  </span>
                  <p className="text-zinc-500 text-[11px]">
                    Strict negative constraints prevented hallucination. The retrieved case
                    evidence does not contain verified records for this inquiry.
                  </p>
                </div>
              </div>
            ) : (
              /* Prose Answer with Markdown-like readability */
              <div className="text-sm text-zinc-200 leading-relaxed font-sans whitespace-pre-wrap">
                {item.answer}
              </div>
            )}

            {/* Citations Footer */}
            {item.citations && item.citations.length > 0 && (
              <div className="pt-3 border-t border-white/[0.06] flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] uppercase font-mono tracking-wider text-zinc-500">
                    Source Citations:
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {item.citations.map((c, cIdx) => (
                      <CitationBadge key={cIdx} citation={c} />
                    ))}
                  </div>
                </div>
                <span className="text-[10px] text-zinc-500 font-mono">
                  click badge to slide open document
                </span>
              </div>
            )}
          </article>
        ))}
      </div>
    </div>
  );
};
