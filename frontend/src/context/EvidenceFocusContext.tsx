/**
 * frontend/src/context/EvidenceFocusContext.tsx
 * Global synchronized evidence focus and slide-over document drawer state.
 */

import React, { createContext, useContext, useState, useCallback, useEffect } from "react";
import { ActiveEvidenceFocus, Citation } from "../types/verity";

interface EvidenceFocusContextType {
  focus: ActiveEvidenceFocus;
  isDrawerOpen: boolean;
  openDrawer: (docId?: string, page?: number, quote?: string | null) => void;
  closeDrawer: () => void;
  setFocusCitation: (citation: Citation, entityId?: string | null) => void;
  setFocusDocument: (docId: string, page: number, quote?: string | null) => void;
  setSelectedEntity: (entityId: string | null) => void;
  clearFocus: () => void;
}

const defaultFocus: ActiveEvidenceFocus = {
  docId: "DOC-01",
  page: 1,
  highlightQuote: null,
  selectedEntityId: null,
};

const EvidenceFocusContext = createContext<EvidenceFocusContextType | undefined>(undefined);

export const EvidenceFocusProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [focus, setFocus] = useState<ActiveEvidenceFocus>(defaultFocus);
  const [isDrawerOpen, setIsDrawerOpen] = useState<boolean>(false);

  const openDrawer = useCallback((docId?: string, page?: number, quote?: string | null) => {
    setFocus((prev) => ({
      ...prev,
      docId: docId || prev.docId || "DOC-01",
      page: page || (docId && docId !== prev.docId ? 1 : prev.page) || 1,
      highlightQuote: quote !== undefined ? quote : prev.highlightQuote,
    }));
    setIsDrawerOpen(true);
  }, []);

  const closeDrawer = useCallback(() => {
    setIsDrawerOpen(false);
  }, []);

  const setFocusCitation = useCallback((citation: Citation, entityId?: string | null) => {
    setFocus((prev) => ({
      ...prev,
      docId: citation.doc_id,
      page: citation.page,
      highlightQuote: citation.quote,
      selectedEntityId: entityId !== undefined ? entityId : prev.selectedEntityId,
    }));
    setIsDrawerOpen(true);
  }, []);

  const setFocusDocument = useCallback((docId: string, page: number, quote?: string | null) => {
    setFocus((prev) => ({
      ...prev,
      docId,
      page,
      highlightQuote: quote || null,
    }));
    setIsDrawerOpen(true);
  }, []);

  const setSelectedEntity = useCallback((entityId: string | null) => {
    setFocus((prev) => ({
      ...prev,
      selectedEntityId: entityId,
    }));
  }, []);

  const clearFocus = useCallback(() => {
    setFocus(defaultFocus);
  }, []);

  // Keyboard shortcut: Esc closes the drawer
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isDrawerOpen) {
        setIsDrawerOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isDrawerOpen]);

  return (
    <EvidenceFocusContext.Provider
      value={{
        focus,
        isDrawerOpen,
        openDrawer,
        closeDrawer,
        setFocusCitation,
        setFocusDocument,
        setSelectedEntity,
        clearFocus,
      }}
    >
      {children}
    </EvidenceFocusContext.Provider>
  );
};

export function useEvidenceFocus() {
  const ctx = useContext(EvidenceFocusContext);
  if (!ctx) {
    throw new Error("useEvidenceFocus must be used within an EvidenceFocusProvider");
  }
  return ctx;
}
