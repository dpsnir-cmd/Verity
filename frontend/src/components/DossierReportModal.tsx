/**
 * frontend/src/components/DossierReportModal.tsx
 * Minimalist Midnight Forensic Dossier Brief Modal.
 * One-click Case Dossier Export: Monospace Markdown, Downloadable .md, and Browser Print-Ready PDF.
 */

import React, { useState } from "react";
import { X, Download, Copy, Check, FileText, Printer, Eye, Code } from "lucide-react";
import { getDossierPrintUrl } from "../services/api";

interface DossierReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  markdownContent: string;
  caseId?: string;
}

export const DossierReportModal: React.FC<DossierReportModalProps> = ({
  isOpen,
  onClose,
  markdownContent,
  caseId = "case",
}) => {
  const [copied, setCopied] = useState(false);
  const [viewMode, setViewMode] = useState<"formatted" | "markdown">("formatted");

  if (!isOpen) return null;

  const handleCopy = () => {
    navigator.clipboard.writeText(markdownContent);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadMd = () => {
    const blob = new Blob([markdownContent], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${caseId}_forensic_dossier.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handlePrintPdf = () => {
    const printUrl = getDossierPrintUrl(caseId);
    window.open(printUrl, "_blank", "noopener,noreferrer");
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-2 sm:p-4">
      <div className="w-full max-w-4xl max-h-[92vh] sm:max-h-[88vh] bg-[#111113] border border-white/[0.08] rounded-xl shadow-2xl flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="px-4 sm:px-5 py-3 sm:py-3.5 border-b border-white/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#09090B]">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-7 h-7 rounded bg-violet-500/10 border border-violet-500/20 flex items-center justify-center text-violet-400 shrink-0">
                <FileText className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h3 className="text-xs font-mono font-medium uppercase tracking-wider text-zinc-100 flex items-center gap-2 flex-wrap">
                  <span>Forensic Case Dossier</span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-400 font-mono">
                    {caseId}
                  </span>
                </h3>
                <p className="text-[11px] text-zinc-400 truncate">
                  Official Law Enforcement Intelligence Briefing &bull; Verifiable Citations
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="sm:hidden p-1.5 rounded text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.06] transition shrink-0 cursor-pointer"
              title="Close dossier"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Action Toolbar */}
          <div className="flex flex-wrap items-center gap-2">
            {/* View Mode Toggle */}
            <div className="flex items-center bg-white/[0.04] border border-white/[0.08] rounded p-0.5 text-xs font-mono mr-1">
              <button
                onClick={() => setViewMode("formatted")}
                className={`flex items-center gap-1 px-2 py-1 rounded transition ${
                  viewMode === "formatted"
                    ? "bg-violet-600/30 text-violet-200 border border-violet-500/30 font-medium"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
                title="Formatted reading view"
              >
                <Eye className="w-3 h-3" />
                <span className="text-[11px]">Preview</span>
              </button>
              <button
                onClick={() => setViewMode("markdown")}
                className={`flex items-center gap-1 px-2 py-1 rounded transition ${
                  viewMode === "markdown"
                    ? "bg-violet-600/30 text-violet-200 border border-violet-500/30 font-medium"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
                title="Raw Markdown view"
              >
                <Code className="w-3 h-3" />
                <span className="text-[11px]">Markdown</span>
              </button>
            </div>

            <button
              onClick={handleCopy}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded text-xs font-medium text-zinc-300 bg-white/[0.04] hover:bg-white/[0.08] hover:text-white border border-white/[0.08] transition cursor-pointer"
              title="Copy entire markdown dossier to clipboard"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? "Copied" : "Copy"}</span>
            </button>

            <button
              onClick={handleDownloadMd}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded text-xs font-medium text-zinc-200 bg-white/[0.06] hover:bg-white/[0.12] hover:text-white border border-white/[0.08] transition shadow-xs cursor-pointer"
              title="Download clean Markdown file (.md)"
            >
              <Download className="w-3.5 h-3.5 text-zinc-400" />
              <span>Download .md</span>
            </button>

            <button
              onClick={handlePrintPdf}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium text-white bg-violet-600 hover:bg-violet-500 transition shadow-xs cursor-pointer"
              title="Open print-ready PDF preview for one-click browser printing or PDF save"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print / Save PDF</span>
            </button>

            <button
              onClick={onClose}
              className="hidden sm:block p-1.5 rounded text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.06] transition ml-1 cursor-pointer"
              title="Close dossier"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-6 bg-[#09090B]">
          {viewMode === "markdown" ? (
            <div className="font-mono text-xs leading-relaxed text-zinc-300 whitespace-pre-wrap select-text bg-[#0e0e11] p-4 rounded-lg border border-white/[0.04]">
              {markdownContent}
            </div>
          ) : (
            <div className="max-w-3xl mx-auto space-y-4 text-zinc-300 text-xs leading-relaxed select-text">
              <div className="p-4 rounded-lg bg-white/[0.02] border border-white/[0.06] space-y-2">
                <div className="flex items-center justify-between border-b border-white/[0.06] pb-2">
                  <span className="font-mono text-[11px] uppercase tracking-wider text-violet-400 font-semibold">
                    Document Intelligence Brief
                  </span>
                  <span className="font-mono text-[10px] text-zinc-400">
                    Docket #{caseId.toUpperCase()}
                  </span>
                </div>
                <div className="whitespace-pre-wrap font-sans text-xs leading-relaxed text-zinc-200 pt-1">
                  {markdownContent}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
