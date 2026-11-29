/**
 * frontend/src/components/DocumentViewerPane.tsx
 * Right pane of the Case Room: Synchronized document reader with verbatim quote highlighting
 * and character offset tracking styled to Hex analytical standards.
 */

import React, { useEffect, useState, useRef } from "react";
import { useEvidenceFocus } from "../context/EvidenceFocusContext";
import { fetchDocumentPage } from "../services/api";
import { DocumentPageResponse } from "../types/verity";
import {
  FileText,
  ChevronLeft,
  ChevronRight,
  Highlighter,
  XCircle,
  Hash,
  Loader2,
  CheckCircle,
} from "lucide-react";

const ALL_DOC_IDS = [
  "DOC-01",
  "DOC-02",
  "DOC-03",
  "DOC-04",
  "DOC-05",
  "DOC-06",
  "DOC-07",
  "DOC-08",
  "DOC-09",
  "DOC-10",
  "DOC-11",
  "DOC-12",
];

interface DocumentViewerPaneProps {
  activeCaseId?: string;
  availableDocs?: { doc_id: string; filename: string }[];
}

export const DocumentViewerPane: React.FC<DocumentViewerPaneProps> = ({
  activeCaseId = "blackwood-heist",
  availableDocs = [],
}) => {
  const { focus, setFocusDocument } = useEvidenceFocus();
  const [pageData, setPageData] = useState<DocumentPageResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const markRef = useRef<HTMLElement | null>(null);

  const docList =
    availableDocs && availableDocs.length > 0
      ? availableDocs.map((d) => ({ id: d.doc_id, label: `${d.doc_id} - ${d.filename}` }))
      : ALL_DOC_IDS.map((id) => ({ id, label: `${id} - Synthetic Case File` }));

  const currentDocId = focus.docId || (docList[0]?.id || "DOC-01");
  const currentPage = focus.page || 1;
  const currentQuote = focus.highlightQuote;

  useEffect(() => {
    let isCancelled = false;
    async function loadPage() {
      setLoading(true);
      try {
        const data = await fetchDocumentPage(
          activeCaseId,
          currentDocId,
          currentPage,
          currentQuote || undefined
        );
        if (!isCancelled) {
          setPageData(data);
        }
      } catch (err) {
        console.error("Failed to load document page:", err);
      } finally {
        if (!isCancelled) setLoading(false);
      }
    }

    loadPage();
    return () => {
      isCancelled = true;
    };
  }, [activeCaseId, currentDocId, currentPage, currentQuote]);

  // Auto-scroll to highlighted mark element when rendered
  useEffect(() => {
    if (markRef.current) {
      markRef.current.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [pageData, currentQuote]);

  const handleDocChange = (docId: string) => {
    setFocusDocument(docId, 1, null);
  };

  const handlePrevPage = () => {
    if (currentPage > 1) {
      setFocusDocument(currentDocId, currentPage - 1, null);
    }
  };

  const handleNextPage = () => {
    setFocusDocument(currentDocId, currentPage + 1, null);
  };

  const handleClearHighlight = () => {
    setFocusDocument(currentDocId, currentPage, null);
  };

  // Render text with highlight span using character offsets
  const renderHighlightedContent = () => {
    if (!pageData) return null;
    const text = pageData.text;
    const span = pageData.highlight_span;

    if (!span || span.start < 0 || span.end <= span.start) {
      return (
        <div className="whitespace-pre-wrap font-mono text-xs leading-relaxed text-slate-300">
          {text}
        </div>
      );
    }

    const before = text.slice(0, span.start);
    const highlighted = text.slice(span.start, span.end);
    const after = text.slice(span.end);

    return (
      <div className="whitespace-pre-wrap font-mono text-xs leading-relaxed text-slate-300">
        <span>{before}</span>
        <mark
          ref={(el) => {
            markRef.current = el;
          }}
          className="hex-highlight font-semibold shadow-xs ring-1 ring-amber-400/40 animate-pulse transition"
        >
          {highlighted}
        </mark>
        <span>{after}</span>
      </div>
    );
  };

  return (
    <div className="w-[440px] shrink-0 border-l border-[#262B3D] bg-[#12151E] flex flex-col h-full overflow-hidden">
      {/* Header & Selectors */}
      <div className="p-3 border-b border-[#262B3D] space-y-2.5 shrink-0 bg-[#0B0D12]/40">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4 text-indigo-400" />
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-200">
              Evidence Document Reader
            </h3>
          </div>
          <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-indigo-950/60 text-indigo-300 border border-indigo-800/40 font-semibold">
            PAGE VIEWER
          </span>
        </div>

        {/* Document Selector & Page Navigation */}
        <div className="flex items-center justify-between gap-2">
          {/* Document Dropdown */}
          <select
            value={currentDocId}
            onChange={(e) => handleDocChange(e.target.value)}
            className="flex-1 px-2.5 py-1.5 bg-[#0B0D12] border border-[#262B3D] rounded text-xs font-mono text-slate-200 focus:outline-none focus:border-indigo-500 cursor-pointer"
          >
            {docList.map((doc) => (
              <option key={doc.id} value={doc.id}>
                {doc.label}
              </option>
            ))}
          </select>

          {/* Page Switcher */}
          <div className="flex items-center gap-1 bg-[#0B0D12] border border-[#262B3D] rounded p-0.5">
            <button
              onClick={handlePrevPage}
              disabled={currentPage <= 1}
              className="p-1 text-slate-400 hover:text-slate-100 disabled:opacity-30 disabled:hover:text-slate-400 rounded transition"
              title="Previous Page"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <span className="text-xs font-mono text-slate-300 px-1.5 font-semibold">
              p.{currentPage}
            </span>
            <button
              onClick={handleNextPage}
              className="p-1 text-slate-400 hover:text-slate-100 rounded transition"
              title="Next Page"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Active Highlight Info Banner */}
        {currentQuote && (
          <div className="rounded bg-amber-950/30 border border-amber-900/50 p-2 flex items-start justify-between gap-2 text-xs">
            <div className="flex items-start gap-1.5 min-w-0">
              <Highlighter className="w-3.5 h-3.5 text-amber-400 mt-0.5 shrink-0" />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 font-mono text-[10px] text-amber-300 font-semibold uppercase">
                  <span>Target Citation Quote:</span>
                  {pageData?.highlight_span?.exact_match && (
                    <span className="inline-flex items-center gap-0.5 text-emerald-400">
                      <CheckCircle className="w-2.5 h-2.5" /> Exact
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-300 italic truncate max-w-[280px]">
                  "{currentQuote}"
                </p>
              </div>
            </div>
            <button
              onClick={handleClearHighlight}
              className="text-slate-400 hover:text-slate-200 p-0.5 shrink-0"
              title="Clear Highlight"
            >
              <XCircle className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Document Text Content Body */}
      <div className="flex-1 overflow-y-auto p-4 bg-[#0B0D12] relative">
        {loading ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[#0B0D12]/70 backdrop-blur-xs">
            <Loader2 className="w-5 h-5 animate-spin text-indigo-400" />
            <span className="text-xs font-mono text-slate-400">Fetching evidence chunk...</span>
          </div>
        ) : (
          <div className="rounded-lg bg-[#181C27] border border-[#262B3D] p-4 shadow-subtle-cell min-h-full">
            {/* Meta bar */}
            {pageData && (
              <div className="flex items-center justify-between pb-3 mb-3 border-b border-[#262B3D] text-[10px] font-mono text-slate-500">
                <div className="flex items-center gap-2">
                  <span className="text-indigo-300 font-bold">{pageData.doc_id}</span>
                  <span>•</span>
                  <span>Page {pageData.page}</span>
                </div>
                <div className="flex items-center gap-1">
                  <Hash className="w-3 h-3 text-slate-600" />
                  <span>{pageData.chunk_id}</span>
                </div>
              </div>
            )}

            {/* Document Body */}
            {renderHighlightedContent()}
          </div>
        )}
      </div>
    </div>
  );
};
