"use client";

import React, { useRef, useState } from "react";
import {
  BarChart3,
  Check,
  Clock,
  Download,
  FolderOpen,
  Map as MapIcon,
  Pencil,
  Save,
  Swords,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import {
  DraftComparison,
  DraftMode,
  DraftState,
  SavedAnalysisRecord,
  SavedDraftRecord,
  SavedMapRecord,
  TacticalMapState,
} from "@/lib/types";
import { getHeroById } from "@/lib/heroData";
import { getSideTeamName } from "@/lib/draftEngine";
import {
  downloadSaveLibraryJson,
  parseSaveLibraryJson,
} from "@/lib/saveStore";
import { HeroAvatar } from "@/components/HeroAvatar";

interface SavedLibraryModalProps {
  open: boolean;
  initialTab: "drafts" | "maps" | "analyses";
  onClose: () => void;
  draftState: DraftState;
  mapState: TacticalMapState;
  comparison: DraftComparison;
  blueTeamName: string;
  redTeamName: string;
  savedDrafts: SavedDraftRecord[];
  savedMaps: SavedMapRecord[];
  savedAnalyses: SavedAnalysisRecord[];
  onSaveDraft: (name: string, includeMap: boolean) => void;
  onLoadDraft: (record: SavedDraftRecord) => void;
  onDeleteDraft: (id: string) => void;
  onSaveMap: (name: string) => void;
  onLoadMap: (record: SavedMapRecord) => void;
  onDeleteMap: (id: string) => void;
  onSaveAnalysis: (name: string) => void;
  onLoadAnalysis: (record: SavedAnalysisRecord) => void;
  onDeleteAnalysis: (id: string) => void;
  onImportLibrary: (
    drafts: SavedDraftRecord[],
    maps: SavedMapRecord[],
    analyses: SavedAnalysisRecord[]
  ) => void;
}

const MODE_LABELS: Record<DraftMode, string> = {
  "ranked-6ban": "6 Bans",
  "tournament-bp": "8 Bans",
  "peak-10ban": "10 Bans",
};

const PRESET_LABELS: Record<string, string> = {
  "level-1": "Lvl 1 Start",
  "gank-2m": "2:00 River Gank",
  "tyrant-4m": "4:00 Tyrant",
  "overlord-10m": "10:00 Overlord",
  "split-131": "1-3-1 Split",
  highground: "High-Ground Siege",
};

function formatTimeAgo(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleString(undefined, {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

export function SavedLibraryModal({
  open,
  initialTab,
  onClose,
  draftState,
  mapState,
  comparison,
  blueTeamName,
  redTeamName,
  savedDrafts,
  savedMaps,
  savedAnalyses,
  onSaveDraft,
  onLoadDraft,
  onDeleteDraft,
  onSaveMap,
  onLoadMap,
  onDeleteMap,
  onSaveAnalysis,
  onLoadAnalysis,
  onDeleteAnalysis,
  onImportLibrary,
}: SavedLibraryModalProps) {
  const [tab, setTab] = useState<"drafts" | "maps" | "analyses">(initialTab);
  const [draftName, setDraftName] = useState("");
  const [mapName, setMapName] = useState("");
  const [analysisName, setAnalysisName] = useState("");
  const [includeMapInDraft, setIncludeMapInDraft] = useState(true);
  const [flashMessage, setFlashMessage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  React.useEffect(() => {
    if (open) {
      setTab(initialTab);
      setFlashMessage(null);
    }
  }, [open, initialTab]);

  if (!open) return null;

  const defaultDraftTitle = `${blueTeamName} vs ${redTeamName}${
    draftState.globalBpEnabled ? ` (G${draftState.gameNumber})` : ""
  }`;
  const defaultMapTitle = `${
    PRESET_LABELS[mapState.preset] ?? "Map Playbook"
  } · ${blueTeamName} vs ${redTeamName}`;
  const defaultAnalysisTitle = `${blueTeamName} (${comparison.blueWinProb}%) vs ${redTeamName} (${
    100 - comparison.blueWinProb
  }%)`;

  const showToast = (msg: string) => {
    setFlashMessage(msg);
    setTimeout(() => setFlashMessage(null), 2400);
  };

  const handleSaveDraftSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const finalName = draftName.trim() || defaultDraftTitle;
    onSaveDraft(finalName, includeMapInDraft);
    setDraftName("");
    showToast(`Saved draft "${finalName}"`);
  };

  const handleSaveMapSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const finalName = mapName.trim() || defaultMapTitle;
    onSaveMap(finalName);
    setMapName("");
    showToast(`Saved map playbook "${finalName}"`);
  };

  const handleSaveAnalysisSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const finalName = analysisName.trim() || defaultAnalysisTitle;
    onSaveAnalysis(finalName);
    setAnalysisName("");
    showToast(`Saved comp report "${finalName}"`);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = parseSaveLibraryJson(text);
      if (!parsed) {
        showToast("Invalid backup file. Please select a valid HoK Studio JSON.");
      } else {
        onImportLibrary(parsed.drafts, parsed.maps, parsed.analyses);
        showToast(
          `Imported ${parsed.drafts.length} draft(s), ${parsed.analyses.length} report(s) & ${parsed.maps.length} map(s)`
        );
      }
    } catch {
      showToast("Failed to read backup file.");
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[88vh] flex flex-col glass-panel rounded-2xl border border-gold-500/40 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="px-4 py-3.5 border-b border-slate-800 flex items-center justify-between gap-2 bg-obsidian-950/80">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-gold-500/15 border border-gold-400/40 flex items-center justify-center">
              <FolderOpen className="w-4 h-4 text-gold-300" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-extrabold text-white">
                Saved Drafts, Reports &amp; Map Playbooks
              </h2>
              <p className="text-[11px] text-slate-400">
                Stored offline on this device · Auto-save is always active
              </p>
            </div>
          </div>

          <button
            type="button"
            aria-label="Close saved library"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-obsidian-900 hover:bg-obsidian-700 border border-slate-700 text-slate-300 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Sub-Tabs */}
        <div className="px-4 pt-3 pb-2 flex items-center justify-between gap-2 flex-wrap border-b border-slate-800/70">
          <div className="inline-flex flex-wrap bg-obsidian-950 p-1 rounded-xl border border-slate-800 gap-0.5">
            <button
              type="button"
              onClick={() => setTab("drafts")}
              className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                tab === "drafts"
                  ? "bg-gold-500 text-obsidian-950 shadow-gold-glow"
                  : "text-slate-300 hover:text-white"
              }`}
            >
              <Swords className="w-3.5 h-3.5" />
              <span>Drafts ({savedDrafts.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setTab("analyses")}
              className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                tab === "analyses"
                  ? "bg-gold-500 text-obsidian-950 shadow-gold-glow"
                  : "text-slate-300 hover:text-white"
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5" />
              <span>Comp Reports ({savedAnalyses.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setTab("maps")}
              className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                tab === "maps"
                  ? "bg-gold-500 text-obsidian-950 shadow-gold-glow"
                  : "text-slate-300 hover:text-white"
              }`}
            >
              <MapIcon className="w-3.5 h-3.5" />
              <span>Maps ({savedMaps.length})</span>
            </button>
          </div>

          {flashMessage && (
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-300 bg-emerald-500/15 border border-emerald-400/40 px-2.5 py-1 rounded-lg">
              <Check className="w-3 h-3" />
              {flashMessage}
            </span>
          )}
        </div>

        {/* Save Form + Saved List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {tab === "drafts" && (
            <>
              {/* Save Current Draft Box */}
              <form
                onSubmit={handleSaveDraftSubmit}
                className="p-3 rounded-xl bg-obsidian-950/90 border border-gold-500/30 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-xs font-extrabold text-gold-300 flex items-center gap-1.5">
                    <Save className="w-3.5 h-3.5" />
                    Save Current Draft
                  </span>
                  <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      name="includeMapInDraft"
                      checked={includeMapInDraft}
                      onChange={(e) => setIncludeMapInDraft(e.target.checked)}
                      className="accent-amber-500"
                    />
                    <span>Bundle current Tactical Map</span>
                  </label>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    name="saveDraftName"
                    aria-label="Draft save name"
                    value={draftName}
                    onChange={(e) => setDraftName(e.target.value)}
                    placeholder={defaultDraftTitle}
                    className="flex-1 min-w-0 bg-obsidian-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-gold-400"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gold-500 hover:bg-gold-400 text-obsidian-950 text-xs font-extrabold shrink-0 shadow-gold-glow"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>Save Draft</span>
                  </button>
                </div>
              </form>

              {savedDrafts.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-400 border border-dashed border-slate-800 rounded-xl">
                  No saved drafts yet. Name and save your current ban/pick above
                  to revisit it anytime.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {savedDrafts.map((rec) => {
                    const bName = getSideTeamName(rec.draftState, "blue");
                    const rName = getSideTeamName(rec.draftState, "red");
                    const hasMap = Boolean(rec.mapState);
                    return (
                      <div
                        key={rec.id}
                        className="p-3 rounded-xl bg-obsidian-900/80 border border-slate-800 hover:border-slate-700 transition-colors space-y-2.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <h3 className="text-xs sm:text-sm font-extrabold text-white truncate">
                                {rec.name}
                              </h3>
                              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-800 text-slate-300">
                                {MODE_LABELS[rec.draftState.mode]}
                              </span>
                              {rec.draftState.globalBpEnabled && (
                                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-400/30">
                                  Global BP G{rec.draftState.gameNumber}/
                                  {rec.draftState.maxGames}
                                </span>
                              )}
                              {hasMap && (
                                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-400/30 inline-flex items-center gap-0.5">
                                  <MapIcon className="w-2.5 h-2.5" />+ Map
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-2 text-[10px] text-slate-400 mt-0.5">
                              <span className="inline-flex items-center gap-1">
                                <Clock className="w-3 h-3" />
                                {formatTimeAgo(rec.savedAt)}
                              </span>
                              <span>·</span>
                              <span>
                                {rec.draftState.blueBans.length +
                                  rec.draftState.redBans.length}{" "}
                                bans ·{" "}
                                {rec.draftState.bluePicks.length +
                                  rec.draftState.redPicks.length}
                                /10 picks
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                onLoadDraft(rec);
                                onClose();
                              }}
                              className="px-3 py-1.5 rounded-lg bg-gold-500 hover:bg-gold-400 text-obsidian-950 text-[11px] font-extrabold"
                            >
                              Load
                            </button>
                            <button
                              type="button"
                              aria-label={`Delete ${rec.name}`}
                              onClick={() => onDeleteDraft(rec.id)}
                              className="p-1.5 rounded-lg bg-obsidian-950 hover:bg-red-950/60 border border-slate-800 hover:border-red-500/40 text-slate-400 hover:text-red-300"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1.5 border-t border-slate-800/70">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className="text-[10px] font-bold text-blueTeam-400 shrink-0 max-w-[76px] truncate">
                              {bName}
                            </span>
                            <div className="flex items-center gap-1">
                              {rec.draftState.bluePicks.length > 0 ? (
                                rec.draftState.bluePicks.map((p) => {
                                  const h = getHeroById(p.heroId);
                                  return h ? (
                                    <HeroAvatar
                                      key={p.heroId}
                                      hero={h}
                                      size="sm"
                                    />
                                  ) : null;
                                })
                              ) : (
                                <span className="text-[10px] text-slate-500 italic">
                                  No picks
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className="text-[10px] font-bold text-redTeam-400 shrink-0 max-w-[76px] truncate">
                              {rName}
                            </span>
                            <div className="flex items-center gap-1">
                              {rec.draftState.redPicks.length > 0 ? (
                                rec.draftState.redPicks.map((p) => {
                                  const h = getHeroById(p.heroId);
                                  return h ? (
                                    <HeroAvatar
                                      key={p.heroId}
                                      hero={h}
                                      size="sm"
                                    />
                                  ) : null;
                                })
                              ) : (
                                <span className="text-[10px] text-slate-500 italic">
                                  No picks
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {tab === "analyses" && (
            <>
              {/* Save Current Comp & Matchups Report Box */}
              <form
                onSubmit={handleSaveAnalysisSubmit}
                className="p-3 rounded-xl bg-obsidian-950/90 border border-gold-500/30 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-xs font-extrabold text-gold-300 flex items-center gap-1.5">
                    <BarChart3 className="w-3.5 h-3.5" />
                    Save Current Comp &amp; Matchups Result
                  </span>
                  <span className="text-[10px] text-slate-400">
                    {blueTeamName} {comparison.blueWinProb}% vs{" "}
                    {100 - comparison.blueWinProb}% {redTeamName}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    name="saveAnalysisName"
                    aria-label="Comp report save name"
                    value={analysisName}
                    onChange={(e) => setAnalysisName(e.target.value)}
                    placeholder={defaultAnalysisTitle}
                    className="flex-1 min-w-0 bg-obsidian-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-gold-400"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gold-500 hover:bg-gold-400 text-obsidian-950 text-xs font-extrabold shrink-0 shadow-gold-glow"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>Save Result</span>
                  </button>
                </div>
              </form>

              {savedAnalyses.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-400 border border-dashed border-slate-800 rounded-xl">
                  No saved Comp &amp; Matchup results yet. Save your current
                  matchup report above to review scrim results anytime.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {savedAnalyses.map((rec) => {
                    const rProb = 100 - rec.blueWinProb;
                    return (
                      <div
                        key={rec.id}
                        className="p-3 rounded-xl bg-obsidian-900/80 border border-slate-800 hover:border-slate-700 transition-colors space-y-2.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <h3 className="text-xs sm:text-sm font-extrabold text-white truncate">
                                {rec.name}
                              </h3>
                              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-blue-500/15 text-blueTeam-400 border border-blueTeam-500/30 tabular-nums">
                                {rec.blueScore} ({rec.blueWinProb}%)
                              </span>
                              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-rose-500/15 text-redTeam-400 border border-redTeam-500/30 tabular-nums">
                                {rec.redScore} ({rProb}%)
                              </span>
                            </div>
                            <div className="flex items-center gap-2 text-[10px] text-slate-400 mt-0.5 flex-wrap">
                              <span className="inline-flex items-center gap-1">
                                <Clock className="w-3 h-3" />
                                {formatTimeAgo(rec.savedAt)}
                              </span>
                              <span>·</span>
                              <span className="text-slate-300">
                                {rec.headline}
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                onLoadAnalysis(rec);
                                onClose();
                              }}
                              className="px-3 py-1.5 rounded-lg bg-gold-500 hover:bg-gold-400 text-obsidian-950 text-[11px] font-extrabold"
                            >
                              Open
                            </button>
                            <button
                              type="button"
                              aria-label={`Delete ${rec.name}`}
                              onClick={() => onDeleteAnalysis(rec.id)}
                              className="p-1.5 rounded-lg bg-obsidian-950 hover:bg-red-950/60 border border-slate-800 hover:border-red-500/40 text-slate-400 hover:text-red-300"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1.5 border-t border-slate-800/70">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className="text-[10px] font-bold text-blueTeam-400 shrink-0 max-w-[76px] truncate">
                              {rec.blueTeamName}
                            </span>
                            <div className="flex items-center gap-1">
                              {rec.draftState.bluePicks.map((p) => {
                                const h = getHeroById(p.heroId);
                                return h ? (
                                  <HeroAvatar
                                    key={p.heroId}
                                    hero={h}
                                    size="sm"
                                  />
                                ) : null;
                              })}
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className="text-[10px] font-bold text-redTeam-400 shrink-0 max-w-[76px] truncate">
                              {rec.redTeamName}
                            </span>
                            <div className="flex items-center gap-1">
                              {rec.draftState.redPicks.map((p) => {
                                const h = getHeroById(p.heroId);
                                return h ? (
                                  <HeroAvatar
                                    key={p.heroId}
                                    hero={h}
                                    size="sm"
                                  />
                                ) : null;
                              })}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {tab === "maps" && (
            <>
              {/* Save Current Map Playbook Box */}
              <form
                onSubmit={handleSaveMapSubmit}
                className="p-3 rounded-xl bg-obsidian-950/90 border border-gold-500/30 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-gold-300 flex items-center gap-1.5">
                    <Save className="w-3.5 h-3.5" />
                    Save Current Hero&apos;s Gorge Map Playbook
                  </span>
                  <span className="text-[10px] text-slate-400">
                    {PRESET_LABELS[mapState.preset] ?? mapState.preset} ·{" "}
                    {mapState.checkpoints?.length ?? 1} checkpoint(s)
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    name="saveMapName"
                    aria-label="Map playbook save name"
                    value={mapName}
                    onChange={(e) => setMapName(e.target.value)}
                    placeholder={defaultMapTitle}
                    className="flex-1 min-w-0 bg-obsidian-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-gold-400"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gold-500 hover:bg-gold-400 text-obsidian-950 text-xs font-extrabold shrink-0 shadow-gold-glow"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>Save Map</span>
                  </button>
                </div>
              </form>

              {savedMaps.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-400 border border-dashed border-slate-800 rounded-xl">
                  No saved tactical map playbooks yet. Drag hero positions, draw
                  rotations on Hero&apos;s Gorge, and save them above.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {savedMaps.map((rec) => {
                    const draftedTokens = rec.mapState.tokens.filter(
                      (t) => t.heroId
                    );
                    const cpList = rec.mapState.checkpoints;
                    const cpCount = cpList?.length ?? 1;
                    const totalMarks = cpList
                      ? cpList.reduce((acc, c) => acc + c.strokes.length, 0)
                      : rec.mapState.strokes.length;
                    const timeRange =
                      cpList && cpList.length > 1
                        ? `${cpList[0].time} → ${cpList[cpList.length - 1].time}`
                        : cpList?.[0]?.time;
                    return (
                      <div
                        key={rec.id}
                        className="p-3 rounded-xl bg-obsidian-900/80 border border-slate-800 hover:border-slate-700 transition-colors space-y-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <h3 className="text-xs sm:text-sm font-extrabold text-white truncate">
                                {rec.name}
                              </h3>
                              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-gold-500/15 text-gold-300 border border-gold-400/30">
                                {PRESET_LABELS[rec.mapState.preset] ??
                                  rec.mapState.preset}
                              </span>
                              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-400/30">
                                {cpCount} step{cpCount > 1 ? "s" : ""}
                                {timeRange ? ` (${timeRange})` : ""}
                              </span>
                              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 inline-flex items-center gap-0.5">
                                <Pencil className="w-2.5 h-2.5" />
                                {totalMarks} marks
                              </span>
                            </div>
                            <div className="flex items-center gap-2 text-[10px] text-slate-400 mt-0.5">
                              <span className="inline-flex items-center gap-1">
                                <Clock className="w-3 h-3" />
                                {formatTimeAgo(rec.savedAt)}
                              </span>
                              <span>·</span>
                              <span>
                                {rec.blueTeamName} vs {rec.redTeamName}
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                onLoadMap(rec);
                                onClose();
                              }}
                              className="px-3 py-1.5 rounded-lg bg-gold-500 hover:bg-gold-400 text-obsidian-950 text-[11px] font-extrabold"
                            >
                              Load Map
                            </button>
                            <button
                              type="button"
                              aria-label={`Delete ${rec.name}`}
                              onClick={() => onDeleteMap(rec.id)}
                              className="p-1.5 rounded-lg bg-obsidian-950 hover:bg-red-950/60 border border-slate-800 hover:border-red-500/40 text-slate-400 hover:text-red-300"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {rec.mapState.coachNote.trim() && (
                          <p className="text-[11px] text-slate-300 bg-obsidian-950/80 border border-slate-800/80 rounded-lg px-2.5 py-1.5 line-clamp-2">
                            {rec.mapState.coachNote}
                          </p>
                        )}

                        {draftedTokens.length > 0 && (
                          <div className="flex items-center gap-1 flex-wrap pt-1">
                            {draftedTokens.slice(0, 10).map((t) => {
                              const h = getHeroById(t.heroId);
                              return h ? (
                                <HeroAvatar key={t.id} hero={h} size="sm" />
                              ) : null;
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer: Export / Import JSON Backup */}
        <div className="px-4 py-3 border-t border-slate-800 bg-obsidian-950/90 flex items-center justify-between gap-2 flex-wrap">
          <span className="text-[11px] text-slate-400">
            Share or back up all saved drafts, comp reports &amp; playbooks
          </span>
          <div className="flex items-center gap-1.5">
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleImportFile}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-obsidian-900 hover:bg-obsidian-700 border border-slate-700 text-[11px] font-bold text-slate-200"
            >
              <Upload className="w-3.5 h-3.5 text-gold-400" />
              <span>Import JSON</span>
            </button>
            <button
              type="button"
              disabled={
                savedDrafts.length === 0 &&
                savedMaps.length === 0 &&
                savedAnalyses.length === 0
              }
              onClick={() =>
                downloadSaveLibraryJson(savedDrafts, savedMaps, savedAnalyses)
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-obsidian-900 hover:bg-obsidian-700 border border-slate-700 text-[11px] font-bold text-gold-300 disabled:opacity-40"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export JSON</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
