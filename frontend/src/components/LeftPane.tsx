/**
 * frontend/src/components/LeftPane.tsx
 * Left column of the 3-Pane Case Room: Prompt Ablation stats, Entity Dossier, and Grounded Q&A.
 */

import React from "react";
import { CaseSummary, Entity } from "../types/verity";
import { PromptAblationCard } from "./PromptAblationCard";
import { EntityDossier } from "./EntityDossier";
import { GroundedQA } from "./GroundedQA";

interface LeftPaneProps {
  summary: CaseSummary | null;
  entities: Entity[];
  activeCaseId: string;
  onOpenBenchmarkTab: () => void;
  onAskQuestion?: (q: string) => Promise<any>;
  isAsking?: boolean;
}

export const LeftPane: React.FC<LeftPaneProps> = ({
  summary,
  entities,
  activeCaseId,
  onOpenBenchmarkTab,
  onAskQuestion,
  isAsking = false,
}) => {
  return (
    <div className="w-[380px] shrink-0 border-r border-[#262B3D] bg-[#12151E] flex flex-col h-full overflow-hidden p-3 gap-3">
      {/* 1. Prompt Ablation Quick Metrics */}
      <div className="shrink-0">
        <PromptAblationCard
          summary={summary}
          onOpenBenchmarkTab={onOpenBenchmarkTab}
        />
      </div>

      {/* 2. Filterable Entity Dossier */}
      <div className="flex-1 min-h-[220px] overflow-hidden">
        <EntityDossier entities={entities} />
      </div>

      {/* 3. Grounded Q&A Interface */}
      <div className="shrink-0">
        <GroundedQA
          caseId={activeCaseId}
          onAskQuestion={onAskQuestion}
          isAsking={isAsking}
        />
      </div>
    </div>
  );
};
