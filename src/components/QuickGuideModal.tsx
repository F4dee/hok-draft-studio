"use client";

import React from "react";
import {
  BarChart3,
  BookOpen,
  HelpCircle,
  Lock,
  Map as MapIcon,
  Save,
  Swords,
  Users,
  Wand2,
  X,
} from "lucide-react";

interface QuickGuideModalProps {
  open: boolean;
  onClose: () => void;
  onRunDemoFill: () => void;
}

export function QuickGuideModal({
  open,
  onClose,
  onRunDemoFill,
}: QuickGuideModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[88vh] flex flex-col glass-panel rounded-2xl border border-gold-500/40 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-4 py-3.5 border-b border-slate-800 flex items-center justify-between gap-2 bg-obsidian-950/85">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-gold-500/15 border border-gold-400/40 flex items-center justify-center shrink-0">
              <HelpCircle className="w-4 h-4 text-gold-300" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-extrabold text-white">
                How to Use HoK Draft Studio
              </h2>
              <p className="text-[11px] text-slate-400">
                Quick guide for players, teams &amp; coaches · Honor of Kings Global
              </p>
            </div>
          </div>

          <button
            type="button"
            aria-label="Close guide"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-obsidian-900 hover:bg-obsidian-700 border border-slate-700 text-slate-300 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Guide Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {/* Quick Start Tip Banner */}
          <div className="p-3 rounded-xl bg-gradient-to-r from-gold-500/15 via-amber-500/10 to-obsidian-900 border border-gold-400/40 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div>
              <div className="text-xs font-extrabold text-gold-300 flex items-center gap-1.5">
                <Wand2 className="w-3.5 h-3.5" />
                Just testing the app? Skip clicking one by one!
              </div>
              <p className="text-[11px] text-slate-300 mt-0.5">
                Use <strong>Auto Fill</strong> to populate a realistic 5v5 Global draft in 1 click so you can test Comp &amp; Matchups, Map Coach, and PNG Export right away.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                onRunDemoFill();
                onClose();
              }}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-gold-500 hover:bg-gold-400 text-obsidian-950 text-xs font-extrabold shrink-0 shadow-gold-glow"
            >
              <Wand2 className="w-3.5 h-3.5" />
              <span>Try Auto Fill</span>
            </button>
          </div>

          {/* Feature Steps */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div className="p-3 rounded-xl bg-obsidian-900/80 border border-slate-800 space-y-1.5">
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-white">
                <Swords className="w-3.5 h-3.5 text-gold-400" />
                <span>1. Live Draft Studio</span>
              </div>
              <ul className="text-[11px] text-slate-300 space-y-1 list-disc list-inside leading-relaxed">
                <li>
                  Pick a mode at top-right: <strong>Ranked (6 Bans)</strong>,{" "}
                  <strong>Custom/Tourney (8 Bans)</strong>, or{" "}
                  <strong>Peak (10 Bans)</strong>.
                </li>
                <li>
                  Tap a hero → tap <strong>Ban / Lock</strong> (or double-click on PC). Click any locked hero&apos;s lane badge to flex lanes.
                </li>
                <li>
                  Click either team name on the Blue/Red header to rename teams inline.
                </li>
              </ul>
            </div>

            <div className="p-3 rounded-xl bg-obsidian-900/80 border border-slate-800 space-y-1.5">
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-white">
                <Lock className="w-3.5 h-3.5 text-amber-400" />
                <span>2. Global BP (Fearless Series)</span>
              </div>
              <ul className="text-[11px] text-slate-300 space-y-1 list-disc list-inside leading-relaxed">
                <li>
                  Toggle <strong>Global BP</strong> in the top bar for multi-game scrims (<strong>BO2–BO7</strong> or up to 9 games).
                </li>
                <li>
                  Choose <strong>Per-Team Lock</strong> (official pro rule) or{" "}
                  <strong>Both-Teams Lock</strong>. Game 7 of BO7 unlocks all heroes (Ultimate Battle).
                </li>
                <li>
                  Use <strong>Swap Sides</strong> between games—locked heroes follow each team automatically.
                </li>
              </ul>
            </div>

            <div className="p-3 rounded-xl bg-obsidian-900/80 border border-slate-800 space-y-1.5">
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-white">
                <BarChart3 className="w-3.5 h-3.5 text-sky-400" />
                <span>3. Comp &amp; Matchups</span>
              </div>
              <ul className="text-[11px] text-slate-300 space-y-1 list-disc list-inside leading-relaxed">
                <li>
                  View the 5v5 Face-Off, lane-by-lane advantage gauges, and{" "}
                  <strong>Cross-Lane Counter Matrix</strong>.
                </li>
                <li>
                  Check <strong>Active Team Synergies</strong>, Early/Mid/Late{" "}
                  <strong>Power Spike Curve</strong>, and visual{" "}
                  <strong>Counter-Item</strong> recommendations.
                </li>
              </ul>
            </div>

            <div className="p-3 rounded-xl bg-obsidian-900/80 border border-slate-800 space-y-1.5">
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-white">
                <MapIcon className="w-3.5 h-3.5 text-emerald-400" />
                <span>4. Hero&apos;s Gorge Map Coach</span>
              </div>
              <ul className="text-[11px] text-slate-300 space-y-1 list-disc list-inside leading-relaxed">
                <li>
                  Your drafted 5v5 heroes appear on Hero&apos;s Gorge—drag them anywhere and draw arrows, zones, or pings.
                </li>
                <li>
                  Use <strong>+ Add Checkpoint</strong> with match times (<code>0:30</code>, <code>4:00</code>) and{" "}
                  <strong>Next Move</strong> notes, then hit <strong>Play Moves</strong> to animate rotations!
                </li>
              </ul>
            </div>

            <div className="p-3 rounded-xl bg-obsidian-900/80 border border-slate-800 space-y-1.5">
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-white">
                <Save className="w-3.5 h-3.5 text-gold-400" />
                <span>5. Save, Load &amp; Export</span>
              </div>
              <ul className="text-[11px] text-slate-300 space-y-1 list-disc list-inside leading-relaxed">
                <li>
                  Your active draft and map <strong>auto-save</strong> on this device even if you refresh.
                </li>
                <li>
                  Click <strong>Save</strong> to store named drafts + map playbooks, export/import <code>.json</code> files for Discord, or download broadcast <strong>PNG</strong> images.
                </li>
              </ul>
            </div>

            <div className="p-3 rounded-xl bg-obsidian-900/80 border border-slate-800 space-y-1.5">
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-white">
                <BookOpen className="w-3.5 h-3.5 text-purple-400" />
                <span>6. Squad Pool &amp; Meta Guide</span>
              </div>
              <ul className="text-[11px] text-slate-300 space-y-1 list-disc list-inside leading-relaxed">
                <li>
                  In <strong>Squad &amp; Hero Pool</strong>, add your team&apos;s comfort heroes—they get a green dot during drafting.
                </li>
                <li>
                  In <strong>Global Meta Guide</strong>, browse all 118 heroes, 776 counter matchups, and all 73 official items (Season 17 &ldquo;Unbound&rdquo;).
                </li>
              </ul>
            </div>
          </div>

          {/* Color & Icon Legend */}
          <div className="p-3 rounded-xl bg-obsidian-950/90 border border-slate-800 space-y-1.5">
            <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-gold-400" />
              Hero Card Color Dots
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-slate-300">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#f97316]" />
                <strong>Orange:</strong> Physical (AD)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#38bdf8]" />
                <strong>Blue:</strong> Magical (AP)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#facc15]" />
                <strong>Yellow:</strong> True Damage
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#c084fc]" />
                <strong>Purple:</strong> Mixed Damage
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                <strong>Green (Top-Left):</strong> In Your Squad Pool
              </span>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-4 py-3 border-t border-slate-800 bg-obsidian-950/90 flex items-center justify-between gap-2">
          <span className="text-[11px] text-slate-400">
            Tip: Meta tiers, items &amp; custom map rotations are flexible—treat counters as guides and adapt to each patch.
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 rounded-xl bg-obsidian-800 hover:bg-obsidian-700 border border-slate-700 text-xs font-bold text-white shrink-0"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
}
