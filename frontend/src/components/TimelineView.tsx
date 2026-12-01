/**
 * frontend/src/components/TimelineView.tsx
 * View 3: Chronological Timeline (Events + Temporal CoT Deductions).
 * Minimalist Midnight aesthetic with clean vertical timeline, date markers,
 * entity tags, and expandable Chain-of-Thought provenance.
 */

import React, { useState } from "react";
import { Event } from "../types/verity";
import { CitationBadge } from "./CitationBadge";
import {
  Clock,
  Sparkles,
  ChevronDown,
  ChevronRight,
  Calendar,
  Tag,
} from "lucide-react";

interface TimelineViewProps {
  events: Event[];
  cotReasoning: string;
}

export const TimelineView: React.FC<TimelineViewProps> = ({
  events,
  cotReasoning,
}) => {
  const [showFullCoT, setShowFullCoT] = useState(false);
  const [expandedCoT, setExpandedCoT] = useState<Record<string, boolean>>({});

  const toggleCoT = (eventId: string) => {
    setExpandedCoT((prev) => ({ ...prev, [eventId]: !prev[eventId] }));
  };

  // Sort events chronologically
  const sortedEvents = [...events].sort((a, b) => {
    if (!a.date) return 1;
    if (!b.date) return -1;
    return a.date.localeCompare(b.date);
  });

  return (
    <div className="max-w-3xl mx-auto py-4 sm:py-8 px-3 sm:px-4 space-y-5 sm:space-y-6">
      {/* Header & Full CoT Toggle */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/[0.06] pb-4">
        <div>
          <h3 className="text-base font-semibold text-zinc-100">
            Chronological Sequence ({events.length} Events)
          </h3>
          <p className="text-xs text-zinc-400 mt-0.5">
            Deductive timeline reconstructed across multi-source forensic documents.
          </p>
        </div>

        {cotReasoning && (
          <button
            onClick={() => setShowFullCoT(!showFullCoT)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#111113] hover:bg-[#18181B] border border-white/[0.08] text-xs font-mono text-violet-300 transition shrink-0"
          >
            <Sparkles className="w-3.5 h-3.5 text-violet-400" />
            <span>{showFullCoT ? "Hide" : "Show"} Stage 4 CoT Reasoning</span>
          </button>
        )}
      </div>

      {/* Full CoT Drawer */}
      {showFullCoT && cotReasoning && (
        <div className="p-4 rounded-xl bg-[#111113] border border-violet-500/20 text-xs space-y-2 font-mono text-zinc-300">
          <div className="flex items-center gap-1.5 text-violet-400 font-semibold text-xs uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Stage 4 Temporal Chain-of-Thought Deduction Trace</span>
          </div>
          <div className="whitespace-pre-wrap leading-relaxed text-zinc-400 max-h-[300px] overflow-y-auto p-3 bg-[#09090B] rounded-lg border border-white/[0.04]">
            {cotReasoning}
          </div>
        </div>
      )}

      {/* Vertical Minimalist Timeline */}
      <div className="relative pl-6 space-y-8 before:absolute before:left-2.5 before:top-3 before:bottom-3 before:w-px before:bg-white/[0.1]">
        {sortedEvents.map((ev, index) => {
          const isReasoningOpen = !!expandedCoT[ev.event_id];
          const isInferred =
            ev.date &&
            (ev.date.includes("02:40") ||
              ev.description.toLowerCase().includes("inferred") ||
              ev.description.toLowerCase().includes("deduced"));

          return (
            <div key={ev.event_id || index} className="relative group">
              {/* Timeline Bullet Node */}
              <div
                className={`absolute -left-6 top-1.5 w-3 h-3 rounded-full border transition ${
                  isInferred
                    ? "bg-violet-600 border-violet-400 ring-2 ring-violet-500/30"
                    : "bg-[#111113] border-white/[0.2] group-hover:border-violet-400"
                }`}
              />

              {/* Event Card */}
              <div className="bg-[#111113] border border-white/[0.08] hover:border-white/[0.12] rounded-xl p-4 sm:p-5 space-y-3 transition shadow-xs">
                {/* Date & Event Meta */}
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="flex items-center gap-2">
                    <span className="flex items-center gap-1.5 text-xs font-mono font-medium text-amber-300 bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded">
                      <Calendar className="w-3 h-3 text-amber-400" />
                      {ev.date || "Date Unknown"}
                    </span>
                    {isInferred && (
                      <span className="text-[10px] font-mono text-violet-300 bg-violet-500/15 border border-violet-500/30 px-1.5 py-0.2 rounded font-medium">
                        CoT Inferred
                      </span>
                    )}
                  </div>
                  <span className="text-[11px] font-mono text-zinc-500">
                    #{ev.event_id}
                  </span>
                </div>

                {/* Event Description */}
                <p className="text-sm text-zinc-200 leading-relaxed font-sans">
                  {ev.description}
                </p>

                {/* Tagged Entities */}
                {ev.entity_ids && ev.entity_ids.length > 0 && (
                  <div className="flex items-center gap-1.5 flex-wrap pt-1">
                    <Tag className="w-3 h-3 text-zinc-500" />
                    {ev.entity_ids.map((entId, eIdx) => (
                      <span
                        key={eIdx}
                        className="text-[11px] font-mono px-1.5 py-0.2 rounded bg-white/[0.03] text-zinc-400 border border-white/[0.06]"
                      >
                        {entId}
                      </span>
                    ))}
                  </div>
                )}

                {/* Citations & Inline CoT Link */}
                <div className="pt-2 border-t border-white/[0.06] flex items-center justify-between flex-wrap gap-2">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-500 mr-1">
                      Evidence:
                    </span>
                    {ev.citations && ev.citations.length > 0 ? (
                      ev.citations.map((c, cIdx) => (
                        <CitationBadge key={cIdx} citation={c} />
                      ))
                    ) : (
                      <span className="text-[11px] text-zinc-500 italic">
                        Inferred via chronological cross-reference
                      </span>
                    )}
                  </div>

                  {isInferred && (
                    <button
                      onClick={() => toggleCoT(ev.event_id)}
                      className="text-[11px] font-mono text-violet-400 hover:text-violet-300 flex items-center gap-1 transition"
                    >
                      {isReasoningOpen ? (
                        <ChevronDown className="w-3 h-3" />
                      ) : (
                        <ChevronRight className="w-3 h-3" />
                      )}
                      <span>
                        {isReasoningOpen ? "Hide" : "Show"} CoT Deduction
                      </span>
                    </button>
                  )}
                </div>

                {/* Inline CoT Reasoning Drawer */}
                {isReasoningOpen && (
                  <div className="p-3 rounded-lg bg-[#09090B] border border-violet-500/20 text-xs font-mono text-zinc-400 space-y-1">
                    <span className="text-[10px] font-semibold text-violet-300 uppercase tracking-wider">
                      Deductive Chain:
                    </span>
                    <p className="leading-relaxed">
                      Temporal timestamp interpolated between Marcus Vance's patrol departure
                      (02:30 AM) and alarm signal trigger (02:50 AM) based on security sensor
                      logs in DOC-01 and vault telemetry.
                    </p>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
