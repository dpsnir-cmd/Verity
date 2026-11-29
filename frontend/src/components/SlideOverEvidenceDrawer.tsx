/**
 * frontend/src/components/SlideOverEvidenceDrawer.tsx
 * Slide-over Source Evidence Reader (440px right-hand drawer).
 * Smoothly displays the exact PDF document page with the verbatim quote
 * highlighted in warm amber (rgba(245, 158, 11, 0.15)) and auto-scrolls to it.
 */

import React, { useEffect, useState, useRef } from "react";
import { useEvidenceFocus } from "../context/EvidenceFocusContext";
import { fetchDocumentPage } from "../services/api";
import { DocumentPageResponse } from "../types/verity";
import {
  X,
  FileText,
  ChevronLeft,
  ChevronRight,
  Highlighter,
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

interface SlideOverEvidenceDrawerProps {
  activeCaseId: string;
  availableDocs?: { doc_id: string; filename: string }[];
}

export const SlideOverEvidenceDrawer: React.FC<SlideOverEvidenceDrawerProps> = ({
  activeCaseId,
  availableDocs = [],
}) => {
  const { focus, isDrawerOpen, closeDrawer, setFocusDocument } = useEvidenceFocus();
  const [pageData, setPageData] = useState<DocumentPageResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const markRef = useRef<HTMLElement | null>(null);

  const docList =
    availableDocs && availableDocs.length > 0
      ? availableDocs.map((d) => ({ id: d.doc_id, label: `${d.doc_id} — ${d.filename}` }))
      : ALL_DOC_IDS.map((id) => ({ id, label: `${id} — Forensic Case Document` }));

  const currentDocId = focus.docId || (docList[0]?.id || "DOC-01");
  const currentPage = focus.page || 1;
  const currentQuote = focus.highlightQuote;

  useEffect(() => {
    if (!isDrawerOpen) return;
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
  }, [activeCaseId, currentDocId, currentPage, currentQuote, isDrawerOpen]);

  // Smoothly scroll to the highlighted quote
  useEffect(() => {
    if (markRef.current && isDrawerOpen) {
      const timer = setTimeout(() => {
        markRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      }, 150);
      return () => clearTimeout(timer);
    }
  }, [pageData, currentQuote, isDrawerOpen]);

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

  const renderDocumentContent = () => {
    if (loading) {
      return (
        <div className="flex flex-col items-center justify-center py-20 text-zinc-500 gap-2">
          <Loader2 className="w-5 h-5 animate-spin text-zinc-400" />
          <span className="text-xs">Loading page text...</span>
        </div>
      );
    }

    const text = pageData?.text || pageData?.full_text || "";

    if (!text) {
      return (
        <div className="text-center py-20 text-zinc-500 text-xs">
          No text content extracted for page {currentPage}.
        </div>
      );
    }

    const span = pageData?.highlight_span;

    if (!span || !span.matched_text) {
      return (
        <div className="whitespace-pre-wrap font-mono text-xs leading-relaxed text-zinc-300">
          {text}
        </div>
      );
    }

    const before = text.slice(0, span.start);
    const highlighted = text.slice(span.start, span.end);
    const after = text.slice(span.end);

    return (
      <div className="whitespace-pre-wrap font-mono text-xs leading-relaxed text-zinc-300">
        <span>{before}</span>
        <mark
          ref={(el) => {
            markRef.current = el;
          }}
          className="quote-highlight font-medium shadow-xs"
        >
          {highlighted}
        </mark>
        <span>{after}</span>
      </div>
    );
  };

  return (
    <>
      {/* Background Overlay */}
      {isDrawerOpen && (
        <div
          className="fixed inset-0 bg-black/40 backdrop-blur-[2px] z-40 transition-opacity duration-200"
          onClick={closeDrawer}
        />
      )}

      {/* Slide-Over Drawer */}
      <aside
        className={`fixed top-0 right-0 bottom-0 w-[440px] max-w-[90vw] bg-[#111113] border-l border-white/[0.08] z-50 flex flex-col shadow-2xl transition-transform duration-250 ease-out ${
          isDrawerOpen ? "translate-x-0" : "translate-x-full pointer-events-none"
        }`}
      >
        {/* Drawer Header */}
        <div className="p-4 border-b border-white/[0.08] space-y-3 shrink-0 bg-[#09090B]/60">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-violet-400" />
              <h3 className="text-xs font-medium tracking-wide uppercase text-zinc-300">
                Evidence Reader
              </h3>
            </div>
            <button
              onClick={closeDrawer}
              className="p-1 rounded text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.06] transition"
              title="Close (Esc)"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Document & Page Selector */}
          <div className="flex items-center gap-2">
            <select
              value={currentDocId}
              onChange={(e) => handleDocChange(e.target.value)}
              className="flex-1 px-2.5 py-1.5 bg-[#09090B] border border-white/[0.08] rounded text-xs font-mono text-zinc-200 focus:outline-none focus:border-violet-500/50 cursor-pointer"
            >
              {docList.map((doc) => (
                <option key={doc.id} value={doc.id}>
                  {doc.label}
                </option>
              ))}
            </select>

            <div className="flex items-center gap-1 bg-[#09090B] border border-white/[0.08] rounded p-0.5">
              <button
                onClick={handlePrevPage}
                disabled={currentPage <= 1}
                className="p-1 text-zinc-400 hover:text-zinc-200 disabled:opacity-30 disabled:hover:text-zinc-400 rounded transition"
                title="Previous Page"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <span className="text-xs font-mono text-zinc-300 px-1 font-medium">
                p.{currentPage}
              </span>
              <button
                onClick={handleNextPage}
                className="p-1 text-zinc-400 hover:text-zinc-200 rounded transition"
                title="Next Page"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Active Highlight Banner */}
          {currentQuote && (
            <div className="rounded bg-amber-500/10 border border-amber-500/20 p-2.5 flex items-start justify-between gap-2 text-xs">
              <div className="flex items-start gap-2 min-w-0">
                <Highlighter className="w-3.5 h-3.5 text-amber-400 mt-0.5 shrink-0" />
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 font-mono text-[10px] text-amber-300 uppercase tracking-wider font-medium">
                    <span>Cited Quote:</span>
                    {pageData?.highlight_span?.exact_match && (
                      <span className="inline-flex items-center gap-0.5 text-emerald-400 lowercase">
                        <CheckCircle className="w-2.5 h-2.5" /> verified
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-zinc-200 italic mt-0.5 line-clamp-2">
                    "{currentQuote}"
                  </p>
                </div>
              </div>
              <button
                onClick={handleClearHighlight}
                className="text-zinc-500 hover:text-zinc-300 p-0.5 transition shrink-0"
                title="Clear Highlight"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          )}
        </div>

        {/* Document Content Viewport */}
        <div className="flex-1 overflow-y-auto p-5 bg-[#09090B]">
          {renderDocumentContent()}
        </div>

        {/* Footer Meta */}
        <div className="p-3 border-t border-white/[0.08] bg-[#09090B]/60 flex items-center justify-between text-[11px] text-zinc-500 font-mono">
          <span>{currentDocId}</span>
          <span>{pageData?.chunk_id ? `chunk: ${pageData.chunk_id}` : ""}</span>
        </div>
      </aside>
    </>
  );
};
