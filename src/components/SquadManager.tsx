"use client";

import React, { useRef, useState } from "react";
import {
  Download,
  Plus,
  Trash2,
  Upload,
  Users,
  X,
  Check,
} from "lucide-react";
import { Lane, MasteryLevel, SquadProfile } from "@/lib/types";
import { getHeroById, getHeroesByLane, LANES, LANE_LABELS } from "@/lib/heroData";
import { HeroAvatar, LaneIcon } from "@/components/HeroAvatar";

interface SquadManagerProps {
  profiles: SquadProfile[];
  activeSquadId: string;
  onSelectActiveSquad: (id: string) => void;
  onUpdateProfiles: (next: SquadProfile[]) => void;
}

export function SquadManager({
  profiles,
  activeSquadId,
  onSelectActiveSquad,
  onUpdateProfiles,
}: SquadManagerProps) {
  const [newProfileName, setNewProfileName] = useState("");
  const [addingForLane, setAddingForLane] = useState<Lane | null>(null);
  const [selectedHeroToAdd, setSelectedHeroToAdd] = useState<string>("");
  const [selectedMastery, setSelectedMastery] = useState<MasteryLevel>("main");
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const activeProfile =
    profiles.find((p) => p.id === activeSquadId) ?? profiles[0];

  const notify = (msg: string) => {
    setStatusMessage(msg);
    setTimeout(() => setStatusMessage(null), 2600);
  };

  const handleCreateProfile = () => {
    const trimmed = newProfileName.trim();
    if (!trimmed) return;
    const id = `squad-${Date.now()}`;
    const nextProfile: SquadProfile = {
      id,
      name: trimmed,
      description: "Custom Honor of Kings Global squad hero pool.",
      players: LANES.map((lane) => ({
        id: `${id}-${lane.toLowerCase()}`,
        name: `${lane} Player`,
        lane,
        heroes: [],
      })),
    };
    const next = [...profiles, nextProfile];
    onUpdateProfiles(next);
    onSelectActiveSquad(id);
    setNewProfileName("");
    notify(`Created squad "${trimmed}"`);
  };

  const handleDeleteProfile = (id: string) => {
    if (profiles.length <= 1) return;
    const next = profiles.filter((p) => p.id !== id);
    onUpdateProfiles(next);
    if (activeSquadId === id) {
      onSelectActiveSquad(next[0].id);
    }
    notify("Removed squad profile");
  };

  const handleRenamePlayer = (lane: Lane, name: string) => {
    const next = profiles.map((prof) => {
      if (prof.id !== activeProfile.id) return prof;
      return {
        ...prof,
        players: prof.players.map((pl) =>
          pl.lane === lane ? { ...pl, name } : pl
        ),
      };
    });
    onUpdateProfiles(next);
  };

  const handleAddHeroToLane = (lane: Lane) => {
    if (!selectedHeroToAdd) return;
    const next = profiles.map((prof) => {
      if (prof.id !== activeProfile.id) return prof;
      return {
        ...prof,
        players: prof.players.map((pl) => {
          if (pl.lane !== lane) return pl;
          if (pl.heroes.some((h) => h.heroId === selectedHeroToAdd)) return pl;
          return {
            ...pl,
            heroes: [
              ...pl.heroes,
              { heroId: selectedHeroToAdd, mastery: selectedMastery },
            ],
          };
        }),
      };
    });
    onUpdateProfiles(next);
    setSelectedHeroToAdd("");
    setAddingForLane(null);
  };

  const handleRemoveHero = (lane: Lane, heroId: string) => {
    const next = profiles.map((prof) => {
      if (prof.id !== activeProfile.id) return prof;
      return {
        ...prof,
        players: prof.players.map((pl) =>
          pl.lane === lane
            ? { ...pl, heroes: pl.heroes.filter((h) => h.heroId !== heroId) }
            : pl
        ),
      };
    });
    onUpdateProfiles(next);
  };

  const handleCycleMastery = (lane: Lane, heroId: string) => {
    const order: MasteryLevel[] = ["main", "comfort", "pocket"];
    const next = profiles.map((prof) => {
      if (prof.id !== activeProfile.id) return prof;
      return {
        ...prof,
        players: prof.players.map((pl) => {
          if (pl.lane !== lane) return pl;
          return {
            ...pl,
            heroes: pl.heroes.map((h) => {
              if (h.heroId !== heroId) return h;
              const nextMastery =
                order[(order.indexOf(h.mastery) + 1) % order.length];
              return { ...h, mastery: nextMastery };
            }),
          };
        }),
      };
    });
    onUpdateProfiles(next);
  };

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(profiles, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "hok-draft-coach-squads.json";
    a.click();
    URL.revokeObjectURL(url);
    notify("Exported squad profiles JSON");
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as SquadProfile[];
        if (Array.isArray(parsed) && parsed.length > 0 && parsed[0].players) {
          onUpdateProfiles(parsed);
          onSelectActiveSquad(parsed[0].id);
          notify(`Imported ${parsed.length} squad profile(s)`);
        } else {
          notify("Invalid squad JSON file");
        }
      } catch {
        notify("Could not parse JSON file");
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  const masteryStyle: Record<MasteryLevel, string> = {
    main: "bg-gold-500/20 text-gold-300 border-gold-400/50",
    comfort: "bg-emerald-500/15 text-emerald-300 border-emerald-500/40",
    pocket: "bg-sky-500/15 text-sky-300 border-sky-500/40",
  };

  const laneAccent: Record<Lane, { bar: string; text: string }> = {
    Clash: { bar: "from-orange-500/80 to-amber-400/30", text: "text-orange-300" },
    Jungle: { bar: "from-emerald-500/80 to-teal-400/30", text: "text-emerald-300" },
    Mid: { bar: "from-purple-500/80 to-sky-400/30", text: "text-purple-300" },
    Farm: { bar: "from-gold-400/90 to-amber-500/30", text: "text-gold-300" },
    Roam: { bar: "from-sky-400/85 to-cyan-400/30", text: "text-sky-300" },
  };

  return (
    <div className="space-y-4">
      {/* Top Profile Switcher & Actions */}
      <div className="glass-panel rounded-2xl p-4 gold-border flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-gold-400" />
            <h2 className="text-sm sm:text-base font-extrabold text-white">
              Personal Hero Pool & Squad Profiles
            </h2>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Track your SoloQ or 5-stack hero pools — active squad heroes show a green comfort indicator in the Draft Picker.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-obsidian-900 hover:bg-obsidian-700 border border-slate-700 text-xs font-bold text-slate-200"
          >
            <Download className="w-3.5 h-3.5 text-gold-400" />
            Export JSON
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-obsidian-900 hover:bg-obsidian-700 border border-slate-700 text-xs font-bold text-slate-200"
          >
            <Upload className="w-3.5 h-3.5 text-sky-400" />
            Import JSON
          </button>
          <input
            ref={fileInputRef}
            type="file"
            name="importSquadJson"
            aria-label="Import squad JSON"
            accept="application/json"
            onChange={handleImport}
            className="hidden"
          />
        </div>
      </div>

      {statusMessage && (
        <div className="rounded-xl bg-emerald-500/15 border border-emerald-500/40 px-3 py-2 text-xs font-semibold text-emerald-200 flex items-center gap-2">
          <Check className="w-4 h-4 text-emerald-400" />
          <span>{statusMessage}</span>
        </div>
      )}

      {/* Squad Selector + Create New */}
      <div className="flex flex-col sm:flex-row gap-2 items-stretch sm:items-center justify-between">
        <div className="flex flex-wrap gap-2">
          {profiles.map((prof) => {
            const isActive = prof.id === activeProfile.id;
            return (
              <div
                key={prof.id}
                className={`inline-flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-bold transition-all ${
                  isActive
                    ? "bg-gold-500/20 border-gold-400 text-gold-300"
                    : "bg-obsidian-900 border-slate-700 text-slate-300 hover:border-slate-500"
                }`}
              >
                <button
                  type="button"
                  onClick={() => onSelectActiveSquad(prof.id)}
                >
                  {prof.name}
                </button>
                {profiles.length > 1 && (
                  <button
                    type="button"
                    onClick={() => handleDeleteProfile(prof.id)}
                    title="Delete squad profile"
                    className="text-slate-500 hover:text-red-400"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            );
          })}
        </div>

        <div className="flex items-center gap-1.5">
          <input
            type="text"
            name="newSquadName"
            aria-label="New squad name"
            value={newProfileName}
            onChange={(e) => setNewProfileName(e.target.value)}
            placeholder="New squad name..."
            className="bg-obsidian-950 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-gold-400"
          />
          <button
            type="button"
            onClick={handleCreateProfile}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-gold-500 hover:bg-gold-400 text-obsidian-950 text-xs font-extrabold"
          >
            <Plus className="w-3.5 h-3.5" /> Create
          </button>
        </div>
      </div>

      {/* 5 Lane Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-3">
        {LANES.map((lane) => {
          const player = activeProfile.players.find((p) => p.lane === lane) ?? {
            id: `${activeProfile.id}-${lane}`,
            name: `${lane} Player`,
            lane,
            heroes: [],
          };
          const laneOptions = getHeroesByLane(lane).filter(
            (h) => !player.heroes.some((existing) => existing.heroId === h.id)
          );

          return (
            <div
              key={lane}
              className="glass-panel rounded-2xl overflow-hidden flex flex-col"
            >
              <div
                className={`h-1 w-full bg-gradient-to-r ${laneAccent[lane].bar}`}
              />
              <div className="p-3 flex flex-col gap-2.5 flex-1">
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-800">
                <div
                  className={`flex items-center gap-1.5 text-xs font-extrabold ${laneAccent[lane].text}`}
                >
                  <LaneIcon lane={lane} className="w-4 h-4" />
                  <span>{LANE_LABELS[lane]}</span>
                </div>
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-obsidian-950 text-slate-400 tabular-nums">
                  {player.heroes.length}
                </span>
              </div>

              <input
                type="text"
                name={`playerName-${lane}`}
                value={player.name}
                onChange={(e) => handleRenamePlayer(lane, e.target.value)}
                aria-label={`${lane} player name`}
                className="bg-obsidian-950/90 border border-slate-800 rounded-lg px-2 py-1 text-xs font-bold text-slate-200 focus:outline-none focus:border-gold-400"
              />

              {/* Assigned Hero List */}
              <div className="space-y-1.5 flex-1">
                {player.heroes.map((entry) => {
                  const hero = getHeroById(entry.heroId);
                  if (!hero) return null;
                  return (
                    <div
                      key={hero.id}
                      className="flex items-center justify-between gap-1.5 bg-obsidian-950/80 border border-slate-800/80 rounded-xl px-2 py-1.5"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <HeroAvatar hero={hero} size="xs" />
                        <span className="text-xs font-bold text-slate-100 truncate">
                          {hero.name}
                        </span>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleCycleMastery(lane, hero.id)}
                          title="Click to cycle Main / Comfort / Pocket"
                          className={`px-1.5 py-0.5 rounded text-[9px] font-extrabold uppercase border ${
                            masteryStyle[entry.mastery]
                          }`}
                        >
                          {entry.mastery}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveHero(lane, hero.id)}
                          className="text-slate-500 hover:text-red-400 p-0.5"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  );
                })}
                {player.heroes.length === 0 && (
                  <p className="text-[11px] text-slate-500 py-2 text-center">
                    No heroes added yet.
                  </p>
                )}
              </div>

              {/* Add Hero Form */}
              {addingForLane === lane ? (
                <div className="pt-2 border-t border-slate-800 space-y-1.5">
                  <select
                    name={`addHero-${lane}`}
                    aria-label={`Choose ${lane} hero`}
                    value={selectedHeroToAdd}
                    onChange={(e) => setSelectedHeroToAdd(e.target.value)}
                    className="w-full bg-obsidian-950 border border-slate-700 rounded-lg px-2 py-1.5 text-xs text-white"
                  >
                    <option value="">Choose {lane} hero...</option>
                    {laneOptions.map((h) => (
                      <option key={h.id} value={h.id}>
                        {h.name} ({h.tier})
                      </option>
                    ))}
                  </select>
                  <div className="flex items-center gap-1">
                    <select
                      name={`addMastery-${lane}`}
                      aria-label={`${lane} hero mastery`}
                      value={selectedMastery}
                      onChange={(e) =>
                        setSelectedMastery(e.target.value as MasteryLevel)
                      }
                      className="flex-1 bg-obsidian-950 border border-slate-700 rounded-lg px-2 py-1 text-[11px] text-slate-200"
                    >
                      <option value="main">Main (+9)</option>
                      <option value="comfort">Comfort (+5)</option>
                      <option value="pocket">Pocket (+3)</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => handleAddHeroToLane(lane)}
                      disabled={!selectedHeroToAdd}
                      className="px-2.5 py-1 rounded-lg bg-gold-500 text-obsidian-950 text-[11px] font-extrabold disabled:opacity-40"
                    >
                      Add
                    </button>
                    <button
                      type="button"
                      onClick={() => setAddingForLane(null)}
                      className="p-1 text-slate-400 hover:text-white"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setAddingForLane(lane);
                    setSelectedHeroToAdd("");
                  }}
                  className="w-full py-1.5 rounded-xl bg-obsidian-900 hover:bg-obsidian-700 border border-dashed border-slate-700 text-[11px] font-bold text-slate-300 flex items-center justify-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5 text-gold-400" />
                  Add Hero
                </button>
              )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
