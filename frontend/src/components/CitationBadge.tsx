/**
 * frontend/src/components/CitationBadge.tsx
 * Minimalist Midnight citation pill [doc_id · p.X]
 * Uses JetBrains Mono strictly for subtle inline citation tags.
 */

import React from "react";
import { Citation } from "../types/verity";
import { useEvidenceFocus } from "../context/EvidenceFocusContext";
import { FileText } from "lucide-react";

interface CitationBadgeProps {
  citation: Citation;
  className?: string;
  showQuotePreview?: boolean;
}

export const CitationBadge: React.FC<CitationBadgeProps> = ({
  citation,
  className = "",
  showQuotePreview,
}) => {
  const { setFocusCitation, focus, isDrawerOpen } = useEvidenceFocus();

  const isCurrent =
    isDrawerOpen &&
    focus.docId === citation.doc_id &&
    focus.page === citation.page &&
    focus.highlightQuote === citation.quote;

  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    setFocusCitation(citation);
  };

  return (
    <button
      onClick={handleClick}
      title={`Inspect ${citation.doc_id} Page ${citation.page}: "${citation.quote}"`}
      className={`group inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-mono tracking-tight transition-colors border ${
        isCurrent
          ? "bg-amber-500/15 text-amber-300 border-amber-500/40 font-medium"
          : "bg-white/[0.04] hover:bg-white/[0.08] text-zinc-400 hover:text-zinc-200 border-white/[0.08] hover:border-white/[0.15]"
      } ${className}`}
    >
      <FileText
        className={`w-3 h-3 shrink-0 transition-colors ${
          isCurrent ? "text-amber-400" : "text-zinc-500 group-hover:text-zinc-300"
        }`}
      />
      <span>
        {citation.doc_id.toLowerCase().replace("-", "_")} · p.{citation.page}
      </span>
    </button>
  );
};
