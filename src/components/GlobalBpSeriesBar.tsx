"use client";

import React, { useState } from "react";
import {
  ArrowLeftRight,
  ChevronDown,
  ChevronUp,
  FastForward,
  Flame,
  Lock,
  Minus,
  Plus,
  RotateCcw,
  Trophy,
} from "lucide-react";
import { DraftState, GlobalBpRule, TeamSide } from "@/lib/types";
import { getHeroById } from "@/lib/heroData";
import {
  getSideTeamName,
  getTeamNameForKey,
  isDraftComplete,
  isUltimateBattle,
} from "@/lib/draftEngine";
import { HeroAvatar } from "@/components/HeroAvatar";

interface GlobalBpSeriesBarProps {
  draftState: DraftState;
  blueLockedCount: number;
  redLockedCount: number;
  onChangeMaxGames: (games: number) => void;
  onChangeRule: (rule: GlobalBpRule) => void;
  onSwapSides: () => void;
  onAdvanceGame: (winner?: TeamSide, swapSides?: boolean) => void;
  onSetHistoryWinner: (gameNumber: number, winner: TeamSide) => void;
  onResetCurrentGame: () => void;
  onResetSeries: () => void;
}

const PRESET_GAMES = [
  { label: "BO2", value: 2 },
  { label: "BO3", value: 3 },
  { label: "BO5", value: 5 },
  { label: "BO7", value: 7 },
];

export function GlobalBpSeriesBar({
  draftState,
  blueLockedCount,
  redLockedCount,
  onChangeMaxGames,
  onChangeRule,
  onSwapSides,
  onAdvanceGame,
  onSetHistoryWinner,
  onResetCurrentGame,
  onResetSeries,
}: GlobalBpSeriesBarProps) {
  const [showHistory, setShowHistory] = useState(false);
  const [autoSwapNext, setAutoSwapNext] = useState(true);

  const complete = isDraftComplete(draftState);
  const ultimate = isUltimateBattle(draftState);
  const canAdvance = draftState.gameNumber < draftState.maxGames;

  const blueTeamName = getSideTeamName(draftState, "blue");
  const redTeamName = getSideTeamName(draftState, "red");

  const teamAWins = draftState.seriesHistory.filter(
    (g) => g.winnerTeamKey === "A"
  ).length;
  const teamBWins = draftState.seriesHistory.filter(
    (g) => g.winnerTeamKey === "B"
  ).length;

  return (
    <div className="glass-panel rounded-2xl p-3 border border-amber-500/35 space-y-2.5">
      {/* Top Row: Series Status, Team Scoreboard, Match Games Count, Rule Toggle */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-2.5">
        {/* Left: Series Title + Team Score + Locked Count */}
        <div className="flex items-center flex-wrap gap-2">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-amber-500/20 border border-amber-400/50 text-amber-300 text-[11px] font-black uppercase tracking-wider">
            <Trophy className="w-3.5 h-3.5" />
            Global BP · Game {draftState.gameNumber}/{draftState.maxGames}
          </span>

          {ultimate && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-rose-500/20 border border-rose-400/50 text-rose-200 text-[10px] font-black uppercase tracking-wider animate-pulse">
              <Flame className="w-3.5 h-3.5 text-amber-300" />
              Game 7 Ultimate Battle · All Unlocked
            </span>
          )}

          {/* Team-tracked Series Scoreboard */}
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-obsidian-950/90 border border-slate-800 text-[11px] font-extrabold">
            <span
              className={
                draftState.blueTeamKey === "A"
                  ? "text-blueTeam-400"
                  : "text-redTeam-400"
              }
            >
              {draftState.teamAName} {teamAWins}
            </span>
            <span className="text-slate-600">–</span>
            <span
              className={
                draftState.blueTeamKey === "B"
                  ? "text-blueTeam-400"
                  : "text-redTeam-400"
              }
            >
              {teamBWins} {draftState.teamBName}
            </span>
          </div>

          <button
            type="button"
            onClick={onSwapSides}
            title="Swap which team is on Blue Side vs Red Side — Global BP locked heroes follow each team!"
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-obsidian-900 hover:bg-obsidian-700 border border-slate-700 hover:border-gold-400/60 text-[11px] font-bold text-slate-200 transition-colors"
          >
            <ArrowLeftRight className="w-3 h-3 text-gold-400" />
            <span>Swap Sides</span>
          </button>

          {!ultimate && (blueLockedCount > 0 || redLockedCount > 0) && (
            <span className="inline-flex items-center gap-1 text-[11px] text-slate-300">
              <Lock className="w-3 h-3 text-amber-400" />
              <span>
                Locked:{" "}
                <strong className="text-blueTeam-400">
                  {blueTeamName} ({blueLockedCount})
                </strong>{" "}
                /{" "}
                <strong className="text-redTeam-400">
                  {redTeamName} ({redLockedCount})
                </strong>
              </span>
            </span>
          )}
        </div>

        {/* Right: Match Games Count + Lockout Rule */}
        <div className="flex items-center flex-wrap gap-2">
          {/* Match Count Presets + Custom Stepper */}
          <div className="inline-flex items-center gap-1 bg-obsidian-950/90 border border-slate-800 rounded-xl p-1 max-w-full overflow-x-auto no-scrollbar">
            <span className="text-[10px] font-bold uppercase text-slate-400 px-1.5">
              Matches
            </span>
            {PRESET_GAMES.map((p) => (
              <button
                key={p.value}
                type="button"
                onClick={() => onChangeMaxGames(p.value)}
                className={`px-2 py-1 rounded-lg text-[10px] font-extrabold transition-colors ${
                  draftState.maxGames === p.value
                    ? "bg-amber-500 text-obsidian-950"
                    : "text-slate-300 hover:bg-obsidian-800"
                }`}
              >
                {p.label}
              </button>
            ))}
            <div className="h-4 w-px bg-slate-800 mx-0.5" />
            <button
              type="button"
              aria-label="Decrease match games"
              disabled={draftState.maxGames <= Math.max(2, draftState.gameNumber)}
              onClick={() => onChangeMaxGames(draftState.maxGames - 1)}
              className="p-1 rounded-lg text-slate-300 hover:bg-obsidian-800 disabled:opacity-35"
            >
              <Minus className="w-3 h-3" />
            </button>
            <span className="text-[11px] font-black text-amber-300 min-w-[22px] text-center">
              {draftState.maxGames}G
            </span>
            <button
              type="button"
              aria-label="Increase match games"
              disabled={draftState.maxGames >= 9}
              onClick={() => onChangeMaxGames(draftState.maxGames + 1)}
              className="p-1 rounded-lg text-slate-300 hover:bg-obsidian-800 disabled:opacity-35"
            >
              <Plus className="w-3 h-3" />
            </button>
          </div>

          {/* Per-Team vs Strict Fearless Lockout Rule */}
          <div className="inline-flex items-center bg-obsidian-950/90 border border-slate-800 rounded-xl p-1">
            <button
              type="button"
              onClick={() => onChangeRule("per-team")}
              title="Official HoK Global BP: each team cannot re-pick heroes their own team already used (follows teams when sides swap!)."
              className={`px-2 py-1 rounded-lg text-[10px] font-bold transition-colors ${
                draftState.globalBpRule === "per-team"
                  ? "bg-gold-500/25 text-gold-300 border border-gold-400/40"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              Per-Team Lock
            </button>
            <button
              type="button"
              onClick={() => onChangeRule("both-teams")}
              title="Strict Fearless: neither team can re-pick any hero played by either side in earlier games."
              className={`px-2 py-1 rounded-lg text-[10px] font-bold transition-colors ${
                draftState.globalBpRule === "both-teams"
                  ? "bg-gold-500/25 text-gold-300 border border-gold-400/40"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              Both-Teams Lock
            </button>
          </div>
        </div>
      </div>

      {/* Middle Row: Game Pills + Next Game / Series Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1.5 border-t border-slate-800/80">
        {/* Game timeline pills */}
        <div className="flex items-center flex-wrap gap-1.5">
          {Array.from({ length: draftState.maxGames }).map((_, idx) => {
            const gNum = idx + 1;
            const past = draftState.seriesHistory.find(
              (h) => h.gameNumber === gNum
            );
            const isCurrent = gNum === draftState.gameNumber;
            const isUlt = draftState.maxGames === 7 && gNum === 7;
            const winnerName = past?.winnerTeamKey
              ? getTeamNameForKey(draftState, past.winnerTeamKey)
              : undefined;

            return (
              <div
                key={gNum}
                title={winnerName ? `Game ${gNum} Winner: ${winnerName}` : `Game ${gNum}`}
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-extrabold border ${
                  isCurrent
                    ? "bg-gold-500/20 border-gold-400 text-gold-300"
                    : past
                    ? past.winner === "blue"
                      ? "bg-blue-500/15 border-blue-500/40 text-blue-300"
                      : past.winner === "red"
                      ? "bg-rose-500/15 border-rose-500/40 text-rose-300"
                      : "bg-slate-800/80 border-slate-700 text-slate-300"
                    : "bg-obsidian-950/60 border-slate-800 text-slate-500"
                }`}
              >
                <span>G{gNum}</span>
                {isUlt && <Flame className="w-2.5 h-2.5 text-amber-400" />}
                {winnerName && (
                  <span className="text-[9px] opacity-90 max-w-[60px] truncate">
                    · {winnerName}
                  </span>
                )}
              </div>
            );
          })}

          {draftState.seriesHistory.length > 0 && (
            <button
              type="button"
              onClick={() => setShowHistory((v) => !v)}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-bold text-slate-300 hover:text-white bg-obsidian-900 border border-slate-700"
            >
              <span>History ({draftState.seriesHistory.length})</span>
              {showHistory ? (
                <ChevronUp className="w-3 h-3" />
              ) : (
                <ChevronDown className="w-3 h-3" />
              )}
            </button>
          )}
        </div>

        {/* Advance / Winner / Reset Controls */}
        <div className="flex items-center flex-wrap gap-1.5">
          {canAdvance &&
            (complete ||
              draftState.bluePicks.length > 0 ||
              draftState.redPicks.length > 0) && (
              <>
                <label className="inline-flex items-center gap-1 text-[10px] text-slate-400 cursor-pointer select-none mr-1">
                  <input
                    type="checkbox"
                    name="autoSwapSides"
                    checked={autoSwapNext}
                    onChange={(e) => setAutoSwapNext(e.target.checked)}
                    className="rounded border-slate-600 bg-obsidian-950 accent-amber-500"
                  />
                  <span>Auto-Swap Sides</span>
                </label>
                <button
                  type="button"
                  onClick={() => onAdvanceGame("blue", autoSwapNext)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-blueTeam-600/90 hover:bg-blueTeam-500 text-white text-[10px] font-extrabold max-w-full"
                >
                  <FastForward className="w-3 h-3 shrink-0" />
                  <span className="truncate max-w-[140px] sm:max-w-none">{blueTeamName}</span>
                  <span className="shrink-0">Won → G{draftState.gameNumber + 1}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onAdvanceGame("red", autoSwapNext)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-redTeam-600/90 hover:bg-redTeam-500 text-white text-[10px] font-extrabold max-w-full"
                >
                  <FastForward className="w-3 h-3 shrink-0" />
                  <span className="truncate max-w-[140px] sm:max-w-none">{redTeamName}</span>
                  <span className="shrink-0">Won → G{draftState.gameNumber + 1}</span>
                </button>
              </>
            )}

          {draftState.seriesHistory.length > 0 && (
            <>
              <button
                type="button"
                onClick={onResetCurrentGame}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-obsidian-900 hover:bg-obsidian-700 border border-slate-700 text-[10px] font-bold text-slate-300"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Redo G{draftState.gameNumber}</span>
              </button>
              <button
                type="button"
                onClick={onResetSeries}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-obsidian-900 hover:bg-red-950/60 border border-slate-700 hover:border-red-500/40 text-[10px] font-bold text-slate-400 hover:text-red-200"
              >
                <span>Reset Series</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Expandable Previous Games History */}
      {showHistory && draftState.seriesHistory.length > 0 && (
        <div className="pt-2 border-t border-slate-800/80 space-y-2">
          {draftState.seriesHistory.map((rec) => {
            const gBlueName = getTeamNameForKey(draftState, rec.blueTeamKey);
            const gRedName = getTeamNameForKey(
              draftState,
              rec.blueTeamKey === "A" ? "B" : "A"
            );
            return (
              <div
                key={rec.gameNumber}
                className="rounded-xl bg-obsidian-950/85 border border-slate-800 p-2 flex flex-col md:flex-row md:items-center justify-between gap-2"
              >
                <div className="flex items-center gap-2 shrink-0 flex-wrap">
                  <span className="text-[11px] font-black text-gold-300">
                    Game {rec.gameNumber}
                  </span>
                  <div className="inline-flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onSetHistoryWinner(rec.gameNumber, "blue")}
                      className={`px-1.5 py-0.5 rounded text-[9px] font-extrabold border ${
                        rec.winner === "blue"
                          ? "bg-blue-500/25 border-blue-400 text-blue-200"
                          : "bg-obsidian-900 border-slate-700 text-slate-400 hover:text-blue-300"
                      }`}
                    >
                      {gBlueName} (B)
                    </button>
                    <button
                      type="button"
                      onClick={() => onSetHistoryWinner(rec.gameNumber, "red")}
                      className={`px-1.5 py-0.5 rounded text-[9px] font-extrabold border ${
                        rec.winner === "red"
                          ? "bg-rose-500/25 border-rose-400 text-rose-200"
                          : "bg-obsidian-900 border-slate-700 text-slate-400 hover:text-rose-300"
                      }`}
                    >
                      {gRedName} (R)
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex items-center gap-1">
                    <span className="text-[10px] font-bold text-blueTeam-400 mr-0.5">
                      {gBlueName}:
                    </span>
                    {rec.bluePicks.map((id) => {
                      const h = getHeroById(id);
                      return h ? (
                        <div key={id} title={h.name}>
                          <HeroAvatar hero={h} size="xs" />
                        </div>
                      ) : null;
                    })}
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="text-[10px] font-bold text-redTeam-400 mr-0.5">
                      {gRedName}:
                    </span>
                    {rec.redPicks.map((id) => {
                      const h = getHeroById(id);
                      return h ? (
                        <div key={id} title={h.name}>
                          <HeroAvatar hero={h} size="xs" />
                        </div>
                      ) : null;
                    })}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
