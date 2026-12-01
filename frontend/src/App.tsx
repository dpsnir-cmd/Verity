/**
 * frontend/src/App.tsx
 * Verity Forensic Intelligence Case Room - Minimalist Midnight (Linear/Raycast Aesthetic).
 * Clean 2-region workspace with 5 dedicated views and an on-demand slide-over drawer.
 */

import React, { useEffect, useState, useCallback, useRef } from "react";
import { EvidenceFocusProvider } from "./context/EvidenceFocusContext";
import { Sidebar, NavView } from "./components/Sidebar";
import { TopBar } from "./components/TopBar";
import { SlideOverEvidenceDrawer } from "./components/SlideOverEvidenceDrawer";
import { AskInvestigateView, InvestigationEntry } from "./components/AskInvestigateView";
import { ContradictionsView } from "./components/ContradictionsView";
import { TimelineView } from "./components/TimelineView";
import { EntityGraphView } from "./components/EntityGraphView";
import { PromptEvalView } from "./components/PromptEvalView";
import { UploadModal } from "./components/UploadModal";
import { DossierReportModal } from "./components/DossierReportModal";

import {
  fetchCaseSummary,
  fetchEntities,
  fetchTimeline,
  fetchContradictions,
  fetchKnowledgeGraph,
  runPipeline,
  fetchDossierReport,
  fetchAllCases,
  loadSampleBlackwoodHeist,
  checkBackendHealth,
  getActiveHost,
  isConnectionError,
  fetchLLMStatus,
  setLLMProvider,
  LLMStatus,
} from "./services/api";

import {
  CaseSummary,
  Entity,
  Event,
  Contradiction,
  GraphNode,
  GraphEdge,
  CaseItem,
  StageExecutionInfo,
} from "./types/verity";
import { AlertTriangle, CheckCircle, RefreshCw, X } from "lucide-react";

const INITIAL_INVESTIGATION_ENTRIES: InvestigationEntry[] = [
  {
    id: "entry-01",
    question: "What was the authorized escrow payment amount and who signed the authorization?",
    answer:
      "The authorized escrow disbursement was $45,000 USD, though an offshore credit of $75,000 USD was later deposited.",
    status: "answered",
    citations: [
      {
        doc_id: "DOC-07",
        page: 1,
        quote: "Total authorized escrow disbursement amount: $45,000 USD.",
      },
      {
        doc_id: "DOC-08",
        page: 1,
        quote: "Deposit credited to Blackwood Holdings LLC in the amount of $75,000 USD.",
      },
    ],
    timestamp: "14:22",
    latencyMs: 18,
  },
  {
    id: "entry-02",
    question: "What brand of laser cutter or thermal lance was used?",
    answer: "Not found in documents.",
    status: "not_found",
    citations: [],
    timestamp: "14:23",
    latencyMs: 14,
  },
];

const DEFAULT_STAGE_STATUS: Record<number, StageExecutionInfo> = {
  1: { stage: 1, name: "PDF Ingestion", status: "VERIFIED", latency_ms: 12 },
  2: { stage: 2, name: "Entity & Event Extraction", status: "VERIFIED", latency_ms: 28 },
  3: { stage: 3, name: "Knowledge Graph", status: "VERIFIED", latency_ms: 15 },
  4: { stage: 4, name: "Timeline CoT", status: "VERIFIED", latency_ms: 45 },
  5: { stage: 5, name: "Contradictions P1/P2", status: "VERIFIED", latency_ms: 38 },
  6: { stage: 6, name: "Grounded Q&A", status: "VERIFIED", latency_ms: 20 },
  7: { stage: 7, name: "Evaluation Benchmark", status: "VERIFIED", latency_ms: 30 },
};

export const CaseRoom: React.FC = () => {
  const [activeView, setActiveView] = useState<NavView>("investigate");
  const [cases, setCases] = useState<CaseItem[]>([]);
  const [activeCaseId, setActiveCaseId] = useState<string>("blackwood-heist");
  const [promptVersion, setPromptVersion] = useState<"v1" | "v2" | "v3">("v3");
  const [isConnected, setIsConnected] = useState<boolean>(true);
  const [globalError, setGlobalError] = useState<string | null>(null);
  const [globalNotification, setGlobalNotification] = useState<string | null>(null);

  // Forensic Data State
  const [summary, setSummary] = useState<CaseSummary | null>(null);
  const [entities, setEntities] = useState<Entity[]>([]);
  const [events, setEvents] = useState<Event[]>([]);
  const [cotReasoning, setCotReasoning] = useState<string>("");
  const [verifiedContradictions, setVerifiedContradictions] = useState<Contradiction[]>([]);
  const [prunedCandidates, setPrunedCandidates] = useState<Contradiction[]>([]);
  const [graphNodes, setGraphNodes] = useState<GraphNode[]>([]);
  const [graphEdges, setGraphEdges] = useState<GraphEdge[]>([]);

  // Q&A Entries
  const [investigationEntries, setInvestigationEntries] = useState<InvestigationEntry[]>(
    INITIAL_INVESTIGATION_ENTRIES
  );

  // Stage pipeline status
  const [stageStatus, setStageStatus] =
    useState<Record<number, StageExecutionInfo>>(DEFAULT_STAGE_STATUS);

  // Unified LLM Provider State
  const [llmStatus, setLlmStatus] = useState<LLMStatus | null>(null);

  // Dark / Light Theme State
  const [theme, setTheme] = useState<"dark" | "light">(() => {
    if (typeof window !== "undefined") {
      const saved = window.localStorage.getItem("verity-theme");
      if (saved === "light" || saved === "dark") return saved;
    }
    return "dark";
  });

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("light", theme === "light");
    root.classList.toggle("dark", theme === "dark");
    window.localStorage.setItem("verity-theme", theme);
  }, [theme]);

  const handleToggleTheme = () => {
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));
  };

  // Modal & Mobile Navigation states
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [isDossierOpen, setIsDossierOpen] = useState(false);
  const [dossierMarkdown, setDossierMarkdown] = useState("");
  const [isRunningPipeline, setIsRunningPipeline] = useState(false);
  const isRunningPipelineRef = useRef(false);
  const loadRequestIdRef = useRef(0);

  useEffect(() => {
    fetchLLMStatus()
      .then(setLlmStatus)
      .catch((err) => console.warn("Could not fetch initial LLM status:", err));
  }, []);

  const handleToggleProvider = async (provider: "gemini" | "ollama") => {
    try {
      const res = await setLLMProvider(provider);
      setLlmStatus(res.status);
      setGlobalNotification(`LLM engine switched to ${provider.toUpperCase()}`);
      setTimeout(() => setGlobalNotification(null), 3500);
    } catch (err: any) {
      setGlobalError(`Failed to switch LLM engine to ${provider}: ${err.message || err}`);
    }
  };

  // Initial Health & Data Load
  const loadCaseData = useCallback(async (caseId: string) => {
    const requestId = ++loadRequestIdRef.current;
    let healthy = false;
    try {
      healthy = await checkBackendHealth();
      if (requestId === loadRequestIdRef.current && healthy) {
        setIsConnected(true);
      }
    } catch {
      healthy = false;
    }

    try {
      const results = await Promise.allSettled([
        fetchAllCases(),
        fetchCaseSummary(caseId),
        fetchTimeline(caseId),
        fetchContradictions(caseId),
        fetchKnowledgeGraph(caseId),
        fetchEntities(caseId),
      ]);

      if (requestId !== loadRequestIdRef.current) {
        return;
      }

      const [casesRes, summaryRes, timelineRes, contrRes, graphRes, entRes] = results;

      let anySuccess = false;
      if (casesRes.status === "fulfilled" && casesRes.value.length > 0) {
        setCases(casesRes.value);
        anySuccess = true;
      }
      if (summaryRes.status === "fulfilled" && summaryRes.value) {
        setSummary(summaryRes.value);
        anySuccess = true;
      }
      if (timelineRes.status === "fulfilled" && timelineRes.value) {
        setEvents(timelineRes.value.events || []);
        setCotReasoning(timelineRes.value.cot_reasoning || "");
        anySuccess = true;
      }
      if (contrRes.status === "fulfilled" && contrRes.value) {
        setVerifiedContradictions(contrRes.value.verified_contradictions || []);
        setPrunedCandidates(contrRes.value.pruned_candidates || []);
        anySuccess = true;
      }
      if (graphRes.status === "fulfilled" && graphRes.value) {
        setGraphNodes(graphRes.value.nodes || []);
        setGraphEdges(graphRes.value.edges || []);
        anySuccess = true;
      }
      if (entRes.status === "fulfilled" && entRes.value) {
        setEntities(entRes.value || []);
        anySuccess = true;
      }

      const rejectedReasons = results
        .filter((r): r is PromiseRejectedResult => r.status === "rejected")
        .map((r) => r.reason);
      const nonConnectionError = rejectedReasons.find((r) => !isConnectionError(r));

      if (anySuccess) {
        setIsConnected(true);
        setGlobalError(null);
      } else if (nonConnectionError) {
        setIsConnected(true);
        setGlobalError(
          nonConnectionError instanceof Error
            ? nonConnectionError.message
            : String(nonConnectionError)
        );
      } else if (!healthy && !isRunningPipelineRef.current) {
        setIsConnected(false);
      }
    } catch (err: any) {
      if (requestId !== loadRequestIdRef.current) return;
      console.error("Failed to load case data:", err);
      if (isConnectionError(err)) {
        if (!isRunningPipelineRef.current) {
          setIsConnected(false);
        }
      } else {
        setIsConnected(true);
      }
      setGlobalError(err.message || "Failed to load case data from backend.");
    }
  }, []);

  useEffect(() => {
    loadCaseData(activeCaseId);
  }, [activeCaseId, loadCaseData]);

  const handleRunPipeline = async () => {
    isRunningPipelineRef.current = true;
    setIsRunningPipeline(true);
    setIsConnected(true);
    setGlobalError(null);
    setGlobalNotification("Executing Stages 1–7 across case documents...");
    try {
      const res = await runPipeline(activeCaseId, promptVersion);
      await loadCaseData(activeCaseId);
      setGlobalNotification(`Pipeline completed: ${res.message || "Stages 1–7 verified."}`);
      setTimeout(() => setGlobalNotification(null), 4000);
    } catch (err: any) {
      console.error("Pipeline run failed:", err);
      setGlobalNotification(null);
      if (isConnectionError(err)) {
        setIsConnected(false);
      } else {
        setIsConnected(true);
      }
      setGlobalError(err?.message || "Pipeline execution failed.");
    } finally {
      isRunningPipelineRef.current = false;
      setIsRunningPipeline(false);
    }
  };

  const handleRunStage = async (stageNum: number) => {
    isRunningPipelineRef.current = true;
    setIsRunningPipeline(true);
    setIsConnected(true);
    setGlobalError(null);
    setStageStatus((prev) => ({
      ...prev,
      [stageNum]: { ...prev[stageNum], status: "RUNNING" },
    }));

    try {
      await runPipeline(activeCaseId, { prompt_version: promptVersion, stage: stageNum });
      await loadCaseData(activeCaseId);
      setStageStatus((prev) => ({
        ...prev,
        [stageNum]: { ...prev[stageNum], status: "VERIFIED" },
      }));
    } catch (err: any) {
      console.error(`Stage ${stageNum} failed:`, err);
      if (isConnectionError(err)) {
        setIsConnected(false);
      } else {
        setIsConnected(true);
      }
      setStageStatus((prev) => ({
        ...prev,
        [stageNum]: { ...prev[stageNum], status: "ERROR" },
      }));
      setGlobalError(err?.message || `Stage ${stageNum} execution failed.`);
    } finally {
      isRunningPipelineRef.current = false;
      setIsRunningPipeline(false);
    }
  };

  const handleLoadSample = async () => {
    setGlobalError(null);
    setGlobalNotification("Loading Blackwood Heist baseline sample data...");
    try {
      await loadSampleBlackwoodHeist(activeCaseId);
      await loadCaseData(activeCaseId);
      setGlobalNotification("Sample data loaded successfully.");
      setTimeout(() => setGlobalNotification(null), 3000);
    } catch (err: any) {
      console.error("Failed to load sample:", err);
      setGlobalError(err.message || "Failed to reset sample data.");
    }
  };

  const handleOpenDossier = async () => {
    setGlobalError(null);
    try {
      const report = await fetchDossierReport(activeCaseId);
      setDossierMarkdown(report);
      setIsDossierOpen(true);
    } catch (err: any) {
      console.error("Failed to fetch dossier report:", err);
      setGlobalError(err.message || "Failed to load intelligence brief.");
    }
  };

  return (
    <div className="flex h-dvh w-full bg-[#09090B] text-zinc-100 overflow-hidden font-sans select-none">
      {/* 1. Slim Left Sidebar (Drawer on mobile, 240px static on lg+) */}
      <Sidebar
        activeView={activeView}
        setActiveView={setActiveView}
        cases={cases}
        activeCaseId={activeCaseId}
        onSelectCase={setActiveCaseId}
        onOpenUpload={() => setIsUploadOpen(true)}
        onLoadSample={handleLoadSample}
        summary={summary}
        verifiedContradictionsCount={verifiedContradictions.length}
        eventsCount={events.length}
        entitiesCount={entities.length || graphNodes.length}
        isMobileOpen={isMobileSidebarOpen}
        onCloseMobile={() => setIsMobileSidebarOpen(false)}
      />

      {/* 2. Main Canvas Area */}
      <div className="flex-1 min-w-0 flex flex-col h-full overflow-hidden select-text">
        {/* Top Minimal Bar (52px) */}
        <TopBar
          activeView={activeView}
          promptVersion={promptVersion}
          setPromptVersion={setPromptVersion}
          isConnected={isConnected}
          onRetryConnection={() => loadCaseData(activeCaseId)}
          isRunningPipeline={isRunningPipeline}
          onRunPipeline={handleRunPipeline}
          onOpenDossier={handleOpenDossier}
          activeHost={getActiveHost()}
          llmStatus={llmStatus}
          onToggleProvider={handleToggleProvider}
          theme={theme}
          onToggleTheme={handleToggleTheme}
          onOpenMobileMenu={() => setIsMobileSidebarOpen(true)}
        />

        {/* Global Connection / Status Alert Strip */}
        {!isConnected && (
          <div className="bg-rose-500/10 border-b border-rose-500/20 px-3 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-2 text-xs text-rose-300">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
              <span>
                Backend offline at <strong className="font-mono text-rose-200">{getActiveHost()}</strong>. Start server with:{" "}
                <code className="bg-black/40 px-1.5 py-0.5 rounded font-mono text-[11px] text-zinc-300">
                  .\.venv\Scripts\uvicorn src.api:app --reload --port 8000
                </code>
              </span>
            </div>
            <button
              onClick={() => loadCaseData(activeCaseId)}
              className="px-2.5 py-1 rounded bg-rose-500/20 hover:bg-rose-500/30 text-rose-200 font-mono text-[11px] flex items-center gap-1 transition cursor-pointer"
            >
              <RefreshCw className="w-3 h-3" />
              <span>Retry</span>
            </button>
          </div>
        )}

        {/* Global Notification Banner */}
        {globalNotification && (
          <div className="bg-emerald-500/10 border-b border-emerald-500/20 px-3 sm:px-6 py-2 flex items-center justify-between gap-2 text-xs text-emerald-300">
            <div className="flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>{globalNotification}</span>
            </div>
            <button
              onClick={() => setGlobalNotification(null)}
              className="text-emerald-400/60 hover:text-emerald-300 p-0.5"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Global Error Banner */}
        {globalError && (
          <div className="bg-rose-500/10 border-b border-rose-500/20 px-3 sm:px-6 py-2 flex items-center justify-between gap-2 text-xs text-rose-300">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
              <span>{globalError}</span>
            </div>
            <button
              onClick={() => setGlobalError(null)}
              className="text-rose-400/60 hover:text-rose-300 p-0.5"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* View Viewport */}
        <main className="flex-1 overflow-y-auto bg-[#09090B]">
          {activeView === "investigate" && (
            <AskInvestigateView
              activeCaseId={activeCaseId}
              entries={investigationEntries}
              onAddEntry={(entry) => {
                setIsConnected(true);
                setGlobalError((prev) =>
                  prev && prev.includes("Cannot connect to backend") ? null : prev
                );
                setInvestigationEntries((prev) => [entry, ...prev]);
              }}
              onClearEntries={() => setInvestigationEntries([])}
            />
          )}

          {activeView === "contradictions" && (
            <ContradictionsView
              verifiedContradictions={verifiedContradictions}
              prunedCandidates={prunedCandidates}
            />
          )}

          {activeView === "timeline" && (
            <TimelineView events={events} cotReasoning={cotReasoning} />
          )}

          {activeView === "graph" && (
            <EntityGraphView nodes={graphNodes} edges={graphEdges} caseId={activeCaseId} theme={theme} />
          )}

          {activeView === "evaluation" && (
            <PromptEvalView
              summary={summary}
              stageStatus={stageStatus}
              onRunStage={handleRunStage}
              isRunning={isRunningPipeline}
            />
          )}
        </main>
      </div>

      {/* 3. Slide-Over Source Evidence Drawer (Hidden Until Needed) */}
      <SlideOverEvidenceDrawer
        activeCaseId={activeCaseId}
        availableDocs={summary?.documents}
      />

      {/* Upload & Ingestion Modal */}
      <UploadModal
        isOpen={isUploadOpen}
        onClose={() => setIsUploadOpen(false)}
        activeCaseId={activeCaseId}
        onSuccess={(newCaseId) => {
          setActiveCaseId(newCaseId);
          loadCaseData(newCaseId);
        }}
      />

      {/* Dossier Intelligence Report Modal */}
      <DossierReportModal
        isOpen={isDossierOpen}
        onClose={() => setIsDossierOpen(false)}
        markdownContent={dossierMarkdown}
        caseId={activeCaseId}
      />
    </div>
  );
};

export default function App() {
  return (
    <EvidenceFocusProvider>
      <CaseRoom />
    </EvidenceFocusProvider>
  );
}
