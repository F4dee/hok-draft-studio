"use client";

import React from "react";
import {
  Activity,
  AlertCircle,
  CheckCircle2,
  Flame,
  Shield,
  Swords,
  Target,
} from "lucide-react";
import { DraftComparison, HeroRatings } from "@/lib/types";
import { LANE_LABELS } from "@/lib/heroData";
import { HeroAvatar, LaneIcon } from "@/components/HeroAvatar";

interface CompAnalyzerProps {
  comparison: DraftComparison;
  blueTeamName?: string;
  redTeamName?: string;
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

function PowerSpikeChart({ comparison }: { comparison: DraftComparison }) {
  const b = comparison.blue.powerSpikes;
  const r = comparison.red.powerSpikes;

  const toY = (val: number) => 110 - Math.max(0, Math.min(10, val)) * 9.5;
  const xs = [35, 160, 285];

  const bluePts = `${xs[0]},${toY(b.early)} ${xs[1]},${toY(b.mid)} ${xs[2]},${toY(b.late)}`;
  const redPts = `${xs[0]},${toY(r.early)} ${xs[1]},${toY(r.mid)} ${xs[2]},${toY(r.late)}`;

  return (
    <div className="w-full">
      <svg viewBox="0 0 320 135" className="w-full h-auto overflow-visible">
        {/* Horizontal grid lines */}
        {[2, 5, 8, 10].map((level) => (
          <g key={level}>
            <line
              x1="20"
              y1={toY(level)}
              x2="300"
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

        {/* Lines */}
        <polyline
          fill="none"
          stroke="#60a5fa"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
          points={bluePts}
        />
        <polyline
          fill="none"
          stroke="#fb7185"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
          points={redPts}
        />

        {/* Points */}
        {[b.early, b.mid, b.late].map((v, i) => (
          <g key={`b-${i}`}>
            <circle cx={xs[i]} cy={toY(v)} r="4.5" fill="#3b82f6" stroke="#050811" strokeWidth="1.5" />
            <text x={xs[i]} y={toY(v) - 8} textAnchor="middle" fill="#93c5fd" fontSize="9" fontWeight="700">
              {v || "-"}
            </text>
          </g>
        ))}
        {[r.early, r.mid, r.late].map((v, i) => (
          <g key={`r-${i}`}>
            <circle cx={xs[i]} cy={toY(v)} r="4.5" fill="#ef4444" stroke="#050811" strokeWidth="1.5" />
            <text x={xs[i]} y={toY(v) + 14} textAnchor="middle" fill="#fda4af" fontSize="9" fontWeight="700">
              {v || "-"}
            </text>
          </g>
        ))}

        {/* X Axis Labels */}
        <text x={xs[0]} y="129" textAnchor="middle" fill="#94a3b8" fontSize="9" fontWeight="700">
          Early (0-4m)
        </text>
        <text x={xs[1]} y="129" textAnchor="middle" fill="#94a3b8" fontSize="9" fontWeight="700">
          Mid (4-10m)
        </text>
        <text x={xs[2]} y="129" textAnchor="middle" fill="#94a3b8" fontSize="9" fontWeight="700">
          Late (10m+)
        </text>
      </svg>
    </div>
  );
}

export function CompAnalyzer({
  comparison,
  blueTeamName = "Blue Side",
  redTeamName = "Red Side",
}: CompAnalyzerProps) {
  const { blue, red, laneMatchups, blueWinProb, headline, keyBattleground } =
    comparison;
  const redWinProb = 100 - blueWinProb;

  return (
    <div className="space-y-4">
      {/* Draft Edge Meter Banner */}
      <div className="glass-panel rounded-2xl p-4 gold-border">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
          <div>
            <div className="text-[10px] font-bold uppercase tracking-widest text-gold-400">
              Honor of Kings Comp Evaluation
            </div>
            <h2 className="text-sm sm:text-base font-extrabold text-white mt-0.5">
              {headline}
            </h2>
          </div>
          <div className="flex items-center gap-3 text-xs font-extrabold">
            <span className="text-blueTeam-400">
              {blueTeamName} {blue.overallScore}/100 ({blueWinProb}%)
            </span>
            <span className="text-slate-600">vs</span>
            <span className="text-redTeam-400">
              {redTeamName} {red.overallScore}/100 ({redWinProb}%)
            </span>
          </div>
        </div>

        {/* Win Prob Bar */}
        <div className="h-3 rounded-full bg-obsidian-950 overflow-hidden flex border border-slate-800">
          <div
            className="bg-gradient-to-r from-blueTeam-600 to-blueTeam-400 transition-all duration-500"
            style={{ width: `${blueWinProb}%` }}
          />
          <div
            className="bg-gradient-to-r from-redTeam-400 to-redTeam-600 transition-all duration-500"
            style={{ width: `${redWinProb}%` }}
          />
        </div>

        <div className="mt-2.5 flex items-center gap-2 text-xs text-slate-300">
          <Flame className="w-4 h-4 text-gold-400 shrink-0" />
          <span>
            <strong className="text-gold-300">Key Battleground:</strong>{" "}
            {keyBattleground}
          </span>
        </div>
      </div>

      {/* Main Analytics Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Team Attributes Head-to-Head */}
        <div className="glass-panel rounded-2xl p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-white flex items-center gap-1.5">
              <Activity className="w-4 h-4 text-gold-400" />
              Comp Profile Comparison
            </h3>
            <div className="flex items-center gap-3 text-[10px] font-bold">
              <span className="text-blueTeam-400">Blue: {blue.archetypeLabel}</span>
              <span className="text-redTeam-400">Red: {red.archetypeLabel}</span>
            </div>
          </div>

          <div className="space-y-2.5">
            {STAT_ROWS.map(({ key, label }) => {
              const bVal = blue.ratings[key];
              const rVal = red.ratings[key];
              return (
                <div key={key} className="grid grid-cols-11 items-center gap-2 text-xs">
                  <div className="col-span-4 flex items-center justify-end gap-2">
                    <span className="text-[11px] font-bold text-blueTeam-400 w-6 text-right">
                      {bVal || "-"}
                    </span>
                    <div className="flex-1 h-2 rounded-full bg-obsidian-950 overflow-hidden flex justify-end">
                      <div
                        className="h-full bg-blueTeam-500 rounded-full transition-all duration-500"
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
                        className="h-full bg-redTeam-500 rounded-full transition-all duration-500"
                        style={{ width: `${Math.min(100, rVal * 10)}%` }}
                      />
                    </div>
                    <span className="text-[11px] font-bold text-redTeam-400 w-6">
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
                  <span className="w-2 h-2 rounded-full bg-blueTeam-400" /> Blue
                </span>
                <span className="flex items-center gap-1 text-redTeam-400">
                  <span className="w-2 h-2 rounded-full bg-redTeam-400" /> Red
                </span>
              </div>
            </div>
            <PowerSpikeChart comparison={comparison} />
          </div>

          <div className="glass-panel rounded-2xl p-4">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-white mb-3 flex items-center gap-1.5">
              <Swords className="w-4 h-4 text-gold-400" />
              Damage Profile Split (Phys / Mag / True)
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
                      AD {row.split.physical}% · AP {row.split.magical}% · True{" "}
                      {row.split.trueDamage}%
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

      {/* 5-Lane Matchups */}
      <div className="glass-panel rounded-2xl p-4">
        <h3 className="text-xs font-extrabold uppercase tracking-wider text-white mb-3 flex items-center gap-1.5">
          <Shield className="w-4 h-4 text-gold-400" />
          5-Lane Head-to-Head Matchups
        </h3>
        <div className="space-y-2">
          {laneMatchups.map((m) => (
            <div
              key={m.lane}
              className="rounded-xl bg-obsidian-950/80 border border-slate-800 p-2.5 grid grid-cols-1 md:grid-cols-12 items-center gap-2"
            >
              <div className="md:col-span-2 flex items-center gap-1.5 text-xs font-bold text-gold-300">
                <LaneIcon lane={m.lane} className="w-4 h-4" />
                <span>{LANE_LABELS[m.lane]}</span>
              </div>

              <div className="md:col-span-5 flex items-center justify-between gap-2 min-w-0">
                <div className="flex items-center gap-1.5 min-w-0 flex-1">
                  {m.blueHero ? (
                    <>
                      <HeroAvatar hero={m.blueHero} size="xs" />
                      <span className="text-xs font-bold text-blueTeam-400 truncate">
                        {m.blueHero.name}
                      </span>
                    </>
                  ) : (
                    <span className="text-xs text-slate-500">TBD</span>
                  )}
                </div>

                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase shrink-0 ${
                    m.advantage === "blue"
                      ? "bg-blue-500/20 text-blue-300 border border-blue-500/40"
                      : m.advantage === "red"
                      ? "bg-rose-500/20 text-rose-300 border border-rose-500/40"
                      : m.advantage === "even"
                      ? "bg-slate-700/50 text-slate-300"
                      : "bg-obsidian-800 text-slate-500"
                  }`}
                >
                  {m.advantage === "blue"
                    ? "Blue Edge"
                    : m.advantage === "red"
                    ? "Red Edge"
                    : m.advantage === "even"
                    ? "Even"
                    : "Pending"}
                </span>

                <div className="flex items-center gap-1.5 min-w-0 flex-1 justify-end">
                  {m.redHero ? (
                    <>
                      <span className="text-xs font-bold text-redTeam-400 truncate">
                        {m.redHero.name}
                      </span>
                      <HeroAvatar hero={m.redHero} size="xs" />
                    </>
                  ) : (
                    <span className="text-xs text-slate-500">TBD</span>
                  )}
                </div>
              </div>

              <div className="md:col-span-5 text-[11px] text-slate-300">
                {m.tip}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Win Conditions & Counter-Itemization for Both Sides */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {[
          { label: `${blueTeamName} Blueprint`, data: blue, accent: "border-blueTeam-500/35", titleColor: "text-blueTeam-400" },
          { label: `${redTeamName} Blueprint`, data: red, accent: "border-redTeam-500/35", titleColor: "text-redTeam-400" },
        ].map(({ label, data, accent, titleColor }) => (
          <div key={label} className={`glass-panel rounded-2xl p-4 border ${accent} space-y-3`}>
            <div className="flex items-center justify-between">
              <h3 className={`text-xs font-extrabold uppercase tracking-wider ${titleColor}`}>
                {label}
              </h3>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-obsidian-950 text-slate-300">
                {data.archetypeLabel}
              </span>
            </div>

            <div>
              <div className="text-[10px] font-bold uppercase text-emerald-400 mb-1.5">
                Win Conditions
              </div>
              {data.winConditions.length > 0 ? (
                <ul className="space-y-1.5">
                  {data.winConditions.map((w, i) => (
                    <li key={i} className="text-[11px] text-slate-200 flex items-start gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                      <span>{w}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-[11px] text-slate-500">Pick heroes to unlock win conditions.</p>
              )}
            </div>

            {data.weaknesses.length > 0 && (
              <div>
                <div className="text-[10px] font-bold uppercase text-amber-400 mb-1.5">
                  Vulnerabilities
                </div>
                <ul className="space-y-1">
                  {data.weaknesses.map((w, i) => (
                    <li key={i} className="text-[11px] text-amber-200 flex items-start gap-1.5">
                      <AlertCircle className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                      <span>{w}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {data.itemizationAlerts.length > 0 && (
              <div>
                <div className="text-[10px] font-bold uppercase text-gold-400 mb-1.5">
                  Counter-Build & Arcana Alerts
                </div>
                <ul className="space-y-1">
                  {data.itemizationAlerts.map((item, i) => (
                    <li
                      key={i}
                      className="text-[11px] text-slate-300 bg-obsidian-950/80 border border-slate-800 rounded-lg px-2.5 py-1.5"
                    >
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
