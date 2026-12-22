"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeftRight,
  BarChart3,
  BookOpen,
  Check,
  Copy,
  FastForward,
  HelpCircle,
  ImageDown,
  Lock,
  Map as MapIcon,
  RotateCcw,
  Save,
  Shield,
  Swords,
  Undo2,
  Users,
  Wand2,
} from "lucide-react";
import {
  DraftMode,
  DraftState,
  GlobalBpRule,
  Lane,
  SavedAnalysisRecord,
  SavedDraftRecord,
  SavedMapRecord,
  SquadProfile,
  TacticalMapState,
  TeamSide,
} from "@/lib/types";
import {
  advanceGlobalBpGame,
  applyDraftHeroSelection,
  autoFillRemainingDraft,
  createInitialDraftState,
  getCurrentStep,
  getDraftSteps,
  getMaxBansPerTeam,
  getSideTeamName,
  getUnavailableHeroes,
  isDraftComplete,
  isUltimateBattle,
  reassignPickLane,
  renameTeamForSide,
  resetCurrentGameDraft,
  setSeriesGameWinner,
  swapTeamSides,
  undoLastDraftStep,
} from "@/lib/draftEngine";
import { compareDraft } from "@/lib/coachEngine";
import {
  buildCompAnalysisTextSummary,
  buildDraftTextSummary,
  exportCompReportAsPng,
  exportDraftAsPng,
} from "@/lib/exportDraft";
import {
  DEFAULT_SQUAD_PROFILES,
  loadActiveSquadId,
  loadSquadProfiles,
  saveActiveSquadId,
  saveSquadProfiles,
} from "@/lib/squadStore";
import { META_DATASET } from "@/lib/heroData";
import {
  CompactMobileDraftStrip,
  TeamDraftColumn,
} from "@/components/TeamDraftColumn";
import { HeroPickerGrid } from "@/components/HeroPickerGrid";
import { CompAnalyzer } from "@/components/CompAnalyzer";
import { SquadManager } from "@/components/SquadManager";
import { MetaExplorer } from "@/components/MetaExplorer";
import { GlobalBpSeriesBar } from "@/components/GlobalBpSeriesBar";
import { DraftTimer } from "@/components/DraftTimer";
import {
  createInitialMapState,
  syncDraftHeroesIntoMapState,
  TacticalMapBoard,
} from "@/components/TacticalMapBoard";
import { SavedLibraryModal } from "@/components/SavedLibraryModal";
import { QuickGuideModal } from "@/components/QuickGuideModal";
import {
  createSavedAnalysisRecord,
  createSavedDraftRecord,
  createSavedMapRecord,
  loadAutosavedDraft,
  loadAutosavedMap,
  loadSavedAnalyses,
  loadSavedDrafts,
  loadSavedMaps,
  persistSavedAnalyses,
  persistSavedDrafts,
  persistSavedMaps,
  saveAutosavedDraft,
  saveAutosavedMap,
} from "@/lib/saveStore";

type ActiveTab = "draft" | "analysis" | "map" | "squad" | "meta";

export function DraftCoachApp() {
  const [activeTab, setActiveTab] = useState<ActiveTab>("draft");
  const [draftState, setDraftState] = useState<DraftState>(() =>
    createInitialDraftState("tournament-bp", "blue", {
      globalBpEnabled: false,
      globalBpRule: "per-team",
      maxGames: 5,
    })
  );
  const [selectedHeroId, setSelectedHeroId] = useState<string | null>(null);
  const [mobileBoardExpanded, setMobileBoardExpanded] = useState(false);
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [exportingPng, setExportingPng] = useState(false);

  // Lifted Tactical Map state (persists across tab switches & reloads)
  const [mapState, setMapState] = useState<TacticalMapState>(() =>
    createInitialMapState([], [], "level-1")
  );

  // Saved Drafts, Comp Reports & Map Playbooks library
  const [savedDrafts, setSavedDrafts] = useState<SavedDraftRecord[]>([]);
  const [savedMaps, setSavedMaps] = useState<SavedMapRecord[]>([]);
  const [savedAnalyses, setSavedAnalyses] = useState<SavedAnalysisRecord[]>([]);
  const [saveModalOpen, setSaveModalOpen] = useState(false);
  const [saveModalTab, setSaveModalTab] = useState<
    "drafts" | "maps" | "analyses"
  >("drafts");
  const [guideOpen, setGuideOpen] = useState(false);
  const hydratedRef = useRef(false);

  // Squad profiles
  const [squadProfiles, setSquadProfiles] = useState<SquadProfile[]>(
    DEFAULT_SQUAD_PROFILES
  );
  const [activeSquadId, setActiveSquadId] = useState<string>(
    DEFAULT_SQUAD_PROFILES[0].id
  );

  // Hydrate persisted squad settings, auto-saved session, saved library & register Service Worker
  useEffect(() => {
    setSquadProfiles(loadSquadProfiles());
    setActiveSquadId(loadActiveSquadId());
    setSavedDrafts(loadSavedDrafts());
    setSavedMaps(loadSavedMaps());
    setSavedAnalyses(loadSavedAnalyses());

    const restoredDraft = loadAutosavedDraft();
    if (restoredDraft) {
      prevPicksSigRef.current = [
        ...restoredDraft.bluePicks.map((p) => `b:${p.assignedLane}:${p.heroId}`),
        ...restoredDraft.redPicks.map((p) => `r:${p.assignedLane}:${p.heroId}`),
      ].join("|");
      setDraftState(restoredDraft);
    }
    const restoredMap = loadAutosavedMap();
    if (restoredMap) {
      setMapState(restoredMap);
    }
    hydratedRef.current = true;

    if (
      "serviceWorker" in navigator &&
      (window.location.protocol === "https:" ||
        window.location.hostname === "localhost" ||
        window.location.hostname === "127.0.0.1")
    ) {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        // silent fail in dev or restricted browsers
      });
    }
  }, []);

  // Auto-save live draft & map whenever they change after hydration
  useEffect(() => {
    if (!hydratedRef.current) return;
    saveAutosavedDraft(draftState);
  }, [draftState]);

  useEffect(() => {
    if (!hydratedRef.current) return;
    saveAutosavedMap(mapState);
  }, [mapState]);

  // Sync live draft heroes into tactical map tokens whenever draft picks change
  const draftPicksSignature = useMemo(
    () =>
      [
        ...draftState.bluePicks.map((p) => `b:${p.assignedLane}:${p.heroId}`),
        ...draftState.redPicks.map((p) => `r:${p.assignedLane}:${p.heroId}`),
      ].join("|"),
    [draftState.bluePicks, draftState.redPicks]
  );
  const prevPicksSigRef = useRef<string>("");

  useEffect(() => {
    if (!hydratedRef.current) return;
    if (prevPicksSigRef.current === draftPicksSignature) return;
    prevPicksSigRef.current = draftPicksSignature;
    setMapState((prev) =>
      syncDraftHeroesIntoMapState(
        prev,
        draftState.bluePicks,
        draftState.redPicks
      )
    );
  }, [draftPicksSignature, draftState.bluePicks, draftState.redPicks]);

  const activeSquad = useMemo(
    () =>
      squadProfiles.find((s) => s.id === activeSquadId) ?? squadProfiles[0],
    [squadProfiles, activeSquadId]
  );

  const steps = useMemo(() => getDraftSteps(draftState.mode), [draftState.mode]);
  const currentStep = useMemo(() => getCurrentStep(draftState), [draftState]);
  const draftComplete = isDraftComplete(draftState);
  const ultimateBattle = isUltimateBattle(draftState);

  const blueTeamName = getSideTeamName(draftState, "blue");
  const redTeamName = getSideTeamName(draftState, "red");

  const { blueGlobalLocked, redGlobalLocked } = useMemo(
    () => getUnavailableHeroes(draftState),
    [draftState]
  );

  const comparison = useMemo(() => compareDraft(draftState), [draftState]);

  const handleConfirmHero = useCallback((heroId: string) => {
    setDraftState((prev) => applyDraftHeroSelection(prev, heroId));
    setSelectedHeroId(null);
  }, []);

  const handleModeChange = (mode: DraftMode) => {
    setDraftState((prev) =>
      createInitialDraftState(mode, prev.userSide, {
        globalBpEnabled: prev.globalBpEnabled,
        globalBpRule: prev.globalBpRule,
        maxGames: prev.maxGames,
        teamAName: prev.teamAName,
        teamBName: prev.teamBName,
        blueTeamKey: prev.blueTeamKey,
      })
    );
    setSelectedHeroId(null);
  };

  const handleToggleGlobalBp = () => {
    setDraftState((prev) => {
      const nextEnabled = !prev.globalBpEnabled;
      return {
        ...prev,
        globalBpEnabled: nextEnabled,
        maxGames: nextEnabled && prev.maxGames < 2 ? 5 : prev.maxGames,
        gameNumber: nextEnabled ? prev.gameNumber : 1,
        seriesHistory: nextEnabled ? prev.seriesHistory : [],
      };
    });
  };

  const handleGlobalBpRuleChange = (globalBpRule: GlobalBpRule) => {
    setDraftState((prev) => ({ ...prev, globalBpRule }));
  };

  const handleSideChange = (userSide: TeamSide | "both") => {
    setDraftState((prev) => ({ ...prev, userSide }));
  };

  const handleMaxGamesChange = (rawGames: number) => {
    const maxGames = Math.max(2, Math.min(9, rawGames));
    setDraftState((prev) => ({
      ...prev,
      maxGames,
      gameNumber: Math.min(prev.gameNumber, maxGames),
    }));
  };

  const handleLaneChange = (side: TeamSide, heroId: string, lane: Lane) => {
    setDraftState((prev) => reassignPickLane(prev, side, heroId, lane));
  };

  const handleRenameTeam = (side: TeamSide, name: string) => {
    setDraftState((prev) => renameTeamForSide(prev, side, name));
  };

  const handleSwapSides = () => {
    setDraftState((prev) => swapTeamSides(prev));
  };

  const handleAutoFillDraft = (resetIfComplete = false) => {
    setDraftState((prev) => {
      const base =
        resetIfComplete && isDraftComplete(prev)
          ? resetCurrentGameDraft(prev)
          : prev;
      return autoFillRemainingDraft(base);
    });
    setSelectedHeroId(null);
  };

  const handleCopySummary = async () => {
    const text = buildDraftTextSummary(draftState, comparison);
    try {
      await navigator.clipboard.writeText(text);
      setCopiedSummary(true);
      setTimeout(() => setCopiedSummary(false), 2000);
    } catch {
      // fallback
    }
  };

  const handleExportPng = async () => {
    setExportingPng(true);
    try {
      await exportDraftAsPng(draftState, comparison);
    } finally {
      setExportingPng(false);
    }
  };

  const handleUpdateSquads = (next: SquadProfile[]) => {
    setSquadProfiles(next);
    saveSquadProfiles(next);
  };

  const handleSelectActiveSquad = (id: string) => {
    setActiveSquadId(id);
    saveActiveSquadId(id);
  };

  // --- Save / Load Library Handlers ---
  const openSaveModal = (tab: "drafts" | "maps" | "analyses") => {
    setSaveModalTab(tab);
    setSaveModalOpen(true);
  };

  const handleSaveDraft = (name: string, includeMap: boolean) => {
    const rec = createSavedDraftRecord(
      name,
      draftState,
      includeMap ? mapState : undefined
    );
    setSavedDrafts((prev) => {
      const next = [rec, ...prev];
      persistSavedDrafts(next);
      return next;
    });
  };

  const handleLoadDraft = (rec: SavedDraftRecord) => {
    const clonedDraft = JSON.parse(JSON.stringify(rec.draftState)) as DraftState;
    setDraftState(clonedDraft);
    setSelectedHeroId(null);
    if (rec.mapState) {
      const clonedMap = JSON.parse(
        JSON.stringify(rec.mapState)
      ) as TacticalMapState;
      prevPicksSigRef.current = [
        ...clonedDraft.bluePicks.map((p) => `b:${p.assignedLane}:${p.heroId}`),
        ...clonedDraft.redPicks.map((p) => `r:${p.assignedLane}:${p.heroId}`),
      ].join("|");
      setMapState(clonedMap);
    }
    setActiveTab("draft");
  };

  const handleDeleteDraft = (id: string) => {
    setSavedDrafts((prev) => {
      const next = prev.filter((r) => r.id !== id);
      persistSavedDrafts(next);
      return next;
    });
  };

  const handleSaveMap = (name: string) => {
    const rec = createSavedMapRecord(name, blueTeamName, redTeamName, mapState);
    setSavedMaps((prev) => {
      const next = [rec, ...prev];
      persistSavedMaps(next);
      return next;
    });
  };

  const handleLoadMap = (rec: SavedMapRecord) => {
    const clonedMap = JSON.parse(JSON.stringify(rec.mapState)) as TacticalMapState;
    setMapState(clonedMap);
    setActiveTab("map");
  };

  const handleDeleteMap = (id: string) => {
    setSavedMaps((prev) => {
      const next = prev.filter((r) => r.id !== id);
      persistSavedMaps(next);
      return next;
    });
  };

  const handleSaveAnalysis = (name: string) => {
    const rec = createSavedAnalysisRecord(
      name,
      blueTeamName,
      redTeamName,
      draftState,
      comparison
    );
    setSavedAnalyses((prev) => {
      const next = [rec, ...prev];
      persistSavedAnalyses(next);
      return next;
    });
  };

  const handleLoadAnalysis = (rec: SavedAnalysisRecord) => {
    const clonedDraft = JSON.parse(
      JSON.stringify(rec.draftState)
    ) as DraftState;
    setDraftState(clonedDraft);
    setSelectedHeroId(null);
    setActiveTab("analysis");
  };

  const handleDeleteAnalysis = (id: string) => {
    setSavedAnalyses((prev) => {
      const next = prev.filter((r) => r.id !== id);
      persistSavedAnalyses(next);
      return next;
    });
  };

  const handleCopyCompReport = async () => {
    const text = buildCompAnalysisTextSummary(draftState, comparison);
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // fallback
    }
  };

  const handleExportCompReportPng = async () => {
    await exportCompReportAsPng(draftState, comparison);
  };

  const handleImportLibrary = (
    importedDrafts: SavedDraftRecord[],
    importedMaps: SavedMapRecord[],
    importedAnalyses: SavedAnalysisRecord[] = []
  ) => {
    if (importedDrafts.length > 0) {
      setSavedDrafts((prev) => {
        const existingIds = new Set(prev.map((d) => d.id));
        const merged = [
          ...importedDrafts.filter((d) => !existingIds.has(d.id)),
          ...prev,
        ];
        persistSavedDrafts(merged);
        return merged;
      });
    }
    if (importedMaps.length > 0) {
      setSavedMaps((prev) => {
        const existingIds = new Set(prev.map((m) => m.id));
        const merged = [
          ...importedMaps.filter((m) => !existingIds.has(m.id)),
          ...prev,
        ];
        persistSavedMaps(merged);
        return merged;
      });
    }
    if (importedAnalyses.length > 0) {
      setSavedAnalyses((prev) => {
        const existingIds = new Set(prev.map((a) => a.id));
        const merged = [
          ...importedAnalyses.filter((a) => !existingIds.has(a.id)),
          ...prev,
        ];
        persistSavedAnalyses(merged);
        return merged;
      });
    }
  };

  const maxBansPerTeam = getMaxBansPerTeam(draftState.mode);
  const totalLockedPicks =
    draftState.bluePicks.length + draftState.redPicks.length;
  const timerStepKey = `${draftState.mode}-${draftState.gameNumber}-${draftState.currentStepIndex}`;

  return (
    <div
      className={`min-h-screen hok-bg flex flex-col lg:pb-6 ${
        activeTab === "draft" && selectedHeroId ? "pb-36" : "pb-20"
      }`}
    >
      {/* Top Esports Navigation Header */}
      <header className="sticky top-0 z-40 bg-obsidian-950/92 backdrop-blur-xl border-b border-slate-800/80 relative">
        <div className="max-w-[1560px] mx-auto px-3 sm:px-5 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
          {/* Brand */}
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-b from-obsidian-800 to-obsidian-950 border border-gold-400/55 p-1.5 flex items-center justify-center shadow-gold-glow shrink-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/icons/hok-logo.png"
                alt="Honor of Kings Logo"
                className="w-full h-full object-contain"
              />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h1 className="text-sm sm:text-base font-black tracking-tight text-white">
                  HoK Draft Studio
                </h1>
                <span className="text-[9px] font-black uppercase px-1.5 py-0.5 rounded-md bg-gold-500/20 border border-gold-400/40 text-gold-300">
                  Global
                </span>
              </div>
              <p className="text-[10px] text-slate-400 hidden sm:block">
                {META_DATASET.patchVersion} · 118 Heroes · 73 Items · 6/8/10 Bans & Global BP
              </p>
            </div>
          </div>

          {/* Desktop Primary Tabs */}
          <nav className="hidden lg:flex items-center gap-1 bg-obsidian-900/95 border border-slate-800/90 p-1 rounded-xl shadow-inner">
            {(
              [
                { id: "draft", label: "Live Draft Studio", icon: Swords },
                { id: "analysis", label: "Comp & Matchups", icon: BarChart3 },
                { id: "map", label: "Map Coach", icon: MapIcon },
                { id: "squad", label: "Squad & Hero Pool", icon: Users },
                { id: "meta", label: "Global Meta Guide", icon: BookOpen },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    isActive
                      ? "bg-gradient-to-b from-gold-400 to-gold-500 text-obsidian-950 shadow-gold-glow"
                      : "text-slate-300 hover:text-white hover:bg-obsidian-800/80"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                  {tab.id === "analysis" && totalLockedPicks > 0 && (
                    <span
                      className={`text-[9px] font-black px-1.5 py-0.5 rounded-full leading-none ${
                        isActive
                          ? "bg-obsidian-950/20 text-obsidian-950"
                          : totalLockedPicks === 10
                          ? "bg-emerald-500/20 text-emerald-300"
                          : "bg-slate-700/80 text-slate-300"
                      }`}
                    >
                      {totalLockedPicks}/10
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Right Controls: Mode, Global BP, Side */}
          <div className="flex items-center gap-1.5 flex-wrap w-full sm:w-auto">
            <select
              name="draftMode"
              aria-label="Draft Mode"
              value={draftState.mode}
              onChange={(e) => handleModeChange(e.target.value as DraftMode)}
              className="flex-1 sm:flex-none min-w-0 h-8 bg-obsidian-900 hover:bg-obsidian-800 border border-slate-700/80 rounded-xl px-2.5 text-[11px] font-bold text-slate-100 focus:outline-none focus:border-gold-400 cursor-pointer transition-colors"
            >
              <option value="ranked-6ban">Ranked (6 Bans)</option>
              <option value="tournament-bp">Custom / Tournament (8 Bans)</option>
              <option value="peak-10ban">Peak Tournament (10 Bans)</option>
            </select>

            <button
              type="button"
              onClick={handleToggleGlobalBp}
              title="Enable multi-game Global Ban/Pick (Fearless Draft) hero lockouts"
              className={`h-8 inline-flex items-center gap-1.5 px-2.5 rounded-xl text-[11px] font-extrabold border transition-all ${
                draftState.globalBpEnabled
                  ? "bg-amber-500/20 border-amber-400 text-amber-300 shadow-gold-glow"
                  : "bg-obsidian-900 hover:bg-obsidian-800 border-slate-700/80 text-slate-300 hover:border-slate-500"
              }`}
            >
              <Lock className="w-3 h-3" />
              <span>
                Global BP{draftState.globalBpEnabled ? ` (${draftState.maxGames}G)` : ""}
              </span>
            </button>

            <select
              name="userSide"
              aria-label="Your Side"
              value={draftState.userSide}
              onChange={(e) =>
                handleSideChange(e.target.value as TeamSide | "both")
              }
              className="h-8 bg-obsidian-900 hover:bg-obsidian-800 border border-slate-700/80 rounded-xl px-2.5 text-[11px] font-bold text-slate-100 focus:outline-none focus:border-gold-400 cursor-pointer transition-colors"
            >
              <option value="blue">My Side: Blue</option>
              <option value="red">My Side: Red</option>
              <option value="both">Draft Both</option>
            </select>

            <button
              type="button"
              onClick={() => setGuideOpen(true)}
              title="How to use HoK Draft Studio"
              className="h-8 inline-flex items-center gap-1 px-2.5 rounded-xl bg-obsidian-900 hover:bg-obsidian-800 border border-slate-700/80 hover:border-gold-400/50 text-[11px] font-bold text-slate-200 hover:text-gold-300 transition-colors"
            >
              <HelpCircle className="w-3.5 h-3.5 text-gold-400" />
              <span>Guide</span>
            </button>
          </div>
        </div>
        {/* Subtle Gold Bottom Hairline Accent */}
        <div className="h-px w-full bg-gradient-to-r from-transparent via-gold-500/35 to-transparent" />
      </header>

      {/* Main Content Container */}
      <main className="flex-1 max-w-[1640px] w-full mx-auto px-3 sm:px-5 pt-3 sm:pt-4 space-y-3">
        {/* Global Turn, Timer & Export Command Bar */}
        {activeTab === "draft" && (
          <div className="glass-panel rounded-2xl p-3 border border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
            <div className="flex items-center gap-3 min-w-0">
              <div
                className={`px-2.5 py-1.5 rounded-xl text-[11px] font-black uppercase tracking-wider shrink-0 border ${
                  !currentStep
                    ? "bg-emerald-500/20 border-emerald-400/50 text-emerald-300"
                    : currentStep.action === "ban"
                    ? "bg-red-500/20 border-red-400/50 text-red-300"
                    : currentStep.team === "blue"
                    ? "bg-blue-500/20 border-blue-400/50 text-blue-300"
                    : "bg-rose-500/20 border-rose-400/50 text-rose-300"
                }`}
              >
                {currentStep ? currentStep.label : "Draft Locked"}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  {draftState.globalBpEnabled && (
                    <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-md bg-amber-500/20 border border-amber-400/40 text-amber-300">
                      Game {draftState.gameNumber}/{draftState.maxGames}
                      {ultimateBattle ? " · ULTIMATE BATTLE (All Unlocked)" : ""}
                    </span>
                  )}
                  <span className="text-xs text-slate-300 truncate">
                    <span className="text-blueTeam-400 font-bold">
                      {blueTeamName} {comparison.blueWinProb}%
                    </span>{" "}
                    ·{" "}
                    <span className="text-redTeam-400 font-bold">
                      {redTeamName} {100 - comparison.blueWinProb}%
                    </span>{" "}
                    ·{" "}
                    <span className="text-slate-400 tabular-nums">
                      Step {Math.min(draftState.currentStepIndex + 1, steps.length)}/
                      {steps.length}
                    </span>
                  </span>
                </div>
                {/* Visual Step-by-Step Ban/Pick Timeline */}
                <div
                  className="flex items-center gap-1 mt-1.5 max-w-sm"
                  aria-label="Draft step progress"
                >
                  {steps.map((s) => {
                    const done = s.index < draftState.currentStepIndex;
                    const active = s.index === draftState.currentStepIndex;
                    const color =
                      s.action === "ban"
                        ? done
                          ? "bg-red-500/75"
                          : active
                          ? "bg-amber-400 ring-2 ring-amber-400/40"
                          : "bg-slate-800"
                        : s.team === "blue"
                        ? done
                          ? "bg-blueTeam-400"
                          : active
                          ? "bg-blue-300 ring-2 ring-blue-400/50"
                          : "bg-slate-800"
                        : done
                        ? "bg-redTeam-400"
                        : active
                        ? "bg-rose-300 ring-2 ring-rose-400/50"
                        : "bg-slate-800";
                    return (
                      <span
                        key={s.index}
                        title={s.label}
                        className={`h-1.5 flex-1 rounded-full transition-all duration-300 ${color} ${
                          active ? "scale-y-125" : ""
                        }`}
                      />
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Quick Action Buttons: Timer, Auto Fill, Swap, Save, PNG, Copy, Undo, Reset */}
            <div className="flex items-center gap-1.5 flex-wrap">
              <DraftTimer stepKey={timerStepKey} disabled={draftComplete} />

              <button
                type="button"
                disabled={draftComplete}
                onClick={() => handleAutoFillDraft(false)}
                title="Automatically fill all remaining bans & picks with realistic Global meta heroes for quick testing"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/45 text-[11px] font-extrabold text-emerald-300 disabled:opacity-40 transition-colors"
              >
                <Wand2 className="w-3.5 h-3.5" />
                <span>Auto Fill</span>
              </button>

              {!draftState.globalBpEnabled && (
                <button
                  type="button"
                  onClick={handleSwapSides}
                  title="Swap Blue and Red team names"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-obsidian-900 hover:bg-obsidian-700 border border-slate-700 text-[11px] font-bold text-slate-200"
                >
                  <ArrowLeftRight className="w-3.5 h-3.5 text-gold-400" />
                  <span>Swap</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => openSaveModal("drafts")}
                title="Save or load drafts & tactical map playbooks"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-obsidian-900 hover:bg-obsidian-700 border border-gold-500/40 text-[11px] font-bold text-gold-300"
              >
                <Save className="w-3.5 h-3.5" />
                <span>
                  Save{savedDrafts.length > 0 ? ` (${savedDrafts.length})` : ""}
                </span>
              </button>

              <button
                type="button"
                disabled={exportingPng}
                onClick={handleExportPng}
                title="Download broadcast-style PNG image of the current draft"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-obsidian-900 hover:bg-obsidian-700 border border-slate-700 hover:border-gold-400/50 text-[11px] font-bold text-gold-300 disabled:opacity-50"
              >
                <ImageDown className="w-3.5 h-3.5" />
                <span>{exportingPng ? "Saving..." : "PNG"}</span>
              </button>

              <button
                type="button"
                onClick={handleCopySummary}
                title="Copy Discord-ready text summary of this draft"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-obsidian-900 hover:bg-obsidian-700 border border-slate-700 text-[11px] font-bold text-slate-200"
              >
                {copiedSummary ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    <span className="text-emerald-300">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy</span>
                  </>
                )}
              </button>

              <button
                type="button"
                disabled={draftState.currentStepIndex === 0}
                onClick={() => setDraftState((prev) => undoLastDraftStep(prev))}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-obsidian-900 hover:bg-obsidian-700 border border-slate-700 text-[11px] font-bold text-slate-200 disabled:opacity-40"
              >
                <Undo2 className="w-3.5 h-3.5" />
                <span>Undo</span>
              </button>

              {draftState.globalBpEnabled &&
                draftComplete &&
                draftState.gameNumber < draftState.maxGames && (
                  <button
                    type="button"
                    onClick={() =>
                      setDraftState((prev) =>
                        advanceGlobalBpGame(prev, undefined, true)
                      )
                    }
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-gold-500 hover:bg-gold-400 text-obsidian-950 text-[11px] font-extrabold"
                  >
                    <FastForward className="w-3.5 h-3.5" />
                    <span>Next Game (G{draftState.gameNumber + 1})</span>
                  </button>
                )}

              <button
                type="button"
                onClick={() => {
                  setDraftState((prev) =>
                    prev.globalBpEnabled && prev.seriesHistory.length > 0
                      ? resetCurrentGameDraft(prev)
                      : createInitialDraftState(prev.mode, prev.userSide, {
                          globalBpEnabled: prev.globalBpEnabled,
                          globalBpRule: prev.globalBpRule,
                          maxGames: prev.maxGames,
                          teamAName: prev.teamAName,
                          teamBName: prev.teamBName,
                          blueTeamKey: prev.blueTeamKey,
                        })
                  );
                  setSelectedHeroId(null);
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-obsidian-900 hover:bg-red-950/60 border border-slate-700 hover:border-red-500/40 text-[11px] font-bold text-slate-300 hover:text-red-200"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>
                  {draftState.globalBpEnabled
                    ? `Reset G${draftState.gameNumber}`
                    : "Reset"}
                </span>
              </button>
            </div>
          </div>
        )}

        {/* Global Ban/Pick Series Bar */}
        {activeTab === "draft" && draftState.globalBpEnabled && (
          <GlobalBpSeriesBar
            draftState={draftState}
            blueLockedCount={blueGlobalLocked.size}
            redLockedCount={redGlobalLocked.size}
            onChangeMaxGames={handleMaxGamesChange}
            onChangeRule={handleGlobalBpRuleChange}
            onSwapSides={handleSwapSides}
            onAdvanceGame={(winner, autoSwap) => {
              setDraftState((prev) =>
                advanceGlobalBpGame(prev, winner, autoSwap)
              );
              setSelectedHeroId(null);
            }}
            onSetHistoryWinner={(gameNumber, winner) =>
              setDraftState((prev) =>
                setSeriesGameWinner(prev, gameNumber, winner)
              )
            }
            onResetCurrentGame={() => {
              setDraftState((prev) => resetCurrentGameDraft(prev));
              setSelectedHeroId(null);
            }}
            onResetSeries={() => {
              setDraftState((prev) =>
                createInitialDraftState(prev.mode, prev.userSide, {
                  globalBpEnabled: true,
                  globalBpRule: prev.globalBpRule,
                  maxGames: prev.maxGames,
                  teamAName: prev.teamAName,
                  teamBName: prev.teamBName,
                  blueTeamKey: "A",
                })
              );
              setSelectedHeroId(null);
            }}
          />
        )}

        {/* MOBILE Sticky Compact Draft Strip */}
        {activeTab === "draft" && (
          <div className="lg:hidden sticky top-[60px] z-30">
            <CompactMobileDraftStrip
              blueTeamName={blueTeamName}
              redTeamName={redTeamName}
              bluePicks={draftState.bluePicks}
              redPicks={draftState.redPicks}
              blueBans={draftState.blueBans}
              redBans={draftState.redBans}
              currentStep={currentStep}
              expanded={mobileBoardExpanded}
              onToggleExpand={() => setMobileBoardExpanded((v) => !v)}
            />
          </div>
        )}

        {/* TAB: LIVE DRAFT STUDIO — Classic 3-Column Pro Esports Layout (Blue Left | Hero Picker Center | Red Right) */}
        {activeTab === "draft" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-start">
            {/* LEFT: Blue Side Draft Column (sticky on desktop; collapsible on mobile) */}
            <div
              className={`${
                mobileBoardExpanded ? "block" : "hidden lg:block"
              } lg:col-span-3 lg:sticky lg:top-[68px]`}
            >
              <TeamDraftColumn
                side="blue"
                teamName={blueTeamName}
                onRenameTeam={(name) => handleRenameTeam("blue", name)}
                bans={draftState.blueBans}
                picks={draftState.bluePicks}
                maxBans={maxBansPerTeam}
                currentStep={currentStep}
                globalLockedIds={blueGlobalLocked}
                onLaneChange={handleLaneChange}
                onInspectHero={(id) => setSelectedHeroId(id)}
                compact
              />
            </div>

            {/* MIDDLE: Hero Picker Grid + Selected Hero Inspector */}
            <div className="lg:col-span-6 order-last lg:order-none">
              <HeroPickerGrid
                draftState={draftState}
                squadProfile={activeSquad}
                selectedHeroId={selectedHeroId}
                onSelectHero={setSelectedHeroId}
                onConfirmHero={handleConfirmHero}
              />
            </div>

            {/* RIGHT: Red Side Draft Column (sticky on desktop; collapsible on mobile) */}
            <div
              className={`${
                mobileBoardExpanded ? "block" : "hidden lg:block"
              } lg:col-span-3 lg:sticky lg:top-[68px]`}
            >
              <TeamDraftColumn
                side="red"
                teamName={redTeamName}
                onRenameTeam={(name) => handleRenameTeam("red", name)}
                bans={draftState.redBans}
                picks={draftState.redPicks}
                maxBans={maxBansPerTeam}
                currentStep={currentStep}
                globalLockedIds={redGlobalLocked}
                onLaneChange={handleLaneChange}
                onInspectHero={(id) => setSelectedHeroId(id)}
                compact
              />
            </div>
          </div>
        )}

        {/* TAB: COMP & MATCHUP ANALYSIS */}
        {activeTab === "analysis" && (
          <div className="tab-enter">
            <CompAnalyzer
              comparison={comparison}
              bluePicks={draftState.bluePicks}
              redPicks={draftState.redPicks}
              blueTeamName={blueTeamName}
              redTeamName={redTeamName}
              savedAnalyses={savedAnalyses}
              onGoToDraft={() => setActiveTab("draft")}
              onOpenSaveResults={() => openSaveModal("analyses")}
              onLoadSavedAnalysis={handleLoadAnalysis}
              onExportReportPng={handleExportCompReportPng}
              onCopyReportText={handleCopyCompReport}
            />
          </div>
        )}

        {/* TAB: TACTICAL MAP COACH */}
        {activeTab === "map" && (
          <div className="tab-enter">
            <TacticalMapBoard
              bluePicks={draftState.bluePicks}
              redPicks={draftState.redPicks}
              blueTeamName={blueTeamName}
              redTeamName={redTeamName}
              mapState={mapState}
              onChangeMapState={setMapState}
              savedMaps={savedMaps}
              onOpenSaveModal={() => openSaveModal("maps")}
              onLoadSavedMap={handleLoadMap}
            />
          </div>
        )}

        {/* TAB: SQUAD & HERO POOL */}
        {activeTab === "squad" && (
          <div className="tab-enter">
            <SquadManager
              profiles={squadProfiles}
              activeSquadId={activeSquadId}
              onSelectActiveSquad={handleSelectActiveSquad}
              onUpdateProfiles={handleUpdateSquads}
            />
          </div>
        )}

        {/* TAB: META GUIDE */}
        {activeTab === "meta" && (
          <div className="tab-enter">
            <MetaExplorer />
          </div>
        )}
      </main>

      {/* Footer Credit, Discord Contact & Unofficial Disclaimer */}
      <footer className="max-w-[1560px] w-full mx-auto px-3 sm:px-5 pt-4 pb-3 flex flex-col items-center justify-center gap-1.5 text-[11px] text-slate-400 border-t border-slate-800/60 mt-4">
        <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
          <span>
            Made by <span className="font-extrabold text-gold-300">F4deee</span>
          </span>
          <span className="text-slate-700">·</span>
          <a
            href="https://discord.com/users/1383277416692322434"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-indigo-400 hover:text-indigo-300 font-semibold transition-colors"
          >
            <svg
              viewBox="0 0 24 24"
              fill="currentColor"
              className="w-3.5 h-3.5 shrink-0"
              aria-hidden="true"
            >
              <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994.021-.041.001-.09-.041-.106a13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.028zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z" />
            </svg>
            <span>Discord</span>
          </a>
        </div>
        <p className="text-[10px] text-slate-500 text-center max-w-2xl">
          Unofficial fan-made drafting tool. Not affiliated with or endorsed by Tencent, TiMi Studio Group, or Level Infinite.
        </p>
      </footer>

      {/* Saved Drafts, Comp Reports & Map Playbooks Modal */}
      <SavedLibraryModal
        open={saveModalOpen}
        initialTab={saveModalTab}
        onClose={() => setSaveModalOpen(false)}
        draftState={draftState}
        mapState={mapState}
        comparison={comparison}
        blueTeamName={blueTeamName}
        redTeamName={redTeamName}
        savedDrafts={savedDrafts}
        savedMaps={savedMaps}
        savedAnalyses={savedAnalyses}
        onSaveDraft={handleSaveDraft}
        onLoadDraft={handleLoadDraft}
        onDeleteDraft={handleDeleteDraft}
        onSaveMap={handleSaveMap}
        onLoadMap={handleLoadMap}
        onDeleteMap={handleDeleteMap}
        onSaveAnalysis={handleSaveAnalysis}
        onLoadAnalysis={handleLoadAnalysis}
        onDeleteAnalysis={handleDeleteAnalysis}
        onImportLibrary={handleImportLibrary}
      />

      {/* Quick Guide & Instructions Modal */}
      <QuickGuideModal
        open={guideOpen}
        onClose={() => setGuideOpen(false)}
        onRunDemoFill={() => {
          handleAutoFillDraft(true);
          setActiveTab("draft");
        }}
      />

      {/* Mobile Fixed Bottom App Navigation Bar */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-50 bg-obsidian-950/95 backdrop-blur-lg border-t border-slate-800 pb-safe">
        <div className="grid grid-cols-5 px-1 pt-1.5">
          {(
            [
              { id: "draft", label: "Draft", icon: Swords },
              { id: "analysis", label: "Analysis", icon: BarChart3 },
              { id: "map", label: "Map", icon: MapIcon },
              { id: "squad", label: "Squad", icon: Shield },
              { id: "meta", label: "Meta", icon: BookOpen },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex flex-col items-center justify-center py-1.5 rounded-xl transition-colors ${
                  active ? "text-gold-300" : "text-slate-400"
                }`}
              >
                <div
                  className={`p-1 rounded-lg ${
                    active ? "bg-gold-500/20" : ""
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </div>
                <span className="text-[10px] font-bold mt-0.5">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
