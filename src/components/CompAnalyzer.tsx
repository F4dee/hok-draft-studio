"use client";

import React, { useState } from "react";
import {
  Activity,
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  Flame,
  FolderOpen,
  ImageDown,
  Save,
  Shield,
  Sparkles,
  Swords,
  Target,
  Zap,
} from "lucide-react";
import {
  DraftComparison,
  HeroRatings,
  PickSlot,
  SavedAnalysisRecord,
} from "@/lib/types";
import { getHeroById, LANE_LABELS } from "@/lib/heroData";
import { HeroAvatar, LaneIcon, TierBadge } from "@/components/HeroAvatar";
import { ItemChip } from "@/components/ItemIcon";

interface CompAnalyzerProps {
  comparison: DraftComparison;
  bluePicks?: PickSlot[];
  redPicks?: PickSlot[];
  blueTeamName?: string;
  redTeamName?: string;
  savedAnalyses?: SavedAnalysisRecord[];
  onGoToDraft?: () => void;
  onOpenSaveResults?: () => void;
  onLoadSavedAnalysis?: (record: SavedAnalysisRecord) => void;
  onExportReportPng?: () => Promise<void>;
  onCopyReportText?: () => Promise<void>;
}

const STAT_ROWS: { key: keyof HeroRatings; label: string }[] = [
  { key: "engage", label: "Engage" },
  { key: "cc", label: "Hard CC" },
  { key: "durability", label: "Frontline" },
  { key: "burst", label: "Burst" },
  { key: "sustainedDps", label: "Sustained DPS" },
  { key: "peel", label: "Carry Peel" },
  { key: "mobility", label: "Mobility" },
  { key: "waveClear", label: "Waveclear" },
];

function getPeakPhaseLabel(spikes: { early: number; mid: number; late: number }): string {
  if (spikes.early === 0 && spikes.mid === 0 && spikes.late === 0) return "TBD";
  if (spikes.early >= spikes.mid && spikes.early >= spikes.late) return "Early Tempo";
  if (spikes.late >= spikes.mid && spikes.late >= spikes.early) return "Late Scaling";
  return "Mid Spike";
}

function PowerSpikeChart({ comparison }: { comparison: DraftComparison }) {
  const b = comparison.blue.powerSpikes;
  const r = comparison.red.powerSpikes;

  const baseY = 112;
  const toY = (val: number) => baseY - Math.max(0, Math.min(10, val)) * 9.4;
  const xs = [36, 160, 284];

  const bluePts = `${xs[0]},${toY(b.early)} ${xs[1]},${toY(b.mid)} ${xs[2]},${toY(b.late)}`;
  const redPts = `${xs[0]},${toY(r.early)} ${xs[1]},${toY(r.mid)} ${xs[2]},${toY(r.late)}`;

  const blueArea = `${xs[0]},${baseY} ${bluePts} ${xs[2]},${baseY}`;
  const redArea = `${xs[0]},${baseY} ${redPts} ${xs[2]},${baseY}`;

  return (
    <div className="w-full">
      <svg viewBox="0 0 320 138" className="w-full h-auto overflow-visible">
        <defs>
          <linearGradient id="blueSpikeFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#3b82f6" stopOpacity="0.01" />
          </linearGradient>
          <linearGradient id="redSpikeFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ef4444" stopOpacity="0.24" />
            <stop offset="100%" stopColor="#ef4444" stopOpacity="0.01" />
          </linearGradient>
        </defs>

        {/* Horizontal grid lines */}
        {[2, 5, 8, 10].map((level) => (
          <g key={level}>
            <line
              x1="22"
              y1={toY(level)}
              x2="298"
              y2={toY(level)}
              stroke="rgba(148,163,184,0.14)"
              strokeDasharray="3 3"
            />
            <text
              x="6"
              y={toY(level) + 3}
              fill="#64748b"
              fontSize="8"
              fontWeight="600"
            >
              {level}
            </text>
          </g>
        ))}

        {/* Area Fills */}
        <polygon points={blueArea} fill="url(#blueSpikeFill)" />
        <polygon points={redArea} fill="url(#redSpikeFill)" />

        {/* Lines */}
        <polyline
          fill="none"
          stroke="#60a5fa"
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          points={bluePts}
        />
        <polyline
          fill="none"
          stroke="#fb7185"
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          points={redPts}
        />

        {/* Points */}
        {[b.early, b.mid, b.late].map((v, i) => (
          <g key={`b-${i}`}>
            <circle
              cx={xs[i]}
              cy={toY(v)}
              r="4.5"
              fill="#3b82f6"
              stroke="#050811"
              strokeWidth="1.5"
            />
            <text
              x={xs[i]}
              y={toY(v) - 8}
              textAnchor="middle"
              fill="#93c5fd"
              fontSize="9"
              fontWeight="800"
            >
              {v || "-"}
            </text>
          </g>
        ))}
        {[r.early, r.mid, r.late].map((v, i) => (
          <g key={`r-${i}`}>
            <circle
              cx={xs[i]}
              cy={toY(v)}
              r="4.5"
              fill="#ef4444"
              stroke="#050811"
              strokeWidth="1.5"
            />
            <text
              x={xs[i]}
              y={toY(v) + 14}
              textAnchor="middle"
              fill="#fda4af"
              fontSize="9"
              fontWeight="800"
            >
              {v || "-"}
            </text>
          </g>
        ))}

        {/* X Axis Labels */}
        <text x={xs[0]} y="131" textAnchor="middle" fill="#94a3b8" fontSize="9" fontWeight="700">
          Early (0-4m)
        </text>
        <text x={xs[1]} y="131" textAnchor="middle" fill="#94a3b8" fontSize="9" fontWeight="700">
          Mid (4-10m)
        </text>
        <text x={xs[2]} y="131" textAnchor="middle" fill="#94a3b8" fontSize="9" fontWeight="700">
          Late (10m+)
        </text>
      </svg>
    </div>
  );
}

export function CompAnalyzer({
  comparison,
  bluePicks = [],
  redPicks = [],
  blueTeamName = "Blue Side",
  redTeamName = "Red Side",
  savedAnalyses = [],
  onGoToDraft,
  onOpenSaveResults,
  onLoadSavedAnalysis,
  onExportReportPng,
  onCopyReportText,
}: CompAnalyzerProps) {
  const [exportingPng, setExportingPng] = useState(false);
  const [copiedText, setCopiedText] = useState(false);

  const handleExportPng = async () => {
    if (!onExportReportPng) return;
    setExportingPng(true);
    try {
      await onExportReportPng();
    } finally {
      setExportingPng(false);
    }
  };

  const handleCopyText = async () => {
    if (!onCopyReportText) return;
    await onCopyReportText();
    setCopiedText(true);
    setTimeout(() => setCopiedText(false), 2000);
  };
  const {
    blue,
    red,
    laneMatchups,
    crossCounters,
    blueWinProb,
    headline,
    keyBattleground,
  } = comparison;
  const redWinProb = 100 - blueWinProb;
  const hasAnyPicks = bluePicks.length > 0 || redPicks.length > 0;

  const blueCrossCounters = crossCounters.filter((c) => c.attackerSide === "blue");
  const redCrossCounters = crossCounters.filter((c) => c.attackerSide === "red");

  const resolvedHeadline = headline
    .replace("Blue Side", blueTeamName)
    .replace("Red Side", redTeamName);

  if (!hasAnyPicks) {
    return (
      <div className="glass-panel rounded-2xl p-8 sm:p-10 gold-border text-center space-y-3">
        <div className="w-12 h-12 rounded-2xl bg-gold-500/15 border border-gold-400/40 flex items-center justify-center text-gold-300 mx-auto">
          <Swords className="w-6 h-6" />
        </div>
        <h2 className="text-base sm:text-lg font-extrabold text-white">
          Draft Heroes to Unlock Comp & Matchup Analysis
        </h2>
        <p className="text-xs sm:text-sm text-slate-400 max-w-md mx-auto">
          Lock picks in the Live Draft Studio to see 5-lane head-to-head advantage
          meters, 5v5 cross-lane hard counters, active team synergies, power spike
          curves, and visual counter-item builds.
        </p>
        <div className="flex items-center justify-center gap-2 flex-wrap">
          {onGoToDraft && (
            <button
              type="button"
              onClick={onGoToDraft}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-gold-500 hover:bg-gold-400 text-obsidian-950 text-xs font-extrabold uppercase tracking-wider shadow-gold-glow transition-all"
            >
              <Swords className="w-4 h-4" />
              <span>Open Live Draft Studio</span>
            </button>
          )}
          {onOpenSaveResults && savedAnalyses.length > 0 && (
            <button
              type="button"
              onClick={onOpenSaveResults}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-obsidian-900 hover:bg-obsidian-700 border border-gold-500/40 text-gold-300 text-xs font-extrabold transition-all"
            >
              <FolderOpen className="w-4 h-4" />
              <span>Saved Reports ({savedAnalyses.length})</span>
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Comp & Matchups Action Header: Save Result, Export PNG, Copy Report */}
      <div className="glass-panel rounded-2xl px-4 py-3 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div>
          <h2 className="text-sm sm:text-base font-extrabold text-white flex items-center gap-2">
            <Activity className="w-4 h-4 text-gold-400" />
            <span>Comp &amp; Matchups Analysis</span>
          </h2>
          <p className="text-[11px] text-slate-400">
            Save matchup results offline, copy Discord breakdown, or export a broadcast report PNG.
          </p>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          {onOpenSaveResults && (
            <button
              type="button"
              onClick={onOpenSaveResults}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-obsidian-900 hover:bg-obsidian-700 border border-gold-500/40 text-xs font-bold text-gold-300"
            >
              <Save className="w-3.5 h-3.5" />
              <span>
                Save Result
                {savedAnalyses.length > 0 ? ` (${savedAnalyses.length})` : ""}
              </span>
            </button>
          )}
          {onCopyReportText && (
            <button
              type="button"
              onClick={handleCopyText}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-obsidian-900 hover:bg-obsidian-700 border border-slate-700 text-xs font-bold text-slate-200"
            >
              {copiedText ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="text-emerald-300">Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy Report</span>
                </>
              )}
            </button>
          )}
          {onExportReportPng && (
            <button
              type="button"
              disabled={exportingPng}
              onClick={handleExportPng}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gold-500 hover:bg-gold-400 text-obsidian-950 text-xs font-extrabold shadow-gold-glow disabled:opacity-50"
            >
              <ImageDown className="w-3.5 h-3.5" />
              <span>{exportingPng ? "Exporting..." : "Export Report PNG"}</span>
            </button>
          )}
        </div>
      </div>

      {/* Quick-Load Saved Comp Reports Strip */}
      {savedAnalyses.length > 0 && onLoadSavedAnalysis && (
        <div className="glass-panel rounded-2xl px-4 py-3 border border-slate-800/80 flex items-center gap-2 overflow-x-auto no-scrollbar">
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-gold-300 shrink-0 inline-flex items-center gap-1">
            <FolderOpen className="w-3.5 h-3.5" />
            Saved Results:
          </span>
          {savedAnalyses.slice(0, 6).map((rec) => (
            <button
              key={rec.id}
              type="button"
              onClick={() => onLoadSavedAnalysis(rec)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-obsidian-950/90 hover:bg-obsidian-800 border border-slate-800 hover:border-gold-500/40 text-[11px] font-bold text-slate-200 shrink-0 transition-colors"
            >
              <span className="max-w-[140px] truncate">{rec.name}</span>
              <span className="text-[10px] text-gold-300 tabular-nums">
                {rec.blueWinProb}%-{100 - rec.blueWinProb}%
              </span>
            </button>
          ))}
        </div>
      )}

      {/* 5v5 Broadcast Face-Off & Draft Edge Banner */}
      <div className="glass-panel rounded-2xl p-4 sm:p-5 gold-border space-y-4">
        {/* Top Teams 5v5 Strip */}
        <div className="grid grid-cols-1 lg:grid-cols-11 gap-3 items-center">
          {/* Blue Team Summary */}
          <div className="lg:col-span-5 rounded-xl bg-blue-500/8 border border-blueTeam-500/30 p-3">
            <div className="flex items-center justify-between gap-2 mb-2">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-blueTeam-400 shrink-0" />
                  <span className="text-xs sm:text-sm font-black text-white truncate">
                    {blueTeamName}
                  </span>
                </div>
                <span className="text-[10px] font-semibold text-blue-300/90">
                  {blue.archetypeLabel} · {getPeakPhaseLabel(blue.powerSpikes)}
                </span>
              </div>
              <div className="text-right shrink-0">
                <div className="text-lg font-black text-blueTeam-400 leading-none">
                  {blue.overallScore}
                </div>
                <div className="text-[9px] uppercase tracking-wider text-slate-400">
                  Score
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              {Array.from({ length: 5 }).map((_, i) => {
                const h = getHeroById(bluePicks[i]?.heroId);
                return h ? (
                  <div key={h.id} title={`${h.name} (${bluePicks[i].assignedLane})`}>
                    <HeroAvatar hero={h} size="sm" />
                  </div>
                ) : (
                  <div
                    key={i}
                    className="w-9 h-9 rounded-xl border border-dashed border-slate-700 bg-obsidian-950/60"
                  />
                );
              })}
            </div>
          </div>

          {/* Center VS & Win Prob */}
          <div className="lg:col-span-1 flex lg:flex-col items-center justify-center gap-1.5">
            <span className="text-[10px] font-black uppercase tracking-widest text-gold-400">
              VS
            </span>
            <span className="text-xs font-extrabold text-slate-200 whitespace-nowrap">
              {blueWinProb}% · {redWinProb}%
            </span>
          </div>

          {/* Red Team Summary */}
          <div className="lg:col-span-5 rounded-xl bg-rose-500/8 border border-redTeam-500/30 p-3">
            <div className="flex items-center justify-between gap-2 mb-2">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-redTeam-400 shrink-0" />
                  <span className="text-xs sm:text-sm font-black text-white truncate">
                    {redTeamName}
                  </span>
                </div>
                <span className="text-[10px] font-semibold text-rose-300/90">
                  {red.archetypeLabel} · {getPeakPhaseLabel(red.powerSpikes)}
                </span>
              </div>
              <div className="text-right shrink-0">
                <div className="text-lg font-black text-redTeam-400 leading-none">
                  {red.overallScore}
                </div>
                <div className="text-[9px] uppercase tracking-wider text-slate-400">
                  Score
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1.5 lg:justify-end">
              {Array.from({ length: 5 }).map((_, i) => {
                const h = getHeroById(redPicks[i]?.heroId);
                return h ? (
                  <div key={h.id} title={`${h.name} (${redPicks[i].assignedLane})`}>
                    <HeroAvatar hero={h} size="sm" />
                  </div>
                ) : (
                  <div
                    key={i}
                    className="w-9 h-9 rounded-xl border border-dashed border-slate-700 bg-obsidian-950/60"
                  />
                );
              })}
            </div>
          </div>
        </div>

        {/* Win Edge Bar + Headline */}
        <div className="space-y-2">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
            <h2 className="text-xs sm:text-sm font-extrabold text-white">
              {resolvedHeadline}
            </h2>
            <div className="flex items-center gap-2 text-[11px] font-bold">
              <span className="text-blueTeam-400">
                {blueTeamName} {blueWinProb}%
              </span>
              <span className="text-slate-600">/</span>
              <span className="text-redTeam-400">
                {redTeamName} {redWinProb}%
              </span>
            </div>
          </div>

          <div className="h-3 rounded-full bg-obsidian-950 overflow-hidden flex border border-slate-800 relative">
            <div
              className="bg-gradient-to-r from-blueTeam-600 to-blueTeam-400 transition-all duration-500"
              style={{ width: `${blueWinProb}%` }}
            />
            <div
              className="bg-gradient-to-r from-redTeam-400 to-redTeam-600 transition-all duration-500"
              style={{ width: `${redWinProb}%` }}
            />
            <div className="absolute left-1/2 top-0 bottom-0 w-0.5 bg-white/40 -translate-x-1/2" />
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-300 pt-0.5">
            <Flame className="w-4 h-4 text-gold-400 shrink-0" />
            <span>
              <strong className="text-gold-300">Key Battleground:</strong>{" "}
              {keyBattleground
                .replace("Blue", blueTeamName)
                .replace("Red", redTeamName)}
            </span>
          </div>
        </div>
      </div>

      {/* 5-Lane Head-to-Head Matchups with Visual Advantage Meters */}
      <div className="glass-panel rounded-2xl p-4">
        <div className="flex items-center justify-between gap-2 mb-3">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-white flex items-center gap-1.5">
            <Shield className="w-4 h-4 text-gold-400" />
            5-Lane Head-to-Head Matchups
          </h3>
          <span className="text-[10px] text-slate-400 hidden sm:inline">
            Based on direct counters, early lane tempo & tier
          </span>
        </div>

        <div className="space-y-2">
          {laneMatchups.map((m) => {
            // Convert scoreDelta (-15..+15) to visual bar shift (0..50% from center)
            const shiftPct = Math.min(48, Math.abs(m.scoreDelta) * 3.5);

            return (
              <div
                key={m.lane}
                className={`rounded-xl border p-2.5 grid grid-cols-1 md:grid-cols-12 items-center gap-2.5 transition-colors ${
                  m.advantage === "blue"
                    ? "bg-blue-950/20 border-blueTeam-500/25"
                    : m.advantage === "red"
                    ? "bg-rose-950/20 border-redTeam-500/25"
                    : "bg-obsidian-950/80 border-slate-800"
                }`}
              >
                {/* Lane Label */}
                <div className="md:col-span-2 flex items-center gap-1.5 text-xs font-extrabold text-gold-300">
                  <LaneIcon lane={m.lane} className="w-4 h-4 shrink-0" />
                  <span>{LANE_LABELS[m.lane]}</span>
                </div>

                {/* Blue vs Red Face-Off + Tug-of-War Meter */}
                <div className="md:col-span-5 flex flex-col gap-1.5 min-w-0">
                  <div className="flex items-center justify-between gap-2 min-w-0">
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      {m.blueHero ? (
                        <>
                          <HeroAvatar hero={m.blueHero} size="xs" />
                          <div className="min-w-0">
                            <span className="text-xs font-bold text-blue-200 truncate block">
                              {m.blueHero.name}
                            </span>
                          </div>
                          <TierBadge tier={m.blueHero.tier} />
                        </>
                      ) : (
                        <span className="text-xs text-slate-500">TBD</span>
                      )}
                    </div>

                    <span
                      className={`px-2 py-0.5 rounded-full text-[9px] font-extrabold uppercase shrink-0 border ${
                        m.advantage === "blue"
                          ? "bg-blue-500/20 text-blue-300 border-blue-500/40"
                          : m.advantage === "red"
                          ? "bg-rose-500/20 text-rose-300 border-rose-500/40"
                          : m.advantage === "even"
                          ? "bg-slate-700/50 text-slate-200 border-slate-600/50"
                          : "bg-obsidian-800 text-slate-500 border-slate-800"
                      }`}
                    >
                      {m.advantage === "blue"
                        ? `${blueTeamName.slice(0, 10)} Edge`
                        : m.advantage === "red"
                        ? `${redTeamName.slice(0, 10)} Edge`
                        : m.advantage === "even"
                        ? "Even"
                        : "Pending"}
                    </span>

                    <div className="flex items-center gap-2 min-w-0 flex-1 justify-end">
                      {m.redHero ? (
                        <>
                          <TierBadge tier={m.redHero.tier} />
                          <div className="min-w-0 text-right">
                            <span className="text-xs font-bold text-rose-200 truncate block">
                              {m.redHero.name}
                            </span>
                          </div>
                          <HeroAvatar hero={m.redHero} size="xs" />
                        </>
                      ) : (
                        <span className="text-xs text-slate-500">TBD</span>
                      )}
                    </div>
                  </div>

                  {/* Centered Advantage Bar */}
                  {m.blueHero && m.redHero && (
                    <div className="h-1.5 rounded-full bg-obsidian-950 border border-slate-800/80 relative overflow-hidden">
                      <div className="absolute left-1/2 top-0 bottom-0 w-px bg-slate-600 z-10" />
                      {m.scoreDelta > 0 && (
                        <div
                          className="absolute top-0 bottom-0 bg-blueTeam-400 rounded-l-full"
                          style={{
                            right: "50%",
                            width: `${shiftPct}%`,
                          }}
                        />
                      )}
                      {m.scoreDelta < 0 && (
                        <div
                          className="absolute top-0 bottom-0 bg-redTeam-400 rounded-r-full"
                          style={{
                            left: "50%",
                            width: `${shiftPct}%`,
                          }}
                        />
                      )}
                    </div>
                  )}
                </div>

                {/* Matchup Tip */}
                <div className="md:col-span-5 text-[11px] text-slate-300 leading-snug">
                  {m.tip}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* NEW: 5v5 Cross-Lane Counter Matrix & Active Team Synergies */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* 5v5 Cross-Team Hard Counters */}
        <div className="glass-panel rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-white flex items-center gap-1.5">
              <Zap className="w-4 h-4 text-gold-400" />
              5v5 Cross-Lane Counters
            </h3>
            <span className="text-[10px] font-bold text-slate-400">
              <span className="text-blueTeam-400">{blueCrossCounters.length}</span>{" "}
              vs{" "}
              <span className="text-redTeam-400">{redCrossCounters.length}</span>
            </span>
          </div>

          {crossCounters.length > 0 ? (
            <div className="space-y-1.5 max-h-[300px] overflow-y-auto pr-1">
              {crossCounters.map((c, i) => {
                const attacker = getHeroById(c.attackerId);
                const target = getHeroById(c.targetId);
                if (!attacker || !target) return null;
                const isBlueAtk = c.attackerSide === "blue";
                return (
                  <div
                    key={`${c.attackerId}-${c.targetId}-${i}`}
                    className={`rounded-xl p-2 border flex items-start gap-2 ${
                      isBlueAtk
                        ? "bg-blue-950/20 border-blueTeam-500/25"
                        : "bg-rose-950/20 border-redTeam-500/25"
                    }`}
                  >
                    <div className="flex items-center gap-1 shrink-0 mt-0.5">
                      <HeroAvatar hero={attacker} size="xs" />
                      <ArrowRight
                        className={`w-3 h-3 ${
                          isBlueAtk ? "text-blueTeam-400" : "text-redTeam-400"
                        }`}
                      />
                      <HeroAvatar hero={target} size="xs" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1 flex-wrap">
                        <span className="text-[11px] font-bold text-white">
                          <span
                            className={
                              isBlueAtk ? "text-blue-300" : "text-rose-300"
                            }
                          >
                            {attacker.name}
                          </span>{" "}
                          <span className="text-slate-500 font-normal">
                            counters
                          </span>{" "}
                          <span
                            className={
                              isBlueAtk ? "text-rose-300" : "text-blue-300"
                            }
                          >
                            {target.name}
                          </span>
                        </span>
                        <span
                          className={`text-[9px] font-black uppercase px-1.5 py-0.5 rounded border ${
                            c.weight >= 9
                              ? "bg-rose-500/20 border-rose-400/40 text-rose-300"
                              : c.weight >= 8
                              ? "bg-amber-500/15 border-amber-400/40 text-amber-300"
                              : "bg-slate-700/50 border-slate-600/50 text-slate-300"
                          }`}
                        >
                          {c.weight >= 9 ? "Hard" : c.weight >= 8 ? "Strong" : "Edge"}
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-400 leading-snug mt-0.5">
                        {c.reason}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-xs text-slate-500 bg-obsidian-950/60 border border-slate-800 rounded-xl p-4 text-center">
              Draft heroes on both sides to detect cross-lane hard counters (e.g., Roam vs Farm or Mid vs Jungle).
            </p>
          )}
        </div>

        {/* Active Team Synergies */}
        <div className="glass-panel rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-white flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-emerald-400" />
              Active Team Synergies
            </h3>
            <span className="text-[10px] font-bold text-slate-400">
              <span className="text-blueTeam-400">{blue.activeSynergies.length}</span>{" "}
              ·{" "}
              <span className="text-redTeam-400">{red.activeSynergies.length}</span>
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {[
              { name: blueTeamName, list: blue.activeSynergies, color: "text-blueTeam-400", border: "border-blueTeam-500/25" },
              { name: redTeamName, list: red.activeSynergies, color: "text-redTeam-400", border: "border-redTeam-500/25" },
            ].map((side) => (
              <div key={side.name} className="space-y-1.5">
                <div className={`text-[10px] font-extrabold uppercase tracking-wider ${side.color}`}>
                  {side.name} Combos
                </div>
                {side.list.length > 0 ? (
                  side.list.map((syn) => {
                    const ha = getHeroById(syn.heroAId);
                    const hb = getHeroById(syn.heroBId);
                    if (!ha || !hb) return null;
                    return (
                      <div
                        key={`${syn.heroAId}-${syn.heroBId}`}
                        className={`rounded-xl bg-obsidian-950/85 border ${side.border} p-2 space-y-1`}
                      >
                        <div className="flex items-center gap-1.5">
                          <HeroAvatar hero={ha} size="xs" />
                          <span className="text-emerald-400 text-[10px] font-black">+</span>
                          <HeroAvatar hero={hb} size="xs" />
                          <span className="text-[11px] font-bold text-white truncate">
                            {ha.name} + {hb.name}
                          </span>
                        </div>
                        <p className="text-[10px] text-slate-400 leading-snug">
                          {syn.reason}
                        </p>
                      </div>
                    );
                  })
                ) : (
                  <p className="text-[11px] text-slate-500 bg-obsidian-950/60 border border-slate-800 rounded-xl p-3">
                    No active duo synergies locked yet.
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Main Analytics Grid: Profile Bars + Power Spikes + Damage Split */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Team Attributes Head-to-Head */}
        <div className="glass-panel rounded-2xl p-4">
          <div className="flex items-center justify-between gap-2 mb-3 flex-wrap">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-white flex items-center gap-1.5">
              <Activity className="w-4 h-4 text-gold-400" />
              Comp Profile Comparison
            </h3>
            <div className="flex items-center gap-3 text-[10px] font-bold">
              <span className="text-blueTeam-400">{blueTeamName}</span>
              <span className="text-redTeam-400">{redTeamName}</span>
            </div>
          </div>

          <div className="space-y-2.5">
            {STAT_ROWS.map(({ key, label }) => {
              const bVal = blue.ratings[key];
              const rVal = red.ratings[key];
              const bHigher = bVal > rVal;
              const rHigher = rVal > bVal;
              return (
                <div key={key} className="grid grid-cols-11 items-center gap-2 text-xs">
                  <div className="col-span-4 flex items-center justify-end gap-2">
                    <span
                      className={`text-[11px] font-bold w-6 text-right ${
                        bHigher ? "text-blue-300" : "text-slate-400"
                      }`}
                    >
                      {bVal || "-"}
                    </span>
                    <div className="flex-1 h-2 rounded-full bg-obsidian-950 overflow-hidden flex justify-end">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          bHigher ? "bg-blueTeam-400" : "bg-blueTeam-600/70"
                        }`}
                        style={{ width: `${Math.min(100, bVal * 10)}%` }}
                      />
                    </div>
                  </div>

                  <div className="col-span-3 text-center text-[10px] font-bold uppercase text-slate-400 leading-tight break-words">
                    {label}
                  </div>

                  <div className="col-span-4 flex items-center gap-2">
                    <div className="flex-1 h-2 rounded-full bg-obsidian-950 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          rHigher ? "bg-redTeam-400" : "bg-redTeam-600/70"
                        }`}
                        style={{ width: `${Math.min(100, rVal * 10)}%` }}
                      />
                    </div>
                    <span
                      className={`text-[11px] font-bold w-6 ${
                        rHigher ? "text-rose-300" : "text-slate-400"
                      }`}
                    >
                      {rVal || "-"}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Power Spikes + Damage Split */}
        <div className="flex flex-col gap-4">
          <div className="glass-panel rounded-2xl p-4">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-white flex items-center gap-1.5">
                <Target className="w-4 h-4 text-gold-400" />
                Power Spike Curve
              </h3>
              <div className="flex items-center gap-3 text-[10px] font-bold">
                <span className="flex items-center gap-1 text-blueTeam-400">
                  <span className="w-2 h-2 rounded-full bg-blueTeam-400" />{" "}
                  {blueTeamName}
                </span>
                <span className="flex items-center gap-1 text-redTeam-400">
                  <span className="w-2 h-2 rounded-full bg-redTeam-400" />{" "}
                  {redTeamName}
                </span>
              </div>
            </div>
            <PowerSpikeChart comparison={comparison} />
          </div>

          <div className="glass-panel rounded-2xl p-4">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-white mb-3 flex items-center gap-1.5">
              <Swords className="w-4 h-4 text-gold-400" />
              Damage Profile Split (Physical / Magical / True)
            </h3>
            <div className="space-y-3">
              {[
                { label: blueTeamName, split: blue.damageSplit, color: "text-blueTeam-400" },
                { label: redTeamName, split: red.damageSplit, color: "text-redTeam-400" },
              ].map((row) => (
                <div key={row.label}>
                  <div className="flex items-center justify-between text-[11px] mb-1">
                    <span className={`font-bold ${row.color}`}>{row.label}</span>
                    <span className="text-slate-400">
                      <span className="text-orange-400 font-semibold">
                        AD {row.split.physical}%
                      </span>{" "}
                      ·{" "}
                      <span className="text-sky-400 font-semibold">
                        AP {row.split.magical}%
                      </span>{" "}
                      ·{" "}
                      <span className="text-amber-300 font-semibold">
                        True {row.split.trueDamage}%
                      </span>
                    </span>
                  </div>
                  <div className="h-2.5 rounded-full bg-obsidian-950 overflow-hidden flex border border-slate-800">
                    <div
                      className="bg-orange-500 transition-all"
                      style={{ width: `${row.split.physical}%` }}
                    />
                    <div
                      className="bg-sky-400 transition-all"
                      style={{ width: `${row.split.magical}%` }}
                    />
                    <div
                      className="bg-amber-300 transition-all"
                      style={{ width: `${row.split.trueDamage}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Team Blueprints: Win Conditions, Strengths, Vulnerabilities & Visual Counter-Items */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {[
          {
            label: `${blueTeamName} Blueprint`,
            data: blue,
            accent: "border-blueTeam-500/35",
            topBar: "from-blue-500/80 via-sky-400/50 to-transparent",
            titleColor: "text-blueTeam-400",
          },
          {
            label: `${redTeamName} Blueprint`,
            data: red,
            accent: "border-redTeam-500/35",
            topBar: "from-rose-500/80 via-red-400/50 to-transparent",
            titleColor: "text-redTeam-400",
          },
        ].map(({ label, data, accent, topBar, titleColor }) => (
          <div
            key={label}
            className={`glass-panel rounded-2xl overflow-hidden border ${accent}`}
          >
            <div className={`h-1 w-full bg-gradient-to-r ${topBar}`} />
            <div className="p-4 space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <h3
                  className={`text-xs font-extrabold uppercase tracking-wider ${titleColor}`}
                >
                  {label}
                </h3>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-obsidian-950 border border-slate-800 text-slate-300">
                  {data.archetypeLabel}
                </span>
              </div>

              {/* Win Conditions */}
              <div>
                <div className="text-[10px] font-bold uppercase text-emerald-400 mb-1.5">
                  Win Conditions
                </div>
                {data.winConditions.length > 0 ? (
                  <ul className="space-y-1.5">
                    {data.winConditions.map((w, i) => (
                      <li
                        key={i}
                        className="text-[11px] text-slate-200 flex items-start gap-1.5"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                        <span>{w}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-[11px] text-slate-500">
                    Pick heroes to unlock win conditions.
                  </p>
                )}
              </div>

              {/* Vulnerabilities */}
              {data.weaknesses.length > 0 && (
                <div>
                  <div className="text-[10px] font-bold uppercase text-amber-400 mb-1.5">
                    Vulnerabilities
                  </div>
                  <ul className="space-y-1">
                    {data.weaknesses.map((w, i) => (
                      <li
                        key={i}
                        className="text-[11px] text-amber-200 flex items-start gap-1.5"
                      >
                        <AlertCircle className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                        <span>{w}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Visual Counter-Build Recommendations with Real Item Icons */}
              {data.counterItems.length > 0 && (
                <div>
                  <div className="text-[10px] font-bold uppercase text-gold-400 mb-1.5">
                    Recommended Counter Items
                  </div>
                  <div className="space-y-2">
                    {data.counterItems.map((alert) => (
                      <div
                        key={alert.id}
                        className="rounded-xl bg-obsidian-950/90 border border-slate-800 p-2.5 space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <span className="text-[10px] font-black uppercase tracking-wider text-gold-300">
                            {alert.category}
                          </span>
                          <div className="flex items-center gap-1">
                            <span className="text-[9px] text-slate-500 mr-0.5">
                              vs
                            </span>
                            {alert.targetHeroIds.map((hid) => {
                              const th = getHeroById(hid);
                              return th ? (
                                <div key={hid} title={th.name}>
                                  <HeroAvatar hero={th} size="xs" />
                                </div>
                              ) : null;
                            })}
                          </div>
                        </div>
                        <p className="text-[11px] text-slate-300 leading-snug">
                          {alert.reason}
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {alert.itemNames.map((itemName) => (
                            <ItemChip key={itemName} name={itemName} compact />
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
