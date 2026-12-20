"use client";

import React from "react";
import { Ban, ChevronDown, ChevronUp, ShieldAlert, Lock, Pencil } from "lucide-react";
import { DraftStep, Lane, PickSlot, TeamSide } from "@/lib/types";
import { getHeroById, LANES, LANE_SHORT } from "@/lib/heroData";
import { HeroAvatar, LaneIcon, TierBadge } from "@/components/HeroAvatar";

interface TeamDraftColumnProps {
  side: TeamSide;
  teamName: string;
  onRenameTeam?: (name: string) => void;
  bans: string[];
  picks: PickSlot[];
  maxBans: number;
  currentStep: DraftStep | null;
  globalLockedIds: Set<string>;
  onLaneChange: (side: TeamSide, heroId: string, lane: Lane) => void;
  onInspectHero?: (heroId: string) => void;
  compact?: boolean;
}

export function TeamDraftColumn({
  side,
  teamName,
  onRenameTeam,
  bans,
  picks,
  maxBans,
  currentStep,
  globalLockedIds,
  onLaneChange,
  onInspectHero,
  compact = false,
}: TeamDraftColumnProps) {
  const isBlue = side === "blue";
  const isActiveTeam = currentStep?.team === side;
  const isBanningNow = isActiveTeam && currentStep?.action === "ban";
  const isPickingNow = isActiveTeam && currentStep?.action === "pick";

  const accentBorder = isBlue
    ? "border-blueTeam-500/35"
    : "border-redTeam-500/35";
  const activeRing = isBlue
    ? "ring-2 ring-blueTeam-400/80 shadow-blue-glow"
    : "ring-2 ring-redTeam-400/80 shadow-red-glow";

  return (
    <div
      className={`glass-panel rounded-2xl overflow-hidden border ${accentBorder} ${
        isActiveTeam ? activeRing : ""
      } transition-all`}
    >
      {/* Top Team Accent Bar */}
      <div
        className={`h-1 w-full bg-gradient-to-r ${
          isBlue
            ? "from-blue-500/85 via-sky-400/50 to-transparent"
            : "from-rose-500/85 via-red-400/50 to-transparent"
        }`}
      />
      <div className="p-3">
      {/* Header */}
      <div className="flex items-center justify-between gap-2 mb-2.5">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <span
            className={`w-2.5 h-2.5 rounded-full shrink-0 ${
              isBlue ? "bg-blueTeam-400" : "bg-redTeam-400"
            }`}
          />
          <span
            className={`text-[10px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded shrink-0 ${
              isBlue
                ? "bg-blue-500/15 text-blueTeam-400 border border-blueTeam-500/30"
                : "bg-rose-500/15 text-redTeam-400 border border-redTeam-500/30"
            }`}
          >
            {isBlue ? "Blue" : "Red"}
          </span>
          {onRenameTeam ? (
            <div className="relative flex items-center min-w-0 flex-1 max-w-[200px] group">
              <input
                type="text"
                name={`${side}TeamName`}
                value={teamName}
                maxLength={24}
                onChange={(e) => onRenameTeam(e.target.value)}
                aria-label={`${isBlue ? "Blue" : "Red"} team name`}
                className={`w-full bg-transparent hover:bg-obsidian-950/60 focus:bg-obsidian-950 border border-transparent hover:border-slate-700/70 focus:border-gold-400 rounded-lg px-1.5 py-0.5 pr-5 text-xs font-extrabold tracking-wide outline-none transition-colors truncate ${
                  isBlue ? "text-blue-100" : "text-rose-100"
                }`}
              />
              <Pencil className="w-2.5 h-2.5 text-slate-500 group-hover:text-slate-300 absolute right-1.5 pointer-events-none" />
            </div>
          ) : (
            <h3
              className={`text-xs font-extrabold uppercase tracking-wider truncate ${
                isBlue ? "text-blueTeam-400" : "text-redTeam-400"
              }`}
            >
              {teamName}
            </h3>
          )}
        </div>
        {isActiveTeam && currentStep && (
          <span
            className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full animate-pulse ${
              isBanningNow
                ? "bg-red-500/20 text-red-300 border border-red-400/40"
                : isBlue
                ? "bg-blue-500/20 text-blue-300 border border-blue-400/40"
                : "bg-rose-500/20 text-rose-300 border border-rose-400/40"
            }`}
          >
            {isBanningNow ? "Banning..." : "Picking..."}
          </span>
        )}
      </div>

      {/* Bans Row */}
      <div className="mb-3">
        <div className="flex items-center gap-1 text-[10px] uppercase tracking-wider text-slate-400 mb-1.5">
          <Ban className="w-3 h-3 text-red-400" />
          <span>Bans ({bans.length}/{maxBans})</span>
        </div>
        <div className="flex items-center gap-1.5 flex-wrap">
          {Array.from({ length: maxBans }).map((_, idx) => {
            const heroId = bans[idx];
            const hero = getHeroById(heroId);
            const isNextBanSlot = isBanningNow && idx === bans.length;
            return (
              <div
                key={idx}
                onClick={() => hero && onInspectHero?.(hero.id)}
                title={hero ? `Banned: ${hero.name}` : `Ban Slot ${idx + 1}`}
                className={`relative rounded-xl transition-all ${
                  hero ? "cursor-pointer" : ""
                } ${
                  isNextBanSlot
                    ? "ring-2 ring-amber-400 animate-pulse"
                    : ""
                }`}
              >
                {hero ? (
                  <HeroAvatar hero={hero} size="sm" banned />
                ) : (
                  <div className="w-9 h-9 rounded-xl bg-obsidian-900/90 border border-dashed border-slate-700 flex items-center justify-center text-[10px] text-slate-600 font-semibold">
                    B{idx + 1}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* 5 Pick Slots */}
      <div className="space-y-1.5">
        {Array.from({ length: 5 }).map((_, idx) => {
          const slot = picks[idx];
          const hero = getHeroById(slot?.heroId);
          const isNextPickSlot = isPickingNow && idx === picks.length;

          if (!hero || !slot) {
            return (
              <div
                key={idx}
                className={`flex items-center justify-between px-2.5 ${
                  compact ? "py-1.5" : "py-2"
                } rounded-xl border transition-all ${
                  isNextPickSlot
                    ? isBlue
                      ? "bg-blue-500/15 border-blue-400/70 animate-pulse"
                      : "bg-rose-500/15 border-rose-400/70 animate-pulse"
                    : "bg-obsidian-950/60 border-slate-800/80"
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <div
                    className={`w-9 h-9 rounded-xl border border-dashed flex items-center justify-center text-[11px] font-bold ${
                      isNextPickSlot
                        ? "border-amber-400/70 text-amber-300"
                        : "border-slate-700 text-slate-600"
                    }`}
                  >
                    {isBlue ? `B${idx + 1}` : `R${idx + 1}`}
                  </div>
                  <div>
                    <p className="text-xs font-medium text-slate-500">
                      {isNextPickSlot ? "Select Hero..." : "Open Pick Slot"}
                    </p>
                  </div>
                </div>
              </div>
            );
          }

          return (
            <div
              key={slot.heroId}
              style={{
                background: `linear-gradient(90deg, ${hero.accentColor}16 0%, rgba(12, 18, 34, 0.94) 55%)`,
              }}
              className={`relative overflow-hidden flex items-center justify-between gap-2 pl-3.5 pr-2.5 ${
                compact ? "py-1.5" : "py-2"
              } rounded-xl border border-slate-700/65 hover:border-gold-400/50 transition-all`}
            >
              {/* Subtle Team Side Vertical Accent Bar */}
              <span
                className={`absolute left-0 top-1.5 bottom-1.5 w-1 rounded-r-full ${
                  isBlue ? "bg-blueTeam-400" : "bg-redTeam-400"
                }`}
              />
              <button
                type="button"
                onClick={() => onInspectHero?.(hero.id)}
                className="flex items-center gap-2.5 min-w-0 text-left flex-1 group"
              >
                <div className="transition-transform group-hover:scale-105">
                  <HeroAvatar hero={hero} size="sm" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-extrabold text-white truncate">
                      {hero.name}
                    </span>
                    <TierBadge tier={hero.tier} />
                  </div>
                  <p className="text-[10px] text-slate-400 truncate">
                    {hero.heroClass} ·{" "}
                    <span
                      className={
                        hero.damageType === "Physical"
                          ? "text-orange-400/90"
                          : hero.damageType === "Magical"
                          ? "text-sky-400/90"
                          : hero.damageType === "True"
                          ? "text-amber-300/90"
                          : "text-purple-400/90"
                      }
                    >
                      {hero.damageType}
                    </span>
                  </p>
                </div>
              </button>

              {/* Lane Flex Selector */}
              <div className="flex items-center gap-1 shrink-0">
                <LaneIcon
                  lane={slot.assignedLane}
                  className="hidden xl:block w-3.5 h-3.5 text-gold-400"
                />
                <select
                  name={`lane-${side}-${hero.id}`}
                  aria-label={`Lane for ${hero.name}`}
                  value={slot.assignedLane}
                  onChange={(e) =>
                    onLaneChange(side, hero.id, e.target.value as Lane)
                  }
                  className="bg-obsidian-950 border border-slate-700/80 rounded-lg px-1.5 py-1 text-[10px] font-bold text-slate-200 focus:outline-none focus:border-gold-400 cursor-pointer"
                >
                  {LANES.map((lane) => (
                    <option key={lane} value={lane}>
                      {LANE_SHORT[lane]}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          );
        })}
      </div>

      {/* Global BP Previously Used Heroes */}
      {globalLockedIds.size > 0 && (
        <div className="mt-3 pt-2.5 border-t border-slate-800/80">
          <div className="flex items-center gap-1.5 text-[10px] text-amber-300/90 font-semibold uppercase tracking-wider mb-1.5">
            <Lock className="w-3 h-3" />
            <span>
              {teamName} · Global BP Locked ({globalLockedIds.size})
            </span>
          </div>
          <div className="flex flex-wrap gap-1">
            {Array.from(globalLockedIds).map((id) => {
              const h = getHeroById(id);
              if (!h) return null;
              return (
                <span
                  key={id}
                  className="text-[10px] px-1.5 py-0.5 rounded bg-obsidian-950 border border-amber-500/25 text-slate-400 line-through"
                >
                  {h.name}
                </span>
              );
            })}
          </div>
        </div>
      )}
      </div>
    </div>
  );
}

export function CompactMobileDraftStrip({
  blueTeamName = "Blue",
  redTeamName = "Red",
  bluePicks,
  redPicks,
  blueBans,
  redBans,
  currentStep,
  expanded,
  onToggleExpand,
}: {
  blueTeamName?: string;
  redTeamName?: string;
  bluePicks: PickSlot[];
  redPicks: PickSlot[];
  blueBans: string[];
  redBans: string[];
  currentStep: DraftStep | null;
  expanded?: boolean;
  onToggleExpand?: () => void;
}) {
  return (
    <div className="glass-panel rounded-xl p-2.5 border border-slate-800">
      <div className="grid grid-cols-2 gap-2.5">
        {/* Blue mini picks */}
        <div className="min-w-0">
          <div className="flex items-center justify-between gap-1 text-[10px] font-bold text-blueTeam-400 mb-1">
            <span className="truncate">{blueTeamName} ({bluePicks.length}/5)</span>
            <span className="text-slate-500 shrink-0">B:{blueBans.length}</span>
          </div>
          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
            {Array.from({ length: 5 }).map((_, i) => {
              const h = getHeroById(bluePicks[i]?.heroId);
              return h ? (
                <HeroAvatar key={h.id} hero={h} size="xs" />
              ) : (
                <div
                  key={i}
                  className={`w-7 h-7 shrink-0 rounded-lg border border-dashed ${
                    currentStep?.team === "blue" &&
                    currentStep.action === "pick" &&
                    i === bluePicks.length
                      ? "border-blueTeam-400 bg-blue-500/15 animate-pulse"
                      : "border-slate-700 bg-obsidian-950/70"
                  }`}
                />
              );
            })}
          </div>
        </div>

        {/* Red mini picks */}
        <div className="min-w-0">
          <div className="flex items-center justify-between gap-1 text-[10px] font-bold text-redTeam-400 mb-1">
            <span className="truncate">{redTeamName} ({redPicks.length}/5)</span>
            <span className="text-slate-500 shrink-0">B:{redBans.length}</span>
          </div>
          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
            {Array.from({ length: 5 }).map((_, i) => {
              const h = getHeroById(redPicks[i]?.heroId);
              return h ? (
                <HeroAvatar key={h.id} hero={h} size="xs" />
              ) : (
                <div
                  key={i}
                  className={`w-7 h-7 shrink-0 rounded-lg border border-dashed ${
                    currentStep?.team === "red" &&
                    currentStep.action === "pick" &&
                    i === redPicks.length
                      ? "border-redTeam-400 bg-rose-500/15 animate-pulse"
                      : "border-slate-700 bg-obsidian-950/70"
                  }`}
                />
              );
            })}
          </div>
        </div>
      </div>

      {onToggleExpand && (
        <button
          type="button"
          onClick={onToggleExpand}
          className="mt-2 pt-1.5 border-t border-slate-800/80 w-full flex items-center justify-center gap-1 text-[11px] font-bold text-slate-300 hover:text-gold-300"
        >
          {expanded ? (
            <>
              <ChevronUp className="w-3.5 h-3.5" />
              <span>Hide Full Draft Board & Bans</span>
            </>
          ) : (
            <>
              <ChevronDown className="w-3.5 h-3.5" />
              <span>Edit Team Names, Lanes & Bans</span>
            </>
          )}
        </button>
      )}

      {currentStep === null && (
        <div className="mt-2 pt-1.5 border-t border-slate-800 flex items-center justify-center gap-1.5 text-[11px] font-semibold text-gold-300">
          <ShieldAlert className="w-3.5 h-3.5" />
          <span>Draft Complete — Check Comp & Matchup Analysis</span>
        </div>
      )}
    </div>
  );
}
