/**
 * frontend/src/components/DossierReportModal.tsx
 * Minimalist Midnight Forensic Dossier Brief Modal.
 * Linear/Raycast aesthetic with clean copy, download, and monospace markdown reading view.
 */

import React from "react";
import { X, Download, Copy, Check, FileText } from "lucide-react";

interface DossierReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  markdownContent: string;
}

export const DossierReportModal: React.FC<DossierReportModalProps> = ({
  isOpen,
  onClose,
  markdownContent,
}) => {
  const [copied, setCopied] = React.useState(false);

  if (!isOpen) return null;

  const handleCopy = () => {
    navigator.clipboard.writeText(markdownContent);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const blob = new Blob([markdownContent], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "verity_forensic_dossier.md";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
      <div className="w-full max-w-4xl max-h-[85vh] bg-[#111113] border border-white/[0.08] rounded-xl shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-white/[0.08] flex items-center justify-between bg-[#09090B]">
          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4 text-violet-400" />
            <h3 className="text-xs font-mono font-medium uppercase tracking-wider text-zinc-200">
              Forensic Intelligence Dossier · Published Brief
            </h3>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleCopy}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium text-zinc-300 bg-white/[0.04] hover:bg-white/[0.08] hover:text-white border border-white/[0.08] transition"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? "Copied" : "Copy"}</span>
            </button>
            <button
              onClick={handleDownload}
              className="flex items-center gap-1.5 px-3 py-1 rounded text-xs font-medium text-white bg-violet-600 hover:bg-violet-500 transition shadow-xs"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download .md</span>
            </button>
            <button
              onClick={onClose}
              className="p-1 rounded text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.04] transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Markdown Text Body */}
        <div className="flex-1 overflow-y-auto p-6 bg-[#09090B] font-mono text-xs leading-relaxed text-zinc-300 whitespace-pre-wrap select-text">
          {markdownContent}
        </div>
      </div>
    </div>
  );
};
