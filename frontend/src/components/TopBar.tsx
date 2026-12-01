/**
 * frontend/src/components/TopBar.tsx
 * Top Minimal Bar (52px height, #09090B, border-b rgba(255,255,255,0.06)).
 * Displays current view title, subtle prompt selector pill, and connection status.
 */

import React, { useState } from "react";
import { NavView } from "./Sidebar";
import { Play, Loader2, FileDown, WifiOff, Cpu, Cloud, Sparkles, ChevronDown, Sun, Moon, Menu } from "lucide-react";
import { LLMStatus } from "../services/api";

interface TopBarProps {
  activeView: NavView;
  promptVersion: "v1" | "v2" | "v3";
  setPromptVersion: (v: "v1" | "v2" | "v3") => void;
  isConnected: boolean;
  onRetryConnection: () => void;
  isRunningPipeline: boolean;
  onRunPipeline: () => void;
  onOpenDossier: () => void;
  activeHost?: string;
  llmStatus?: LLMStatus | null;
  onToggleProvider?: (provider: "gemini" | "ollama") => void;
  theme: "dark" | "light";
  onToggleTheme: () => void;
  onOpenMobileMenu?: () => void;
}

const VIEW_TITLES: Record<NavView, { title: string; subtitle: string }> = {
  investigate: {
    title: "Ask & Investigate",
    subtitle: "Grounded forensic Q&A with negative constraint enforcement",
  },
  contradictions: {
    title: "Contradictions",
    subtitle: "Two-pass adversarial verification of mutually exclusive claims",
  },
  timeline: {
    title: "Chronological Timeline",
    subtitle: "Temporal deduction sequence with chain-of-thought provenance",
  },
  graph: {
    title: "Entity Graph",
    subtitle: "Extracted intelligence topology and verbatim citation links",
  },
  evaluation: {
    title: "Prompt Eval & Pipeline",
    subtitle: "Ablation benchmark metrics across prompt engineering iterations",
  },
};

export const TopBar: React.FC<TopBarProps> = ({
  activeView,
  promptVersion,
  setPromptVersion,
  isConnected,
  onRetryConnection,
  isRunningPipeline,
  onRunPipeline,
  onOpenDossier,
  activeHost = "http://127.0.0.1:8000",
  llmStatus,
  onToggleProvider,
  theme,
  onToggleTheme,
  onOpenMobileMenu,
}) => {
  const [providerMenuOpen, setProviderMenuOpen] = useState(false);
  const current = VIEW_TITLES[activeView] || {
    title: "Forensic Case Room",
    subtitle: "Intelligence investigation",
  };

  const hostDisplay = activeHost.replace(/^https?:\/\//, "");
  const activeProvider = (llmStatus?.provider || "gemini").toLowerCase();
  const isOllama = activeProvider === "ollama";

  return (
    <header className="h-[52px] shrink-0 bg-[#09090B] border-b border-white/[0.06] px-3 sm:px-6 flex items-center justify-between gap-2 z-10">
      {/* Hamburger + View Title & Subtitle */}
      <div className="flex items-center gap-2 sm:gap-3 min-w-0">
        {onOpenMobileMenu && (
          <button
            onClick={onOpenMobileMenu}
            className="lg:hidden p-1.5 -ml-1 rounded-md text-zinc-300 hover:text-white hover:bg-white/[0.08] border border-white/[0.08] transition shrink-0"
            aria-label="Open menu"
            title="Open navigation menu"
          >
            <Menu className="w-4 h-4" />
          </button>
        )}
        <h2 className="text-xs sm:text-sm font-semibold text-zinc-100 truncate">
          {current.title}
        </h2>
        <span className="hidden xl:inline-block text-zinc-600 font-mono text-xs">/</span>
        <span className="hidden xl:inline-block text-xs text-zinc-400 truncate">
          {current.subtitle}
        </span>
      </div>

      {/* Right Controls */}
      <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
        {/* LLM Provider Status Badge & Toggle */}
        <div className="relative">
          <button
            onClick={() => setProviderMenuOpen(!providerMenuOpen)}
            className={`flex items-center gap-1 sm:gap-1.5 px-2 sm:px-2.5 py-1 rounded text-[11px] font-mono border transition cursor-pointer ${
              isOllama
                ? "bg-amber-500/10 border-amber-500/25 text-amber-300 hover:bg-amber-500/20"
                : "bg-sky-500/10 border-sky-500/25 text-sky-300 hover:bg-sky-500/20"
            }`}
            title={`Active LLM Engine: ${activeProvider.toUpperCase()} (${llmStatus?.model || "default"}). Click to toggle provider.`}
          >
            {isOllama ? (
              <Cpu className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            ) : (
              <Cloud className="w-3.5 h-3.5 text-sky-400 shrink-0" />
            )}
            <span className="font-medium uppercase hidden sm:inline">
              {isOllama ? "Ollama (Local)" : "Gemini (Cloud)"}
            </span>
            <span className="font-medium uppercase sm:hidden">
              {isOllama ? "Ollama" : "Gemini"}
            </span>
            <ChevronDown className="w-2.5 h-2.5 opacity-60" />
          </button>

          {/* Provider Dropdown Menu */}
          {providerMenuOpen && (
            <div className="absolute right-0 mt-1.5 w-60 bg-[#141417] border border-white/[0.1] rounded-lg shadow-2xl p-1.5 z-50 text-xs font-sans animate-in fade-in zoom-in-95 duration-100">
              <div className="px-2 py-1 border-b border-white/[0.06] mb-1">
                <span className="text-[10px] font-mono text-zinc-400 uppercase tracking-wider">
                  Select Unified LLM Engine
                </span>
              </div>

              {/* Gemini Option */}
              <button
                onClick={() => {
                  onToggleProvider?.("gemini");
                  setProviderMenuOpen(false);
                }}
                className={`w-full flex items-center justify-between p-2 rounded text-left transition ${
                  !isOllama
                    ? "bg-sky-500/15 text-sky-200 border border-sky-500/30 font-medium"
                    : "text-zinc-300 hover:bg-white/[0.06] hover:text-white"
                }`}
              >
                <div className="flex items-center gap-2">
                  <Cloud className="w-3.5 h-3.5 text-sky-400" />
                  <div>
                    <div className="font-medium text-xs">Google Gemini</div>
                    <div className="text-[10px] text-zinc-400">Cloud API &bull; Multi-tier reasoning</div>
                  </div>
                </div>
                {!isOllama && <span className="w-1.5 h-1.5 rounded-full bg-sky-400" />}
              </button>

              {/* Ollama Option */}
              <button
                onClick={() => {
                  onToggleProvider?.("ollama");
                  setProviderMenuOpen(false);
                }}
                disabled={llmStatus ? !llmStatus.ollama_available : false}
                title={
                  llmStatus && !llmStatus.ollama_available
                    ? "Ollama daemon is not running on port 11434. Install & run 'ollama serve' + 'ollama pull qwen2.5:7b' first."
                    : "Switch to local Ollama zero-quota inference"
                }
                className={`w-full flex items-center justify-between p-2 rounded text-left transition mt-1 ${
                  llmStatus && !llmStatus.ollama_available
                    ? "opacity-55 cursor-not-allowed text-zinc-400"
                    : isOllama
                    ? "bg-amber-500/15 text-amber-200 border border-amber-500/30 font-medium"
                    : "text-zinc-300 hover:bg-white/[0.06] hover:text-white cursor-pointer"
                }`}
              >
                <div className="flex items-center gap-2">
                  <Cpu className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  <div>
                    <div className="font-medium text-xs flex items-center gap-1.5">
                      <span>Ollama Local</span>
                      {llmStatus && !llmStatus.ollama_available && (
                        <span className="text-[9px] px-1 py-0.2 rounded bg-rose-500/20 text-rose-300 border border-rose-500/30 font-mono">
                          Offline
                        </span>
                      )}
                    </div>
                    <div className="text-[10px] text-zinc-400">
                      {llmStatus && !llmStatus.ollama_available
                        ? "Not running on :11434"
                        : "Zero-quota local \u2022 20+ PDFs"}
                    </div>
                  </div>
                </div>
                {isOllama && llmStatus?.ollama_available && (
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                )}
              </button>
            </div>
          )}
        </div>

        {/* Backend Connectivity Status */}
        <div className="flex items-center">
          {isConnected ? (
            <div
              className="hidden md:flex items-center gap-1.5 px-2 py-1 rounded bg-emerald-500/10 border border-emerald-500/20 text-[11px] text-emerald-400 font-mono"
              title={`Backend API connected at ${activeHost}`}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              <span>{hostDisplay}</span>
            </div>
          ) : (
            <button
              onClick={onRetryConnection}
              className="flex items-center gap-1.5 px-2 py-1 rounded bg-rose-500/10 border border-rose-500/30 text-[11px] text-rose-300 font-mono hover:bg-rose-500/20 transition cursor-pointer"
              title="Backend unreachable. Click to retry connection."
            >
              <WifiOff className="w-3 h-3 text-rose-400" />
              <span className="hidden sm:inline">Offline · Retry</span>
              <span className="sm:hidden">Retry</span>
            </button>
          )}
        </div>

        {/* Prompt Model Selector Segmented Pill */}
        <div className="hidden sm:flex items-center bg-[#111113] border border-white/[0.08] rounded p-0.5 text-xs font-mono">
          <button
            onClick={() => setPromptVersion("v1")}
            className={`px-2 py-0.5 rounded transition ${
              promptVersion === "v1"
                ? "bg-violet-600/30 text-violet-200 border border-violet-500/30 font-medium"
                : "text-zinc-500 hover:text-zinc-300"
            }`}
            title="v1: Direct Few-Shot (Baseline)"
          >
            v1
          </button>
          <button
            onClick={() => setPromptVersion("v2")}
            className={`px-2 py-0.5 rounded transition ${
              promptVersion === "v2"
                ? "bg-violet-600/30 text-violet-200 border border-violet-500/30 font-medium"
                : "text-zinc-500 hover:text-zinc-300"
            }`}
            title="v2: Grounded Citations (100% Recall)"
          >
            v2
          </button>
          <button
            onClick={() => setPromptVersion("v3")}
            className={`px-2 py-0.5 rounded transition ${
              promptVersion === "v3"
                ? "bg-violet-600/30 text-violet-200 border border-violet-500/30 font-medium"
                : "text-zinc-500 hover:text-zinc-300"
            }`}
            title="v3: Chain-of-Thought + Adversarial Verification"
          >
            v3
          </button>
        </div>

        {/* Dark / Light Mode Toggle */}
        <button
          onClick={onToggleTheme}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-white/[0.06] hover:bg-white/[0.12] text-zinc-200 hover:text-white border border-white/[0.1] text-xs font-medium transition cursor-pointer shadow-xs"
          title={theme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode"}
          aria-label={theme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode"}
        >
          {theme === "dark" ? (
            <>
              <Sun className="w-3.5 h-3.5 text-amber-400" />
              <span className="hidden md:inline">Light</span>
            </>
          ) : (
            <>
              <Moon className="w-3.5 h-3.5 text-violet-400" />
              <span className="hidden md:inline">Dark</span>
            </>
          )}
        </button>

        {/* Export Case Dossier Button */}
        <button
          onClick={onOpenDossier}
          className="flex items-center gap-1.5 px-2 sm:px-2.5 py-1.5 rounded bg-white/[0.06] hover:bg-white/[0.12] text-zinc-200 hover:text-white border border-white/[0.1] text-xs font-medium transition cursor-pointer shadow-xs"
          title="Export complete case intelligence report in Markdown & Print-Ready PDF"
          aria-label="Export Dossier"
        >
          <FileDown className="w-3.5 h-3.5 text-violet-400" />
          <span className="hidden sm:inline">Export Dossier</span>
        </button>

        {/* Run Pipeline Button */}
        <button
          onClick={onRunPipeline}
          disabled={isRunningPipeline}
          className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white text-xs font-medium transition shadow-xs cursor-pointer"
          title="Run pipeline stages 1-7 on current case documents"
        >
          {isRunningPipeline ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span className="hidden sm:inline">Running...</span>
            </>
          ) : (
            <>
              <Play className="w-3.5 h-3.5 fill-current" />
              <span className="hidden sm:inline">Run Pipeline</span>
              <span className="sm:hidden">Run</span>
            </>
          )}
        </button>
      </div>
    </header>
  );
};
