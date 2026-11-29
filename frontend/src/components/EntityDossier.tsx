/**
 * frontend/src/components/EntityDossier.tsx
 * Hex-styled filterable dossier of extracted forensic entities with 3px type accent borders
 * and direct evidence citations.
 */

import React, { useState, useMemo } from "react";
import { Entity, EntityType } from "../types/verity";
import { CitationBadge } from "./CitationBadge";
import { useEvidenceFocus } from "../context/EvidenceFocusContext";
import { Search, User, Phone, MapPin, Calendar, DollarSign, Building2, Filter } from "lucide-react";

interface EntityDossierProps {
  entities: Entity[];
}

const TYPE_CONFIG: Record<
  EntityType,
  { label: string; icon: any; color: string; bg: string; borderLeft: string; badgeBorder: string }
> = {
  person: {
    label: "Person",
    icon: User,
    color: "text-purple-300",
    bg: "bg-purple-950/40",
    borderLeft: "border-l-[3px] border-l-purple-400",
    badgeBorder: "border-purple-800/60",
  },
  phone: {
    label: "Phone",
    icon: Phone,
    color: "text-emerald-300",
    bg: "bg-emerald-950/40",
    borderLeft: "border-l-[3px] border-l-emerald-400",
    badgeBorder: "border-emerald-800/60",
  },
  place: {
    label: "Place",
    icon: MapPin,
    color: "text-sky-300",
    bg: "bg-sky-950/40",
    borderLeft: "border-l-[3px] border-l-sky-400",
    badgeBorder: "border-sky-800/60",
  },
  date: {
    label: "Date",
    icon: Calendar,
    color: "text-orange-300",
    bg: "bg-orange-950/40",
    borderLeft: "border-l-[3px] border-l-orange-400",
    badgeBorder: "border-orange-800/60",
  },
  amount: {
    label: "Amount",
    icon: DollarSign,
    color: "text-amber-300",
    bg: "bg-amber-950/40",
    borderLeft: "border-l-[3px] border-l-amber-400",
    badgeBorder: "border-amber-800/60",
  },
  org: {
    label: "Org",
    icon: Building2,
    color: "text-rose-300",
    bg: "bg-rose-950/40",
    borderLeft: "border-l-[3px] border-l-rose-400",
    badgeBorder: "border-rose-800/60",
  },
};

export const EntityDossier: React.FC<EntityDossierProps> = ({ entities }) => {
  const [search, setSearch] = useState("");
  const [selectedType, setSelectedType] = useState<EntityType | "all">("all");
  const { focus, setSelectedEntity, setFocusCitation } = useEvidenceFocus();

  const filteredEntities = useMemo(() => {
    return entities.filter((e) => {
      const matchesSearch =
        e.value.toLowerCase().includes(search.toLowerCase()) ||
        e.entity_id.toLowerCase().includes(search.toLowerCase());
      const matchesType = selectedType === "all" || e.type === selectedType;
      return matchesSearch && matchesType;
    });
  }, [entities, search, selectedType]);

  const handleEntityClick = (entity: Entity) => {
    setSelectedEntity(entity.entity_id);
    if (entity.citations && entity.citations.length > 0) {
      setFocusCitation(entity.citations[0], entity.entity_id);
    }
  };

  return (
    <div className="flex flex-col h-full bg-[#12151E] rounded-lg border border-[#262B3D] overflow-hidden">
      {/* Search & Header */}
      <div className="p-3 border-b border-[#262B3D] space-y-2 shrink-0 bg-[#0B0D12]/40">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Filter className="w-3.5 h-3.5 text-indigo-400" />
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-200">
              Entity Dossier
            </h3>
          </div>
          <span className="text-[11px] font-mono text-slate-400">
            {filteredEntities.length} / {entities.length}
          </span>
        </div>

        {/* Search input */}
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Filter entities, names, phones..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-8 pr-3 py-1.5 bg-[#0B0D12] border border-[#262B3D] rounded text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition font-sans"
          />
        </div>

        {/* Type filter badges */}
        <div className="flex items-center gap-1 overflow-x-auto pb-1 text-[11px]">
          <button
            onClick={() => setSelectedType("all")}
            className={`px-2 py-0.5 rounded text-xs transition ${
              selectedType === "all"
                ? "bg-indigo-600 text-white font-semibold"
                : "bg-[#181C27] text-slate-400 hover:text-slate-200 border border-[#262B3D]"
            }`}
          >
            All
          </button>
          {(Object.keys(TYPE_CONFIG) as EntityType[]).map((type) => {
            const cfg = TYPE_CONFIG[type];
            const isSelected = selectedType === type;
            return (
              <button
                key={type}
                onClick={() => setSelectedType(type)}
                className={`px-2 py-0.5 rounded text-xs transition whitespace-nowrap capitalize ${
                  isSelected
                    ? "bg-[#1F2433] text-white font-semibold border border-indigo-500/60"
                    : "bg-[#181C27] text-slate-400 hover:text-slate-200 border border-[#262B3D]"
                }`}
              >
                {cfg.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Entity list */}
      <div className="flex-1 overflow-y-auto p-2 space-y-2">
        {filteredEntities.length === 0 ? (
          <div className="p-4 text-center text-xs text-slate-500 font-mono">
            No entities match current filter.
          </div>
        ) : (
          filteredEntities.map((entity) => {
            const cfg = TYPE_CONFIG[entity.type] || {
              label: entity.type,
              icon: User,
              color: "text-slate-300",
              bg: "bg-slate-800",
              borderLeft: "border-l-[3px] border-l-slate-400",
              badgeBorder: "border-slate-700",
            };
            const Icon = cfg.icon;
            const isSelected = focus.selectedEntityId === entity.entity_id;

            return (
              <div
                key={entity.entity_id}
                onClick={() => handleEntityClick(entity)}
                className={`p-2.5 rounded border cursor-pointer transition ${cfg.borderLeft} ${
                  isSelected
                    ? "bg-[#1F2433] border-t-indigo-500/60 border-r-indigo-500/60 border-b-indigo-500/60 shadow-xs"
                    : "bg-[#181C27] hover:bg-[#1F2433] border-t-[#262B3D] border-r-[#262B3D] border-b-[#262B3D]"
                }`}
              >
                <div className="flex items-start justify-between gap-2 mb-1.5">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span
                      className={`inline-flex items-center gap-1 px-1.5 py-0.2 rounded text-[10px] font-mono font-medium border uppercase ${cfg.bg} ${cfg.color} ${cfg.badgeBorder}`}
                    >
                      <Icon className="w-2.5 h-2.5" />
                      {cfg.label}
                    </span>
                    <span className="font-semibold text-xs text-slate-100 truncate font-sans">
                      {entity.value}
                    </span>
                  </div>
                  <span className="text-[10px] font-mono text-slate-400 shrink-0">
                    {entity.entity_id}
                  </span>
                </div>

                {/* Citations row */}
                {entity.citations && entity.citations.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1 mt-1">
                    {entity.citations.map((cite, i) => (
                      <CitationBadge key={`${cite.doc_id}-${cite.page}-${i}`} citation={cite} />
                    ))}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
