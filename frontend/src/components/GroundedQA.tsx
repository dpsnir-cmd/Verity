/**
 * frontend/src/components/GroundedQA.tsx
 * Grounded RAG Assistant enforcing negative constraints ("Not found in documents.").
 * Live query execution against actual ingested case document chunks with real error handling.
 * Spawns interactive evidence cells into the workspace stream.
 */

import React, { useState } from "react";
import { askForensicQuestion } from "../services/api";
import { CitationBadge } from "./CitationBadge";
import { Answer, QARecord } from "../types/verity";
import {
  Send,
  Sparkles,
  ShieldCheck,
  ShieldX,
  HelpCircle,
  Loader2,
  AlertTriangle,
} from "lucide-react";

interface GroundedQAProps {
  caseId?: string;
  initialHistory?: QARecord[];
  onAskQuestion?: (q: string) => Promise<any>;
  isAsking?: boolean;
}

const PRESET_QUERIES = [
  {
    label: "Escrow Payment",
    query: "What was the authorized escrow payment amount and who signed the authorization?",
    expected: "Answerable ($45,000 / Finch)",
  },
  {
    label: "Laser Cutter (Guardrail)",
    query: "What brand of laser cutter or thermal lance was used?",
    expected: "Negative Guardrail (Not found)",
  },
  {
    label: "Night Shift Guard",
    query: "Who was on security duty during the vault breach on October 22?",
    expected: "Answerable (Marcus Vance / DOC-03)",
  },
];

export const GroundedQA: React.FC<GroundedQAProps> = ({
  caseId = "blackwood-heist",
  initialHistory = [],
  onAskQuestion,
  isAsking = false,
}) => {
  const [question, setQuestion] = useState("");
  const [internalLoading, setInternalLoading] = useState(false);
  const [currentAnswer, setCurrentAnswer] = useState<Answer | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [history, setHistory] = useState<QARecord[]>(initialHistory);

  const loading = internalLoading || isAsking;

  const handleAsk = async (queryText?: string) => {
    const q = (queryText || question).trim();
    if (!q || loading) return;

    setInternalLoading(true);
    setCurrentAnswer(null);
    setErrorMessage(null);

    try {
      let res: Answer;
      if (onAskQuestion) {
        res = await onAskQuestion(q);
      } else {
        res = await askForensicQuestion(caseId, q);
      }
      if (res) {
        setCurrentAnswer(res);
        setHistory((prev) => [
          {
            question: q,
            answer: res.answer,
            status: res.status,
            citations: res.citations,
            timestamp: new Date().toLocaleTimeString(),
          },
          ...prev,
        ]);
      }
      if (!queryText) setQuestion("");
    } catch (err: any) {
      console.error("QA execution error:", err);
      setErrorMessage(
        err.message ||
          "Failed to execute query. Ensure documents are ingested and the case exists."
      );
    } finally {
      setInternalLoading(false);
    }
  };

  return (
    <div className="flex flex-col bg-[#12151E] rounded-lg border border-[#262B3D] p-3.5 space-y-3">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-200">
            Grounded Q&A Console
          </h3>
        </div>
        <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-indigo-950/60 text-indigo-300 border border-indigo-800/40 font-semibold">
          LIVE EXECUTION
        </span>
      </div>

      <p className="text-[11px] text-slate-400 leading-relaxed font-sans">
        Stage 6 grounded retrieval answering strictly from active case chunks (Case:{" "}
        <code className="text-indigo-300 font-mono">{caseId}</code>) with citation grounding.
      </p>

      {/* Preset Query Test Chips */}
      {caseId === "blackwood-heist" && (
        <div className="space-y-1">
          <div className="text-[10px] uppercase font-mono text-slate-500">
            Ground-Truth Benchmark Prompts:
          </div>
          <div className="flex flex-wrap gap-1.5">
            {PRESET_QUERIES.map((preset) => (
              <button
                key={preset.label}
                onClick={() => {
                  setQuestion(preset.query);
                  handleAsk(preset.query);
                }}
                className="px-2 py-0.5 rounded bg-[#181C27] hover:bg-[#1F2433] text-slate-300 hover:text-white border border-[#262B3D] text-[10px] font-mono transition flex items-center gap-1"
              >
                <HelpCircle className="w-2.5 h-2.5 text-indigo-400" />
                <span>{preset.label}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Question Form */}
      <div className="flex gap-2">
        <input
          type="text"
          placeholder={
            caseId === "blackwood-heist"
              ? "Ask any question about Blackwood Heist..."
              : `Ask question based on uploaded case '${caseId}'...`
          }
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleAsk()}
          className="flex-1 px-3 py-1.5 bg-[#0B0D12] border border-[#262B3D] rounded text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition font-sans"
        />
        <button
          onClick={() => handleAsk()}
          disabled={loading || !question.trim()}
          className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 disabled:bg-[#181C27] text-white disabled:text-slate-500 rounded text-xs font-semibold flex items-center gap-1.5 transition shadow-xs shrink-0"
        >
          {loading ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span className="font-mono text-[10px]">Querying...</span>
            </>
          ) : (
            <>
              <Send className="w-3 h-3" />
              <span>Ask</span>
            </>
          )}
        </button>
      </div>

      {/* Explicit Error Banner */}
      {errorMessage && (
        <div className="p-2.5 rounded bg-rose-950/70 border border-rose-800 text-rose-200 text-xs flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <span className="font-semibold block uppercase text-[10px] tracking-wider text-rose-300 font-mono">
              Query Execution Error
            </span>
            <p className="leading-relaxed font-sans">{errorMessage}</p>
          </div>
        </div>
      )}

      {/* Latest Result Display */}
      {currentAnswer && (
        <div
          className={`p-3 rounded border text-xs space-y-2 transition ${
            currentAnswer.status === "answered"
              ? "bg-[#181C27] border-indigo-900/60"
              : "bg-rose-950/20 border-rose-900/60"
          }`}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 font-mono text-[11px]">
              {currentAnswer.status === "answered" ? (
                <>
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="text-emerald-400 font-bold uppercase tracking-wider">
                    Answered With Evidence
                  </span>
                </>
              ) : (
                <>
                  <ShieldX className="w-3.5 h-3.5 text-rose-400" />
                  <span className="text-rose-400 font-bold uppercase tracking-wider">
                    Guardrail Triggered (Not Found)
                  </span>
                </>
              )}
            </div>
            <span className="text-[10px] font-mono text-slate-500">
              {currentAnswer.citations.length} citation(s)
            </span>
          </div>

          <div className="text-slate-200 leading-relaxed font-sans">{currentAnswer.answer}</div>

          {currentAnswer.citations.length > 0 && (
            <div className="pt-2 border-t border-[#262B3D] flex flex-wrap items-center gap-1.5">
              <span className="text-[10px] font-mono text-slate-500">GROUNDING:</span>
              {currentAnswer.citations.map((cite, i) => (
                <CitationBadge key={i} citation={cite} showQuotePreview={true} />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Query History */}
      {history.length > 0 && !currentAnswer && (
        <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
          <div className="text-[10px] font-mono uppercase text-slate-500">Session Inquiries:</div>
          {history.slice(0, 3).map((item, idx) => (
            <div
              key={idx}
              className="p-2 rounded bg-[#0B0D12]/60 border border-[#262B3D] text-[11px] space-y-1"
            >
              <div className="font-medium text-slate-300 font-sans">Q: {item.question}</div>
              <div className="text-slate-400 text-[10px] line-clamp-2 font-sans">{item.answer}</div>
              <div className="flex items-center gap-1 mt-1">
                {item.citations.map((c, ci) => (
                  <CitationBadge key={ci} citation={c} />
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
