"use client";

import React, { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import {
  ArrowDownAZ,
  Check,
  EyeOff,
  Lock,
  Search,
  Shield,
  Sparkles,
  Swords,
  Users,
  X,
} from "lucide-react";
import { DraftState, Hero, Lane, SquadProfile } from "@/lib/types";
import { getHeroById, HEROES, LANES, LANE_SHORT } from "@/lib/heroData";
import {
  getCurrentStep,
  getUnavailableHeroes,
  isHeroSelectableForCurrentStep,
} from "@/lib/draftEngine";
import { findSquadHeroMatch } from "@/lib/squadStore";
import { HeroAvatar, LaneIcon, TierBadge } from "@/components/HeroAvatar";
import { ItemChip } from "@/components/ItemIcon";

interface HeroPickerGridProps {
  draftState: DraftState;
  squadProfile?: SquadProfile;
  selectedHeroId: string | null;
  onSelectHero: (heroId: string | null) => void;
  onConfirmHero: (heroId: string) => void;
}

export function HeroPickerGrid({
  draftState,
  squadProfile,
  selectedHeroId,
  onSelectHero,
  onConfirmHero,
}: HeroPickerGridProps) {
  const [search, setSearch] = useState("");
  const [laneFilter, setLaneFilter] = useState<Lane | "All">("All");
  const [onlySquadPool, setOnlySquadPool] = useState(false);
  const [hideUnavailable, setHideUnavailable] = useState(false);
  const [sortBy, setSortBy] = useState<"tier" | "alpha">("tier");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const currentStep = getCurrentStep(draftState);
  const { banned, picked, globalLockedForCurrentTeam } = useMemo(
    () => getUnavailableHeroes(draftState),
    [draftState]
  );

  const filteredHeroes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return HEROES.filter((hero) => {
      if (laneFilter !== "All" && !hero.lanes.includes(laneFilter)) {
        return false;
      }
      if (hideUnavailable) {
        if (
          banned.has(hero.id) ||
          picked.has(hero.id) ||
          globalLockedForCurrentTeam.has(hero.id)
        ) {
          return false;
        }
      }
      if (onlySquadPool && squadProfile) {
        if (!findSquadHeroMatch(squadProfile, hero.id)) return false;
      }
      if (q) {
        const hay = `${hero.name} ${hero.title} ${hero.heroClass} ${hero.lanes.join(
          " "
        )} ${hero.archetypes.join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    }).sort((a, b) => {
      if (sortBy === "alpha") {
        return a.name.localeCompare(b.name);
      }
      const tierOrder = { "S+": 4, S: 3, A: 2, B: 1 };
      if (tierOrder[a.tier] !== tierOrder[b.tier]) {
        return tierOrder[b.tier] - tierOrder[a.tier];
      }
      return a.name.localeCompare(b.name);
    });
  }, [
    search,
    laneFilter,
    hideUnavailable,
    banned,
    picked,
    globalLockedForCurrentTeam,
    onlySquadPool,
    squadProfile,
    sortBy,
  ]);

  const selectedHero: Hero | undefined = useMemo(
    () => HEROES.find((h) => h.id === selectedHeroId),
    [selectedHeroId]
  );

  const selectedCheck = selectedHero
    ? isHeroSelectableForCurrentStep(draftState, selectedHero.id)
    : { selectable: false, reason: undefined };

  // Live factual matchup check against currently locked picks (no AI scores)
  const liveMatchups = useMemo(() => {
    if (!selectedHero) return null;
    const activeSide =
      currentStep?.team ??
      (draftState.userSide === "red" ? "red" : "blue");
    const allyPicks = (
      activeSide === "blue" ? draftState.bluePicks : draftState.redPicks
    )
      .map((p) => getHeroById(p.heroId))
      .filter((h): h is Hero => h !== undefined && h.id !== selectedHero.id);
    const enemyPicks = (
      activeSide === "blue" ? draftState.redPicks : draftState.bluePicks
    )
      .map((p) => getHeroById(p.heroId))
      .filter((h): h is Hero => h !== undefined && h.id !== selectedHero.id);

    const countersEnemy = enemyPicks
      .map((enemy) => {
        const rel = selectedHero.counters.find((c) => c.heroId === enemy.id);
        return rel ? { hero: enemy, weight: rel.weight, reason: rel.reason } : null;
      })
      .filter(
        (x): x is { hero: Hero; weight: number; reason: string } => x !== null
      )
      .sort((a, b) => b.weight - a.weight);

    const counteredByEnemy = enemyPicks
      .map((enemy) => {
        const rel = enemy.counters.find((c) => c.heroId === selectedHero.id);
        return rel ? { hero: enemy, weight: rel.weight, reason: rel.reason } : null;
      })
      .filter(
        (x): x is { hero: Hero; weight: number; reason: string } => x !== null
      )
      .sort((a, b) => b.weight - a.weight);

    const synergiesWithAlly = allyPicks
      .map((ally) => {
        const rel =
          selectedHero.synergies.find((s) => s.heroId === ally.id) ??
          ally.synergies.find((s) => s.heroId === selectedHero.id);
        return rel ? { hero: ally, weight: rel.weight, reason: rel.reason } : null;
      })
      .filter(
        (x): x is { hero: Hero; weight: number; reason: string } => x !== null
      )
      .sort((a, b) => b.weight - a.weight);

    return { countersEnemy, counteredByEnemy, synergiesWithAlly };
  }, [selectedHero, currentStep, draftState]);

  return (
    <div className="glass-panel rounded-2xl p-3 sm:p-4 flex flex-col gap-3">
      {/* Search + Lane Filters */}
      <div className="flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            name="heroSearch"
            aria-label="Search heroes"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search HoK Global hero, class, archetype..."
            className="w-full bg-obsidian-950/90 border border-slate-700/80 rounded-xl pl-9 pr-8 py-2 text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none focus:border-gold-400"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5 flex-wrap sm:flex-nowrap shrink-0">
          <button
            type="button"
            onClick={() => setHideUnavailable((v) => !v)}
            title="Hide banned, picked, and Global BP locked heroes"
            className={`inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl text-xs font-bold border transition-colors shrink-0 ${
              hideUnavailable
                ? "bg-sky-500/20 border-sky-400 text-sky-300"
                : "bg-obsidian-950/80 border-slate-700/80 text-slate-300 hover:border-slate-500"
            }`}
          >
            <EyeOff className="w-3.5 h-3.5" />
            <span>Available</span>
          </button>

          <button
            type="button"
            onClick={() => setSortBy((s) => (s === "tier" ? "alpha" : "tier"))}
            title="Toggle hero sort order (Tier vs A–Z)"
            className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl text-xs font-bold border bg-obsidian-950/80 border-slate-700/80 text-slate-300 hover:border-slate-500 transition-colors shrink-0"
          >
            <ArrowDownAZ className="w-3.5 h-3.5 text-gold-400" />
            <span>{sortBy === "tier" ? "Tier" : "A–Z"}</span>
          </button>

          <button
            type="button"
            onClick={() => setOnlySquadPool((v) => !v)}
            className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition-colors shrink-0 ${
              onlySquadPool
                ? "bg-gold-500/20 border-gold-400 text-gold-300"
                : "bg-obsidian-950/80 border-slate-700/80 text-slate-300 hover:border-slate-500"
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Squad Pool</span>
          </button>
        </div>
      </div>

      {/* Lane Filter Pills + Color Legend */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
          <button
            type="button"
            onClick={() => setLaneFilter("All")}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors shrink-0 ${
              laneFilter === "All"
                ? "bg-gold-500 text-obsidian-950"
                : "bg-obsidian-900 text-slate-300 hover:bg-obsidian-700"
            }`}
          >
            All ({HEROES.length})
          </button>
          {LANES.map((lane) => (
            <button
              key={lane}
              type="button"
              onClick={() => setLaneFilter(lane)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors shrink-0 ${
                laneFilter === lane
                  ? "bg-gold-500 text-obsidian-950"
                  : "bg-obsidian-900 text-slate-300 hover:bg-obsidian-700"
              }`}
            >
              <LaneIcon lane={lane} className="w-3.5 h-3.5" />
              <span>{LANE_SHORT[lane]}</span>
            </button>
          ))}
        </div>

        {/* Compact Damage Dot & Squad Legend */}
        <div className="flex items-center flex-wrap gap-x-3 gap-y-1 text-[10px] text-slate-400 bg-obsidian-950/75 border border-slate-800/80 rounded-xl px-2.5 py-1.5">
          <span className="font-bold uppercase tracking-wider text-slate-500">
            Damage:
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-[#f97316]" />
            Physical
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-[#38bdf8]" />
            Magical
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-[#facc15]" />
            True
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-[#c084fc]" />
            Mixed
          </span>
          <span className="text-slate-700 hidden sm:inline">|</span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-emerald-400" />
            Squad Pool
          </span>
        </div>
      </div>

      {/* Centered Hero Grid — single smooth page scroll on mobile, fixed scroll container on desktop */}
      <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 xl:grid-cols-6 gap-2 lg:max-h-[420px] lg:overflow-y-auto pt-1.5 px-1 pb-2">
        {filteredHeroes.map((hero) => {
          const isBanned = banned.has(hero.id);
          const isPicked = picked.has(hero.id);
          const isGlobalLocked = globalLockedForCurrentTeam.has(hero.id);
          const disabled = isBanned || isPicked || isGlobalLocked;
          const isSelected = selectedHeroId === hero.id;
          const squadMatch = squadProfile
            ? findSquadHeroMatch(squadProfile, hero.id)
            : undefined;

          return (
            <button
              key={hero.id}
              type="button"
              onClick={() => onSelectHero(hero.id)}
              onDoubleClick={() => {
                if (!disabled && currentStep) onConfirmHero(hero.id);
              }}
              className={`group relative flex flex-col items-center px-1.5 pt-2 pb-2 rounded-xl border text-center transition-all ${
                isSelected
                  ? "bg-gold-500/15 border-gold-400 shadow-gold-glow"
                  : disabled
                  ? "bg-obsidian-950/50 border-slate-800/60 opacity-45"
                  : "bg-obsidian-900/80 border-slate-800 hover:border-slate-500 hover:-translate-y-0.5"
              }`}
            >
              {/* Squad comfort indicator */}
              {!disabled && squadMatch && (
                <span
                  title={`${squadMatch.playerName} (${squadMatch.mastery})`}
                  className="absolute top-1.5 left-1.5 z-20 w-2 h-2 rounded-full bg-emerald-400 ring-2 ring-obsidian-950"
                />
              )}

              <div className="transition-transform duration-150 group-hover:scale-105">
                <HeroAvatar
                  hero={hero}
                  size="md"
                  banned={isBanned}
                  showTier={!disabled}
                />
              </div>

              <span className="mt-1.5 text-[11px] font-bold text-slate-100 leading-tight line-clamp-1 w-full">
                {hero.name}
              </span>
              <span className="text-[9px] text-slate-400 leading-tight">
                {hero.lanes.map((l) => LANE_SHORT[l]).join("/")}
              </span>

              {/* Status Overlay */}
              {isPicked && (
                <span className="mt-1 text-[9px] font-bold uppercase text-sky-400">
                  Picked
                </span>
              )}
              {isBanned && (
                <span className="mt-1 text-[9px] font-bold uppercase text-red-400">
                  Banned
                </span>
              )}
              {isGlobalLocked && !isPicked && !isBanned && (
                <span className="mt-1 inline-flex items-center gap-0.5 text-[9px] font-bold uppercase text-amber-400">
                  <Lock className="w-2.5 h-2.5" /> Used
                </span>
              )}
            </button>
          );
        })}

        {filteredHeroes.length === 0 && (
          <div className="col-span-full py-10 text-center text-xs text-slate-400">
            No heroes match your filter. Try clearing search or Squad Pool filter.
          </div>
        )}
      </div>

      {/* Desktop Selected Hero Inspector + Confirm Action Bar */}
      {selectedHero && (
        <div
          style={{
            background: `linear-gradient(95deg, ${selectedHero.accentColor}1c 0%, rgba(7, 11, 23, 0.96) 48%)`,
          }}
          className="hidden lg:flex rounded-xl border border-gold-500/40 p-3.5 items-center justify-between gap-3 shadow-gold-glow"
        >
          <div className="flex items-start gap-3 min-w-0">
            <HeroAvatar hero={selectedHero} size="md" showTier />
            <div className="min-w-0">
              <div className="flex items-center flex-wrap gap-1.5">
                <span className="text-sm font-black text-white">
                  {selectedHero.name}
                </span>
                <TierBadge tier={selectedHero.tier} />
                <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-obsidian-800/90 border border-slate-700/60 text-slate-200 font-bold">
                  {selectedHero.lanes.join(" / ")}
                </span>
                <span className="text-[10px] text-slate-400">
                  {selectedHero.damageType} · {selectedHero.heroClass}
                </span>
                <span
                  title="Power Spikes: Early (0-4m) / Mid (4-10m) / Late (10m+)"
                  className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-obsidian-950/90 border border-slate-800 text-gold-300 tabular-nums"
                >
                  E:{selectedHero.powerSpikes.early} · M:{selectedHero.powerSpikes.mid} · L:{selectedHero.powerSpikes.late}
                </span>
              </div>
              <p className="text-[11px] text-slate-300 mt-1 line-clamp-2">
                {selectedHero.buildHints.situationalTip}
              </p>

              {/* Live Matchup Counter & Synergy Check vs Current Draft */}
              {liveMatchups &&
                (liveMatchups.countersEnemy.length > 0 ||
                  liveMatchups.counteredByEnemy.length > 0 ||
                  liveMatchups.synergiesWithAlly.length > 0) && (
                  <div className="flex flex-wrap gap-1.5 mt-1.5">
                    {liveMatchups.countersEnemy.map(({ hero, weight, reason }) => (
                      <span
                        key={`c-${hero.id}`}
                        title={reason}
                        className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-md bg-sky-500/15 border border-sky-400/40 text-sky-300"
                      >
                        <Swords className="w-2.5 h-2.5 shrink-0" />
                        Counters {hero.name}
                        {weight >= 9 ? " (Hard)" : ""}
                      </span>
                    ))}
                    {liveMatchups.counteredByEnemy.map(({ hero, weight, reason }) => (
                      <span
                        key={`cb-${hero.id}`}
                        title={reason}
                        className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-md bg-rose-500/15 border border-rose-400/40 text-rose-300"
                      >
                        <Shield className="w-2.5 h-2.5 shrink-0" />
                        Countered by {hero.name}
                        {weight >= 9 ? " (Hard)" : ""}
                      </span>
                    ))}
                    {liveMatchups.synergiesWithAlly.map(({ hero, reason }) => (
                      <span
                        key={`syn-${hero.id}`}
                        title={reason}
                        className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-400/40 text-emerald-300"
                      >
                        <Sparkles className="w-2.5 h-2.5 shrink-0" />
                        Synergy w/ {hero.name}
                      </span>
                    ))}
                  </div>
                )}

              <div className="flex flex-wrap gap-1.5 mt-1.5">
                {selectedHero.buildHints.coreItems.map((item) => (
                  <ItemChip key={item} name={item} compact />
                ))}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {currentStep ? (
              <button
                type="button"
                disabled={!selectedCheck.selectable}
                onClick={() => onConfirmHero(selectedHero.id)}
                className={`min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-extrabold uppercase tracking-wider transition-all ${
                  !selectedCheck.selectable
                    ? "bg-slate-800 text-slate-500 cursor-not-allowed"
                    : currentStep.action === "ban"
                    ? "bg-red-600 hover:bg-red-500 text-white shadow-red-glow"
                    : currentStep.team === "blue"
                    ? "bg-blueTeam-600 hover:bg-blueTeam-500 text-white shadow-blue-glow"
                    : "bg-redTeam-600 hover:bg-redTeam-500 text-white shadow-red-glow"
                }`}
              >
                <Check className="w-4 h-4" />
                <span>
                  {selectedCheck.selectable
                    ? `${currentStep.action === "ban" ? "Confirm Ban" : "Lock Pick"} (${
                        currentStep.team === "blue" ? "Blue" : "Red"
                      })`
                    : selectedCheck.reason}
                </span>
              </button>
            ) : (
              <span className="text-xs font-semibold text-gold-300 px-3 py-2 rounded-xl bg-gold-500/10 border border-gold-500/30">
                Draft Complete
              </span>
            )}
          </div>
        </div>
      )}

      {/* Mobile & Tablet True-Viewport Floating Hover Dock (Portaled to document.body so it ALWAYS hovers & follows scroll!) */}
      {mounted &&
        selectedHero &&
        createPortal(
          <div
            style={{
              bottom: "calc(68px + env(safe-area-inset-bottom, 0px))",
            }}
            className="lg:hidden fixed inset-x-0 z-50 px-3 pointer-events-none"
          >
            <div
              style={{
                background: `linear-gradient(100deg, ${selectedHero.accentColor}2e 0%, rgba(7, 11, 23, 0.96) 54%)`,
              }}
              className="dock-float-in pointer-events-auto max-w-xl mx-auto rounded-2xl border border-gold-400/70 p-2.5 shadow-[0_12px_36px_rgba(0,0,0,0.85),0_0_24px_rgba(245,158,11,0.18)] backdrop-blur-xl ring-1 ring-white/10 transition-transform duration-150 hover:-translate-y-0.5"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <HeroAvatar hero={selectedHero} size="sm" showTier />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-black text-white truncate">
                        {selectedHero.name}
                      </span>
                      <TierBadge tier={selectedHero.tier} />
                      <span className="text-[10px] text-slate-300 font-semibold truncate">
                        {selectedHero.lanes.map((l) => LANE_SHORT[l]).join("/")}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                      <span className="text-[9px] font-bold text-gold-300 tabular-nums">
                        E:{selectedHero.powerSpikes.early} M:{selectedHero.powerSpikes.mid} L:{selectedHero.powerSpikes.late}
                      </span>
                      {liveMatchups &&
                        liveMatchups.countersEnemy.slice(0, 1).map(({ hero }) => (
                          <span
                            key={`mc-${hero.id}`}
                            className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-300"
                          >
                            Counters {hero.name}
                          </span>
                        ))}
                      {liveMatchups &&
                        liveMatchups.counteredByEnemy.slice(0, 1).map(({ hero }) => (
                          <span
                            key={`mcb-${hero.id}`}
                            className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300"
                          >
                            Weak vs {hero.name}
                          </span>
                        ))}
                      {liveMatchups &&
                        liveMatchups.synergiesWithAlly.slice(0, 1).map(({ hero }) => (
                          <span
                            key={`msyn-${hero.id}`}
                            className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300"
                          >
                            + {hero.name}
                          </span>
                        ))}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {currentStep ? (
                    <button
                      type="button"
                      disabled={!selectedCheck.selectable}
                      onClick={() => onConfirmHero(selectedHero.id)}
                      className={`min-h-[42px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold uppercase tracking-wide transition-all ${
                        !selectedCheck.selectable
                          ? "bg-slate-800 text-slate-500 cursor-not-allowed"
                          : currentStep.action === "ban"
                          ? "bg-red-600 active:bg-red-500 text-white shadow-red-glow"
                          : currentStep.team === "blue"
                          ? "bg-blueTeam-600 active:bg-blueTeam-500 text-white shadow-blue-glow"
                          : "bg-redTeam-600 active:bg-redTeam-500 text-white shadow-red-glow"
                      }`}
                    >
                      <Check className="w-4 h-4 shrink-0" />
                      <span>
                        {selectedCheck.selectable
                          ? currentStep.action === "ban"
                            ? `Ban (${currentStep.team === "blue" ? "Blue" : "Red"})`
                            : `Lock (${currentStep.team === "blue" ? "Blue" : "Red"})`
                          : "Locked"}
                      </span>
                    </button>
                  ) : (
                    <span className="text-[10px] font-bold text-gold-300 px-2.5 py-1.5 rounded-lg bg-gold-500/10 border border-gold-500/30">
                      Done
                    </span>
                  )}
                  <button
                    type="button"
                    aria-label="Clear selected hero"
                    onClick={() => onSelectHero(null)}
                    className="p-2 rounded-xl bg-obsidian-900/90 border border-slate-700 text-slate-400 hover:text-white"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
