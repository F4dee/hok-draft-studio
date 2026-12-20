"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowLeftRight,
  BarChart3,
  BookOpen,
  Check,
  Copy,
  Download,
  FastForward,
  ImageDown,
  Lock,
  RotateCcw,
  Shield,
  Swords,
  Undo2,
  Users,
} from "lucide-react";
import {
  DraftMode,
  DraftState,
  GlobalBpRule,
  Lane,
  SquadProfile,
  TeamSide,
} from "@/lib/types";
import {
  advanceGlobalBpGame,
  applyDraftHeroSelection,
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
  buildDraftTextSummary,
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

type ActiveTab = "draft" | "analysis" | "squad" | "meta";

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

  // Squad profiles
  const [squadProfiles, setSquadProfiles] = useState<SquadProfile[]>(
    DEFAULT_SQUAD_PROFILES
  );
  const [activeSquadId, setActiveSquadId] = useState<string>(
    DEFAULT_SQUAD_PROFILES[0].id
  );

  // Hydrate persisted squad settings & register Service Worker
  useEffect(() => {
    setSquadProfiles(loadSquadProfiles());
    setActiveSquadId(loadActiveSquadId());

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

  const maxBansPerTeam = getMaxBansPerTeam(draftState.mode);
  const progressPct = Math.round(
    (draftState.currentStepIndex / steps.length) * 100
  );
  const timerStepKey = `${draftState.mode}-${draftState.gameNumber}-${draftState.currentStepIndex}`;

  return (
    <div className="min-h-screen hok-bg flex flex-col pb-20 lg:pb-6">
      {/* Top Esports Navigation Header */}
      <header className="sticky top-0 z-40 bg-obsidian-950/90 backdrop-blur-md border-b border-slate-800/80">
        <div className="max-w-[1560px] mx-auto px-3 sm:px-5 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
          {/* Brand */}
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-obsidian-900 border border-gold-400/50 p-1.5 flex items-center justify-center shadow-gold-glow shrink-0">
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
                <span className="text-[9px] font-black uppercase px-1.5 py-0.5 rounded bg-gold-500/20 border border-gold-400/40 text-gold-300">
                  Global
                </span>
              </div>
              <p className="text-[10px] text-slate-400 hidden sm:block">
                {META_DATASET.patchVersion} · Pick/Ban Simulator, Global BP & Comp Analyzer
              </p>
            </div>
          </div>

          {/* Desktop Primary Tabs */}
          <nav className="hidden lg:flex items-center gap-1 bg-obsidian-900/90 border border-slate-800 p-1 rounded-xl">
            {(
              [
                { id: "draft", label: "Live Draft Studio", icon: Swords },
                { id: "analysis", label: "Comp & Matchups", icon: BarChart3 },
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
                      ? "bg-gold-500 text-obsidian-950 shadow"
                      : "text-slate-300 hover:text-white hover:bg-obsidian-800"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Right Controls: Mode, Global BP, Side, Install */}
          <div className="flex items-center gap-1.5 flex-wrap w-full sm:w-auto">
            <select
              name="draftMode"
              aria-label="Draft Mode"
              value={draftState.mode}
              onChange={(e) => handleModeChange(e.target.value as DraftMode)}
              className="flex-1 sm:flex-none min-w-0 bg-obsidian-900 border border-slate-700/80 rounded-xl px-2.5 py-1.5 text-[11px] font-bold text-slate-100 focus:outline-none focus:border-gold-400 cursor-pointer"
            >
              <option value="ranked-6ban">Ranked (6 Bans)</option>
              <option value="tournament-bp">Custom / Tournament (8 Bans)</option>
              <option value="peak-10ban">Peak Tournament (10 Bans)</option>
            </select>

            <button
              type="button"
              onClick={handleToggleGlobalBp}
              title="Enable multi-game Global Ban/Pick (Fearless Draft) hero lockouts"
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[11px] font-extrabold border transition-all ${
                draftState.globalBpEnabled
                  ? "bg-amber-500/20 border-amber-400 text-amber-300 shadow-gold-glow"
                  : "bg-obsidian-900 border-slate-700/80 text-slate-300 hover:border-slate-500"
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
              className="bg-obsidian-900 border border-slate-700/80 rounded-xl px-2.5 py-1.5 text-[11px] font-bold text-slate-100 focus:outline-none focus:border-gold-400 cursor-pointer"
            >
              <option value="blue">My Side: Blue</option>
              <option value="red">My Side: Red</option>
              <option value="both">Draft Both</option>
            </select>
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="flex-1 max-w-[1560px] w-full mx-auto px-3 sm:px-5 pt-3 sm:pt-4 space-y-3 sm:space-y-4">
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
                    <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded bg-amber-500/20 border border-amber-400/40 text-amber-300">
                      Game {draftState.gameNumber}/{draftState.maxGames}
                      {ultimateBattle ? " · ULTIMATE BATTLE (All Unlocked)" : ""}
                    </span>
                  )}
                  <span className="text-xs text-slate-300 truncate">
                    {blueTeamName} {comparison.blueWinProb}% · {redTeamName}{" "}
                    {100 - comparison.blueWinProb}% · Step{" "}
                    {Math.min(draftState.currentStepIndex + 1, steps.length)}/
                    {steps.length}
                  </span>
                </div>
                <div className="w-full max-w-xs h-1.5 rounded-full bg-obsidian-950 overflow-hidden mt-1.5">
                  <div
                    className="h-full bg-gradient-to-r from-blueTeam-500 via-gold-400 to-redTeam-500 transition-all duration-300"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Quick Action Buttons: Timer, Swap, Export PNG, Copy, Undo, Reset */}
            <div className="flex items-center gap-1.5 flex-wrap">
              <DraftTimer stepKey={timerStepKey} disabled={draftComplete} />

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

        {/* MOBILE Compact Draft Strip */}
        {activeTab === "draft" && (
          <div className="lg:hidden">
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

        {/* TAB: LIVE DRAFT STUDIO */}
        {activeTab === "draft" && (
          <div className="space-y-4">
            {/* Blue vs Red Draft Board (always visible on desktop; collapsible on mobile for instant hero picking) */}
            <div
              className={`${
                mobileBoardExpanded ? "grid" : "hidden lg:grid"
              } grid-cols-1 lg:grid-cols-2 gap-3`}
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

            {/* Full-Width Hero Picker */}
            <HeroPickerGrid
              draftState={draftState}
              squadProfile={activeSquad}
              selectedHeroId={selectedHeroId}
              onSelectHero={setSelectedHeroId}
              onConfirmHero={handleConfirmHero}
            />
          </div>
        )}

        {/* TAB: COMP & MATCHUP ANALYSIS */}
        {activeTab === "analysis" && (
          <CompAnalyzer
            comparison={comparison}
            blueTeamName={blueTeamName}
            redTeamName={redTeamName}
          />
        )}

        {/* TAB: SQUAD & HERO POOL */}
        {activeTab === "squad" && (
          <SquadManager
            profiles={squadProfiles}
            activeSquadId={activeSquadId}
            onSelectActiveSquad={handleSelectActiveSquad}
            onUpdateProfiles={handleUpdateSquads}
          />
        )}

        {/* TAB: META GUIDE */}
        {activeTab === "meta" && <MetaExplorer />}
      </main>

      {/* Footer Credit, Discord Contact & App Downloads */}
      <footer className="max-w-[1560px] w-full mx-auto px-3 sm:px-5 pt-4 pb-3 flex flex-col sm:flex-row flex-wrap items-center justify-between gap-2.5 text-[11px] text-slate-400 border-t border-slate-800/60 mt-4">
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

        <div className="flex flex-wrap items-center justify-center gap-2">
          <a
            href="https://github.com/F4dee/hok-draft-studio/releases/latest/download/HoK-Draft-Studio-Android.apk"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-300 font-bold transition-colors"
          >
            <Download className="w-3 h-3" />
            <span>Download Android (.apk)</span>
          </a>
          <a
            href="https://github.com/F4dee/hok-draft-studio/releases/latest/download/HoK-Draft-Studio-Windows.exe"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/40 text-sky-300 font-bold transition-colors"
          >
            <Download className="w-3 h-3" />
            <span>Download PC (.exe)</span>
          </a>
        </div>
      </footer>

      {/* Mobile Fixed Bottom App Navigation Bar */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-50 bg-obsidian-950/95 backdrop-blur-lg border-t border-slate-800 pb-safe">
        <div className="grid grid-cols-4 px-1 pt-1.5">
          {(
            [
              { id: "draft", label: "Draft", icon: Swords },
              { id: "analysis", label: "Analysis", icon: BarChart3 },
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
