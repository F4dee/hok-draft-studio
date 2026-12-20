"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowUpRight,
  Circle,
  Clock,
  Compass,
  Eraser,
  Eye,
  Flag,
  FolderOpen,
  ImageDown,
  MapPin,
  Move,
  Pause,
  Pencil,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  SkipBack,
  SkipForward,
  Swords,
  Trash2,
  Undo2,
} from "lucide-react";
import {
  Lane,
  MapCheckpoint,
  MapDrawColor,
  MapDrawStroke,
  MapPingType,
  MapPresetId,
  MapToken,
  PickSlot,
  SavedMapRecord,
  TacticalMapState,
} from "@/lib/types";
import { getHeroById, LANES, LANE_SHORT } from "@/lib/heroData";

interface TacticalMapBoardProps {
  bluePicks: PickSlot[];
  redPicks: PickSlot[];
  blueTeamName: string;
  redTeamName: string;
  mapState: TacticalMapState;
  onChangeMapState: React.Dispatch<React.SetStateAction<TacticalMapState>>;
  savedMaps: SavedMapRecord[];
  onOpenSaveModal: () => void;
  onLoadSavedMap: (record: SavedMapRecord) => void;
}

type ToolMode = "move" | "arrow" | "pen" | "zone" | "ping";

const COLORS: { hex: MapDrawColor; label: string }[] = [
  { hex: "#facc15", label: "Gold" },
  { hex: "#60a5fa", label: "Blue" },
  { hex: "#fb7185", label: "Red" },
  { hex: "#34d399", label: "Green" },
  { hex: "#ffffff", label: "White" },
];

interface PresetCheckpointBlueprint {
  time: string;
  title: string;
  nextMove: string;
  blue: Record<Lane, { x: number; y: number }>;
  red: Record<Lane, { x: number; y: number }>;
}

// Coordinates calibrated to real 1000x1000 Hero's Gorge map (/maps/heros-gorge.jpg)
// Blue Crystal = (100, 895), Red Crystal = (885, 120)
// Clash Lane meet = (125, 130), Mid Lane center = (500, 500), Farm Lane meet = (905, 860)
// Overlord Pit = (345, 305), Tyrant Pit = (675, 705)
// Blue Side: Azure Buff = (290, 460), Crimson Buff = (550, 760)
// Red Side:  Azure Buff = (730, 515), Crimson Buff = (465, 225)
const PRESET_SEQUENCES: Record<
  MapPresetId,
  {
    label: string;
    subtitle: string;
    steps: PresetCheckpointBlueprint[];
  }
> = {
  "level-1": {
    label: "Lvl 1 Start",
    subtitle: "0:30 Buff open → 1:05 Mid prio → 1:40 First gank",
    steps: [
      {
        time: "0:30",
        title: "Buff & Mid Open",
        nextMove:
          "Roam helps Mid fast-clear wave 1, Jungler clears Azure Buff toward Crimson side.",
        blue: {
          Clash: { x: 85, y: 205 },
          Jungle: { x: 290, y: 465 },
          Mid: { x: 445, y: 545 },
          Farm: { x: 830, y: 905 },
          Roam: { x: 495, y: 580 },
        },
        red: {
          Clash: { x: 215, y: 80 },
          Jungle: { x: 730, y: 515 },
          Mid: { x: 565, y: 450 },
          Farm: { x: 945, y: 785 },
          Roam: { x: 515, y: 410 },
        },
      },
      {
        time: "1:05",
        title: "River Sprite & Red Clear",
        nextMove:
          "Mid + Roam check bottom river vision while Jungler finishes Crimson Buff for Level 4.",
        blue: {
          Clash: { x: 115, y: 145 },
          Jungle: { x: 550, y: 755 },
          Mid: { x: 545, y: 580 },
          Farm: { x: 875, y: 885 },
          Roam: { x: 630, y: 695 },
        },
        red: {
          Clash: { x: 175, y: 95 },
          Jungle: { x: 470, y: 230 },
          Mid: { x: 590, y: 495 },
          Farm: { x: 935, y: 825 },
          Roam: { x: 675, y: 630 },
        },
      },
      {
        time: "1:40",
        title: "Lvl 4 Farm Gank",
        nextMove:
          "4-man collapse on enemy Farm Lane; force Flash or dive under outer turret.",
        blue: {
          Clash: { x: 135, y: 125 },
          Jungle: { x: 760, y: 815 },
          Mid: { x: 705, y: 755 },
          Farm: { x: 895, y: 865 },
          Roam: { x: 815, y: 845 },
        },
        red: {
          Clash: { x: 195, y: 90 },
          Jungle: { x: 685, y: 550 },
          Mid: { x: 655, y: 560 },
          Farm: { x: 950, y: 745 },
          Roam: { x: 870, y: 725 },
        },
      },
    ],
  },
  "gank-2m": {
    label: "2:00 River Gank",
    subtitle: "1:45 Setup → 2:00 River Collapse → 2:20 Tower Push",
    steps: [
      {
        time: "1:45",
        title: "Mid Push & River Entry",
        nextMove:
          "Mid shoves wave first to hide rotation; Jungler & Roam stage in lower river bush.",
        blue: {
          Clash: { x: 120, y: 155 },
          Jungle: { x: 580, y: 720 },
          Mid: { x: 515, y: 525 },
          Farm: { x: 845, y: 900 },
          Roam: { x: 645, y: 755 },
        },
        red: {
          Clash: { x: 185, y: 95 },
          Jungle: { x: 710, y: 560 },
          Mid: { x: 585, y: 465 },
          Farm: { x: 925, y: 825 },
          Roam: { x: 790, y: 745 },
        },
      },
      {
        time: "2:00",
        title: "River Collapse",
        nextMove:
          "Roam engages through river brush; Jungler cuts off Red Farm escape path.",
        blue: {
          Clash: { x: 130, y: 140 },
          Jungle: { x: 745, y: 785 },
          Mid: { x: 675, y: 695 },
          Farm: { x: 885, y: 875 },
          Roam: { x: 795, y: 815 },
        },
        red: {
          Clash: { x: 195, y: 90 },
          Jungle: { x: 745, y: 645 },
          Mid: { x: 655, y: 565 },
          Farm: { x: 940, y: 770 },
          Roam: { x: 845, y: 735 },
        },
      },
      {
        time: "2:20",
        title: "Convert Turret Chip",
        nextMove:
          "Crash cannon wave into Red Farm outer tower, steal enemy jungle camp, then reset.",
        blue: {
          Clash: { x: 145, y: 120 },
          Jungle: { x: 865, y: 655 },
          Mid: { x: 885, y: 760 },
          Farm: { x: 940, y: 775 },
          Roam: { x: 915, y: 720 },
        },
        red: {
          Clash: { x: 225, y: 85 },
          Jungle: { x: 795, y: 535 },
          Mid: { x: 765, y: 565 },
          Farm: { x: 955, y: 660 },
          Roam: { x: 895, y: 635 },
        },
      },
    ],
  },
  "tyrant-4m": {
    label: "4:00 Tyrant",
    subtitle: "3:35 Vision → 4:00 Pit Control → 4:25 Secure & Push",
    steps: [
      {
        time: "3:35",
        title: "Wave Prep & Bush Control",
        nextMove:
          "Shove Mid & Farm waves 25s early; Roam clears river bush before Tyrant spawns.",
        blue: {
          Clash: { x: 145, y: 135 },
          Jungle: { x: 565, y: 735 },
          Mid: { x: 525, y: 550 },
          Farm: { x: 825, y: 875 },
          Roam: { x: 650, y: 645 },
        },
        red: {
          Clash: { x: 225, y: 85 },
          Jungle: { x: 735, y: 545 },
          Mid: { x: 615, y: 475 },
          Farm: { x: 910, y: 775 },
          Roam: { x: 715, y: 595 },
        },
      },
      {
        time: "4:00",
        title: "Tyrant Pit Zone & Flank",
        nextMove:
          "Clash rotates from Mid/Portal to flank; Jungler pulls Tyrant toward Blue river side.",
        blue: {
          Clash: { x: 525, y: 525 },
          Jungle: { x: 655, y: 725 },
          Mid: { x: 570, y: 665 },
          Farm: { x: 745, y: 805 },
          Roam: { x: 675, y: 610 },
        },
        red: {
          Clash: { x: 610, y: 485 },
          Jungle: { x: 745, y: 650 },
          Mid: { x: 730, y: 565 },
          Farm: { x: 830, y: 715 },
          Roam: { x: 710, y: 590 },
        },
      },
      {
        time: "4:25",
        title: "Secure Buff & Take Mid/Farm",
        nextMove:
          "Lock Smite on Tyrant, push Mid outer turret while tower shields have just shattered.",
        blue: {
          Clash: { x: 565, y: 445 },
          Jungle: { x: 635, y: 545 },
          Mid: { x: 545, y: 475 },
          Farm: { x: 855, y: 805 },
          Roam: { x: 605, y: 485 },
        },
        red: {
          Clash: { x: 645, y: 385 },
          Jungle: { x: 720, y: 475 },
          Mid: { x: 635, y: 405 },
          Farm: { x: 935, y: 715 },
          Roam: { x: 685, y: 430 },
        },
      },
    ],
  },
  "overlord-10m": {
    label: "10:00 Overlord",
    subtitle: "9:35 Top Vision → 10:00 Pit Bait → 10:30 Shadow Push",
    steps: [
      {
        time: "9:35",
        title: "Top River Setup",
        nextMove:
          "Fix Mid & Clash lanes first; Roam & Clash claim top river bushes before 10:00 spawn.",
        blue: {
          Clash: { x: 255, y: 155 },
          Jungle: { x: 305, y: 435 },
          Mid: { x: 455, y: 485 },
          Farm: { x: 405, y: 555 },
          Roam: { x: 415, y: 345 },
        },
        red: {
          Clash: { x: 425, y: 135 },
          Jungle: { x: 475, y: 245 },
          Mid: { x: 565, y: 415 },
          Farm: { x: 595, y: 345 },
          Roam: { x: 490, y: 315 },
        },
      },
      {
        time: "10:00",
        title: "Shadow Overlord Zoning",
        nextMove:
          "Frontline zones Red Jungle choke while Carry & Jungler burn or bait Shadow Overlord.",
        blue: {
          Clash: { x: 315, y: 225 },
          Jungle: { x: 350, y: 325 },
          Mid: { x: 405, y: 425 },
          Farm: { x: 290, y: 415 },
          Roam: { x: 435, y: 295 },
        },
        red: {
          Clash: { x: 455, y: 195 },
          Jungle: { x: 485, y: 315 },
          Mid: { x: 535, y: 360 },
          Farm: { x: 555, y: 245 },
          Roam: { x: 450, y: 265 },
        },
      },
      {
        time: "10:30",
        title: "Deploy Vanguard & Push",
        nextMove:
          "Summon Shadow Vanguard on Clash or Mid lane and march together onto Red Inner Turret.",
        blue: {
          Clash: { x: 525, y: 125 },
          Jungle: { x: 585, y: 325 },
          Mid: { x: 615, y: 385 },
          Farm: { x: 565, y: 415 },
          Roam: { x: 645, y: 345 },
        },
        red: {
          Clash: { x: 665, y: 115 },
          Jungle: { x: 705, y: 285 },
          Mid: { x: 685, y: 315 },
          Farm: { x: 735, y: 255 },
          Roam: { x: 670, y: 265 },
        },
      },
    ],
  },
  "split-131": {
    label: "1-3-1 Split",
    subtitle: "12:00 Sync 3 Waves → 12:30 Collapse / Take Tower",
    steps: [
      {
        time: "12:00",
        title: "Sync All 3 Waves",
        nextMove:
          "Clash & Farm hold side waves until Mid trio crosses river so all 3 lanes crash together.",
        blue: {
          Clash: { x: 245, y: 80 },
          Jungle: { x: 460, y: 375 },
          Mid: { x: 510, y: 490 },
          Farm: { x: 865, y: 880 },
          Roam: { x: 575, y: 545 },
        },
        red: {
          Clash: { x: 375, y: 85 },
          Jungle: { x: 655, y: 405 },
          Mid: { x: 615, y: 390 },
          Farm: { x: 935, y: 705 },
          Roam: { x: 685, y: 475 },
        },
      },
      {
        time: "12:30",
        title: "Stretch & Punish Rotation",
        nextMove:
          "When Red sends 2 to stop Clash split, Blue Mid trio + Farm immediately siege bottom turret.",
        blue: {
          Clash: { x: 485, y: 85 },
          Jungle: { x: 735, y: 555 },
          Mid: { x: 775, y: 635 },
          Farm: { x: 925, y: 675 },
          Roam: { x: 835, y: 665 },
        },
        red: {
          Clash: { x: 565, y: 90 },
          Jungle: { x: 555, y: 175 },
          Mid: { x: 755, y: 445 },
          Farm: { x: 935, y: 560 },
          Roam: { x: 845, y: 535 },
        },
      },
    ],
  },
  highground: {
    label: "High-Ground Siege",
    subtitle: "15:00 Sync Inhibitors → 15:30 Break & End",
    steps: [
      {
        time: "15:00",
        title: "3-Lane Wave Sync",
        nextMove:
          "Clear Red Jungle camps, sync Top/Mid/Bot cannon waves before stepping into turret range.",
        blue: {
          Clash: { x: 655, y: 105 },
          Jungle: { x: 755, y: 350 },
          Mid: { x: 695, y: 280 },
          Farm: { x: 880, y: 425 },
          Roam: { x: 735, y: 235 },
        },
        red: {
          Clash: { x: 755, y: 95 },
          Jungle: { x: 815, y: 225 },
          Mid: { x: 785, y: 190 },
          Farm: { x: 915, y: 295 },
          Roam: { x: 810, y: 155 },
        },
      },
      {
        time: "15:30",
        title: "High-Ground Break",
        nextMove:
          "Poke Red Mid Inhibitor down; Roam holds peel for Farm Carry, Jungler flanks Red backline.",
        blue: {
          Clash: { x: 755, y: 135 },
          Jungle: { x: 865, y: 275 },
          Mid: { x: 745, y: 240 },
          Farm: { x: 775, y: 275 },
          Roam: { x: 795, y: 215 },
        },
        red: {
          Clash: { x: 815, y: 135 },
          Jungle: { x: 860, y: 195 },
          Mid: { x: 835, y: 175 },
          Farm: { x: 885, y: 150 },
          Roam: { x: 835, y: 195 },
        },
      },
    ],
  },
};

function buildTokensFromBlueprint(
  bluePicks: PickSlot[],
  redPicks: PickSlot[],
  bp: PresetCheckpointBlueprint
): MapToken[] {
  const tokens: MapToken[] = [];
  for (const lane of LANES) {
    const bSlot = bluePicks.find((p) => p.assignedLane === lane);
    tokens.push({
      id: `blue-${lane}`,
      side: "blue",
      lane,
      heroId: bSlot?.heroId,
      x: bp.blue[lane].x,
      y: bp.blue[lane].y,
    });
  }
  for (const lane of LANES) {
    const rSlot = redPicks.find((p) => p.assignedLane === lane);
    tokens.push({
      id: `red-${lane}`,
      side: "red",
      lane,
      heroId: rSlot?.heroId,
      x: bp.red[lane].x,
      y: bp.red[lane].y,
    });
  }
  return tokens;
}

export function buildCheckpointsForPreset(
  bluePicks: PickSlot[],
  redPicks: PickSlot[],
  preset: MapPresetId
): MapCheckpoint[] {
  const seq = PRESET_SEQUENCES[preset];
  return seq.steps.map((bp, idx) => ({
    id: `${preset}-cp-${idx + 1}`,
    time: bp.time,
    title: bp.title,
    nextMove: bp.nextMove,
    tokens: buildTokensFromBlueprint(bluePicks, redPicks, bp),
    strokes: [],
  }));
}

export function createInitialMapState(
  bluePicks: PickSlot[],
  redPicks: PickSlot[],
  preset: MapPresetId = "level-1"
): TacticalMapState {
  const checkpoints = buildCheckpointsForPreset(bluePicks, redPicks, preset);
  return {
    preset,
    tokens: checkpoints[0].tokens,
    strokes: checkpoints[0].strokes,
    coachNote: "",
    showLabels: true,
    showGrid: false,
    showNextPaths: true,
    checkpoints,
    activeCheckpointIndex: 0,
  };
}

export function normalizeMapCheckpoints(state: TacticalMapState): {
  checkpoints: MapCheckpoint[];
  activeIndex: number;
} {
  if (state.checkpoints && state.checkpoints.length > 0) {
    const idx = Math.max(
      0,
      Math.min(state.activeCheckpointIndex ?? 0, state.checkpoints.length - 1)
    );
    return { checkpoints: state.checkpoints, activeIndex: idx };
  }
  // Auto-upgrade legacy single-frame saved map into 1 checkpoint
  const fallback: MapCheckpoint = {
    id: "cp-1",
    time: "0:30",
    title: PRESET_SEQUENCES[state.preset]?.label ?? "Checkpoint 1",
    nextMove: state.coachNote || "",
    tokens: state.tokens,
    strokes: state.strokes,
  };
  return { checkpoints: [fallback], activeIndex: 0 };
}

export function syncDraftHeroesIntoMapState(
  state: TacticalMapState,
  bluePicks: PickSlot[],
  redPicks: PickSlot[]
): TacticalMapState {
  const mapTokens = (list: MapToken[]) =>
    list.map((tok) => {
      const picks = tok.side === "blue" ? bluePicks : redPicks;
      const match = picks.find((p) => p.assignedLane === tok.lane);
      return { ...tok, heroId: match?.heroId };
    });

  const { checkpoints, activeIndex } = normalizeMapCheckpoints(state);
  const nextCheckpoints = checkpoints.map((cp) => ({
    ...cp,
    tokens: mapTokens(cp.tokens),
  }));

  return {
    ...state,
    tokens: nextCheckpoints[activeIndex].tokens,
    checkpoints: nextCheckpoints,
    activeCheckpointIndex: activeIndex,
  };
}

function addSecondsToClock(clock: string, deltaSeconds: number): string {
  const match = clock.trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return "1:00";
  const total = Math.max(0, Number(match[1]) * 60 + Number(match[2]) + deltaSeconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

export function TacticalMapBoard({
  bluePicks,
  redPicks,
  blueTeamName,
  redTeamName,
  mapState,
  onChangeMapState,
  savedMaps,
  onOpenSaveModal,
  onLoadSavedMap,
}: TacticalMapBoardProps) {
  const { checkpoints, activeIndex } = useMemo(
    () => normalizeMapCheckpoints(mapState),
    [mapState]
  );
  const currentCp = checkpoints[activeIndex];
  const nextCp =
    activeIndex < checkpoints.length - 1 ? checkpoints[activeIndex + 1] : null;

  const { preset, showLabels, showGrid, coachNote } = mapState;
  const showNextPaths = mapState.showNextPaths ?? true;
  const tokens = currentCp.tokens;
  const strokes = currentCp.strokes;

  const [tool, setTool] = useState<ToolMode>("move");
  const [color, setColor] = useState<MapDrawColor>("#facc15");
  const [pingType, setPingType] = useState<MapPingType>("engage");
  const [activeStroke, setActiveStroke] = useState<MapDrawStroke | null>(null);
  const [draggingTokenId, setDraggingTokenId] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);

  const svgRef = useRef<SVGSVGElement | null>(null);

  // Smooth animated playback timer across checkpoints
  useEffect(() => {
    if (!isPlaying) return;
    if (checkpoints.length <= 1) {
      setIsPlaying(false);
      return;
    }
    const timer = window.setInterval(() => {
      onChangeMapState((prev) => {
        const norm = normalizeMapCheckpoints(prev);
        if (norm.checkpoints.length <= 1) return prev;
        const nextIdx = (norm.activeIndex + 1) % norm.checkpoints.length;
        const target = norm.checkpoints[nextIdx];
        return {
          ...prev,
          checkpoints: norm.checkpoints,
          activeCheckpointIndex: nextIdx,
          tokens: target.tokens,
          strokes: target.strokes,
        };
      });
    }, 2400);
    return () => window.clearInterval(timer);
  }, [isPlaying, checkpoints.length, onChangeMapState]);

  const updateActiveCheckpoint = (
    updater: (cp: MapCheckpoint) => MapCheckpoint
  ) => {
    onChangeMapState((prev) => {
      const norm = normalizeMapCheckpoints(prev);
      const nextCps = norm.checkpoints.map((cp, i) =>
        i === norm.activeIndex ? updater(cp) : cp
      );
      const active = nextCps[norm.activeIndex];
      return {
        ...prev,
        checkpoints: nextCps,
        activeCheckpointIndex: norm.activeIndex,
        tokens: active.tokens,
        strokes: active.strokes,
      };
    });
  };

  const selectCheckpoint = (idx: number) => {
    setIsPlaying(false);
    onChangeMapState((prev) => {
      const norm = normalizeMapCheckpoints(prev);
      const clamped = Math.max(0, Math.min(idx, norm.checkpoints.length - 1));
      const target = norm.checkpoints[clamped];
      return {
        ...prev,
        checkpoints: norm.checkpoints,
        activeCheckpointIndex: clamped,
        tokens: target.tokens,
        strokes: target.strokes,
      };
    });
  };

  const handleAddCheckpoint = () => {
    setIsPlaying(false);
    onChangeMapState((prev) => {
      const norm = normalizeMapCheckpoints(prev);
      const base = norm.checkpoints[norm.activeIndex];
      const nextTime = addSecondsToClock(base.time, 30);
      const newCp: MapCheckpoint = {
        id: `cp-${Date.now()}`,
        time: nextTime,
        title: `Move ${norm.checkpoints.length + 1}`,
        nextMove: "",
        tokens: base.tokens.map((t) => ({ ...t })),
        strokes: [],
      };
      const insertAt = norm.activeIndex + 1;
      const nextCps = [
        ...norm.checkpoints.slice(0, insertAt),
        newCp,
        ...norm.checkpoints.slice(insertAt),
      ];
      return {
        ...prev,
        checkpoints: nextCps,
        activeCheckpointIndex: insertAt,
        tokens: newCp.tokens,
        strokes: newCp.strokes,
      };
    });
  };

  const handleDeleteCheckpoint = (idx: number) => {
    if (checkpoints.length <= 1) return;
    setIsPlaying(false);
    onChangeMapState((prev) => {
      const norm = normalizeMapCheckpoints(prev);
      if (norm.checkpoints.length <= 1) return prev;
      const nextCps = norm.checkpoints.filter((_, i) => i !== idx);
      const nextIdx = Math.max(0, Math.min(norm.activeIndex, nextCps.length - 1));
      const target = nextCps[nextIdx];
      return {
        ...prev,
        checkpoints: nextCps,
        activeCheckpointIndex: nextIdx,
        tokens: target.tokens,
        strokes: target.strokes,
      };
    });
  };

  const applyPreset = (nextPreset: MapPresetId) => {
    setIsPlaying(false);
    const nextCps = buildCheckpointsForPreset(bluePicks, redPicks, nextPreset);
    onChangeMapState((prev) => ({
      ...prev,
      preset: nextPreset,
      checkpoints: nextCps,
      activeCheckpointIndex: 0,
      tokens: nextCps[0].tokens,
      strokes: nextCps[0].strokes,
    }));
  };

  const getSvgCoords = (e: React.PointerEvent<SVGSVGElement>) => {
    const svg = svgRef.current;
    if (!svg) return { x: 500, y: 500 };
    const rect = svg.getBoundingClientRect();
    const x = Math.max(
      20,
      Math.min(980, ((e.clientX - rect.left) / rect.width) * 1000)
    );
    const y = Math.max(
      20,
      Math.min(980, ((e.clientY - rect.top) / rect.height) * 1000)
    );
    return { x, y };
  };

  const handleSvgPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (tool === "move") return;
    setIsPlaying(false);
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = getSvgCoords(e);

    if (tool === "ping") {
      updateActiveCheckpoint((cp) => ({
        ...cp,
        strokes: [
          ...cp.strokes,
          {
            id: `ping-${Date.now()}`,
            type: "ping",
            color,
            points: [pt],
            pingType,
          },
        ],
      }));
      return;
    }

    setActiveStroke({
      id: `stroke-${Date.now()}`,
      type: tool,
      color,
      points: [pt, pt],
    });
  };

  const handleSvgPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const pt = getSvgCoords(e);

    if (draggingTokenId) {
      updateActiveCheckpoint((cp) => ({
        ...cp,
        tokens: cp.tokens.map((t) =>
          t.id === draggingTokenId ? { ...t, x: pt.x, y: pt.y } : t
        ),
      }));
      return;
    }

    if (!activeStroke) return;
    if (activeStroke.type === "pen") {
      setActiveStroke((prev) =>
        prev ? { ...prev, points: [...prev.points, pt] } : null
      );
    } else {
      setActiveStroke((prev) =>
        prev ? { ...prev, points: [prev.points[0], pt] } : null
      );
    }
  };

  const handleSvgPointerUp = () => {
    if (draggingTokenId) {
      setDraggingTokenId(null);
      return;
    }
    if (activeStroke) {
      const p0 = activeStroke.points[0];
      const pLast = activeStroke.points[activeStroke.points.length - 1];
      const dist = Math.hypot(pLast.x - p0.x, pLast.y - p0.y);
      if (dist > 10) {
        updateActiveCheckpoint((cp) => ({
          ...cp,
          strokes: [...cp.strokes, activeStroke],
        }));
      }
      setActiveStroke(null);
    }
  };

  const handleTokenPointerDown = (
    e: React.PointerEvent<SVGGElement>,
    tokenId: string
  ) => {
    if (tool !== "move") return;
    setIsPlaying(false);
    e.stopPropagation();
    svgRef.current?.setPointerCapture(e.pointerId);
    setDraggingTokenId(tokenId);
  };

  const handleExportMapPng = async () => {
    const svg = svgRef.current;
    if (!svg) return;
    setExporting(true);
    try {
      const clone = svg.cloneNode(true) as SVGSVGElement;
      const imgEls = Array.from(clone.querySelectorAll("image"));
      await Promise.all(
        imgEls.map(async (el) => {
          const href = el.getAttribute("href");
          if (!href || href.startsWith("data:")) return;
          try {
            const res = await fetch(href);
            const blob = await res.blob();
            const dataUrl = await new Promise<string>((resolve) => {
              const reader = new FileReader();
              reader.onloadend = () => resolve(String(reader.result));
              reader.readAsDataURL(blob);
            });
            el.setAttribute("href", dataUrl);
          } catch {
            // keep fallback
          }
        })
      );

      const xml = new XMLSerializer().serializeToString(clone);
      const svgBlob = new Blob([xml], { type: "image/svg+xml;charset=utf-8" });
      const url = URL.createObjectURL(svgBlob);

      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        canvas.width = 1200;
        canvas.height = 1280;
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.fillStyle = "#050811";
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.fillStyle = "#facc15";
          ctx.font = "800 18px Inter, Segoe UI, sans-serif";
          ctx.fillText(
            `HOK DRAFT STUDIO · [${currentCp.time}] ${currentCp.title.toUpperCase()} (${activeIndex + 1}/${checkpoints.length}) · ${blueTeamName} vs ${redTeamName}`,
            28,
            38
          );
          ctx.drawImage(img, 40, 56, 1120, 1120);
          const footerText = currentCp.nextMove.trim() || coachNote.trim();
          if (footerText) {
            ctx.fillStyle = "#fde68a";
            ctx.font = "800 15px Inter, Segoe UI, sans-serif";
            ctx.fillText(
              `NEXT MOVE: ${footerText.slice(0, 112)}`,
              40,
              1224
            );
          }
          if (coachNote.trim() && currentCp.nextMove.trim()) {
            ctx.fillStyle = "#94a3b8";
            ctx.font = "600 13px Inter, Segoe UI, sans-serif";
            ctx.fillText(`Note: ${coachNote.trim().slice(0, 120)}`, 40, 1252);
          }
          const a = document.createElement("a");
          a.download = `hok-map-${currentCp.time.replace(":", "m")}-${preset}.png`;
          a.href = canvas.toDataURL("image/png");
          a.click();
        }
        URL.revokeObjectURL(url);
        setExporting(false);
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        setExporting(false);
      };
      img.src = url;
    } catch {
      setExporting(false);
    }
  };

  const renderStroke = (s: MapDrawStroke) => {
    if (s.type === "pen") {
      const d = s.points
        .map(
          (p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`
        )
        .join(" ");
      return (
        <path
          key={s.id}
          d={d}
          fill="none"
          stroke={s.color}
          strokeWidth={6}
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity={0.92}
        />
      );
    }

    if (s.type === "arrow" && s.points.length >= 2) {
      const [p1, p2] = [s.points[0], s.points[s.points.length - 1]];
      const angle = Math.atan2(p2.y - p1.y, p2.x - p1.x);
      const headLen = 22;
      const hx1 = p2.x - headLen * Math.cos(angle - Math.PI / 6);
      const hy1 = p2.y - headLen * Math.sin(angle - Math.PI / 6);
      const hx2 = p2.x - headLen * Math.cos(angle + Math.PI / 6);
      const hy2 = p2.y - headLen * Math.sin(angle + Math.PI / 6);
      return (
        <g key={s.id} opacity={0.95}>
          <line
            x1={p1.x}
            y1={p1.y}
            x2={p2.x}
            y2={p2.y}
            stroke={s.color}
            strokeWidth={6}
            strokeLinecap="round"
            strokeDasharray="12 8"
          />
          <polygon
            points={`${p2.x},${p2.y} ${hx1},${hy1} ${hx2},${hy2}`}
            fill={s.color}
          />
        </g>
      );
    }

    if (s.type === "zone" && s.points.length >= 2) {
      const [p1, p2] = [s.points[0], s.points[s.points.length - 1]];
      const r = Math.max(16, Math.hypot(p2.x - p1.x, p2.y - p1.y));
      return (
        <circle
          key={s.id}
          cx={p1.x}
          cy={p1.y}
          r={r}
          fill={`${s.color}24`}
          stroke={s.color}
          strokeWidth={4}
          strokeDasharray="10 6"
        />
      );
    }

    if (s.type === "ping" && s.points.length >= 1) {
      const p = s.points[0];
      const badge =
        s.pingType === "vision" ? "EYE" : s.pingType === "danger" ? "!" : "ATK";
      const fill =
        s.pingType === "vision"
          ? "#34d399"
          : s.pingType === "danger"
          ? "#ef4444"
          : "#facc15";
      return (
        <g key={s.id} transform={`translate(${p.x}, ${p.y})`}>
          <circle r="24" fill={`${fill}28`} stroke={fill} strokeWidth="2.5" />
          <circle r="14" fill={fill} />
          <text
            y="4"
            textAnchor="middle"
            fill="#050811"
            fontSize="10"
            fontWeight="900"
          >
            {badge}
          </text>
        </g>
      );
    }
    return null;
  };

  return (
    <div className="space-y-4">
      {/* Header Banner */}
      <div className="glass-panel rounded-2xl p-4 gold-border flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Compass className="w-4 h-4 text-gold-400" />
            <h2 className="text-sm sm:text-base font-extrabold text-white">
              Hero&apos;s Gorge — Tactical Map Coach &amp; Rotation Timeline
            </h2>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Build timed checkpoints with next-move calls, animate rotations step by step, draw arrows, and save playbooks.
          </p>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={onOpenSaveModal}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-obsidian-900 hover:bg-obsidian-700 border border-gold-500/40 text-xs font-bold text-gold-300"
          >
            <Save className="w-3.5 h-3.5" />
            <span>
              Save / Load{savedMaps.length > 0 ? ` (${savedMaps.length})` : ""}
            </span>
          </button>
          <button
            type="button"
            onClick={() => applyPreset(preset)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-obsidian-900 hover:bg-obsidian-700 border border-slate-700 text-xs font-bold text-slate-200"
          >
            <RefreshCw className="w-3.5 h-3.5 text-gold-400" />
            <span>Reset Sequence</span>
          </button>
          <button
            type="button"
            disabled={exporting}
            onClick={handleExportMapPng}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gold-500 hover:bg-gold-400 text-obsidian-950 text-xs font-extrabold shadow-gold-glow disabled:opacity-50"
          >
            <ImageDown className="w-3.5 h-3.5" />
            <span>{exporting ? "Exporting..." : "Export Map PNG"}</span>
          </button>
        </div>
      </div>

      {/* Main Split: Left Interactive Map + Timeline (7 cols) | Right Coaching Controls (5 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Interactive Hero's Gorge Map Canvas + Checkpoint Replay Timeline */}
        <div className="lg:col-span-7 space-y-3">
          <div className="glass-panel rounded-2xl p-3 sm:p-4">
            <div className="flex items-center justify-between gap-2 mb-2.5 flex-wrap">
              <div className="flex items-center gap-2 text-xs font-bold">
                <span className="text-blueTeam-400">{blueTeamName}</span>
                <span className="text-slate-600">vs</span>
                <span className="text-redTeam-400">{redTeamName}</span>
              </div>
              <span className="text-[11px] font-semibold text-gold-300 inline-flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" />
                <span>
                  {currentCp.time} · {currentCp.title}
                </span>
                <span className="text-slate-400 font-normal hidden sm:inline">
                  —{" "}
                  {tool === "move"
                    ? "Drag heroes"
                    : tool === "ping"
                    ? "Tap to ping"
                    : `Draw ${tool}`}
                </span>
              </span>
            </div>

            <div className="relative w-full max-w-[680px] mx-auto aspect-square rounded-2xl overflow-hidden border border-gold-500/35 bg-[#07111f] shadow-2xl select-none">
              <svg
                ref={svgRef}
                viewBox="0 0 1000 1000"
                onPointerDown={handleSvgPointerDown}
                onPointerMove={handleSvgPointerMove}
                onPointerUp={handleSvgPointerUp}
                onPointerCancel={handleSvgPointerUp}
                className={`w-full h-full touch-none ${
                  tool === "move" ? "cursor-grab" : "cursor-crosshair"
                }`}
              >
                <defs>
                  <filter
                    id="tacticalShadow"
                    x="-25%"
                    y="-25%"
                    width="150%"
                    height="150%"
                  >
                    <feDropShadow
                      dx="0"
                      dy="3"
                      stdDeviation="4"
                      floodColor="#000000"
                      floodOpacity="0.82"
                    />
                  </filter>

                  <radialGradient id="mapVignette" cx="50%" cy="50%" r="65%">
                    <stop offset="72%" stopColor="#050811" stopOpacity="0" />
                    <stop offset="100%" stopColor="#050811" stopOpacity="0.45" />
                  </radialGradient>

                  {tokens.map((t) => (
                    <clipPath key={`clip-${t.id}`} id={`clip-${t.id}`}>
                      <circle cx="0" cy="0" r="26" />
                    </clipPath>
                  ))}
                </defs>

                {/* Official Honor of Kings Global Hero's Gorge Map */}
                <image
                  href="/maps/heros-gorge.jpg"
                  x="0"
                  y="0"
                  width="1000"
                  height="1000"
                  preserveAspectRatio="xMidYMid slice"
                />

                {/* Subtle Tactical Contrast Scrim + Vignette */}
                <rect
                  x="0"
                  y="0"
                  width="1000"
                  height="1000"
                  fill="#050811"
                  opacity="0.14"
                  pointerEvents="none"
                />
                <rect
                  x="0"
                  y="0"
                  width="1000"
                  height="1000"
                  fill="url(#mapVignette)"
                  pointerEvents="none"
                />

                {/* Optional Tactical Sector Grid */}
                {showGrid && (
                  <g opacity="0.32" pointerEvents="none">
                    {[200, 400, 600, 800].map((v) => (
                      <g key={v}>
                        <line
                          x1={v}
                          y1="0"
                          x2={v}
                          y2="1000"
                          stroke="#e2e8f0"
                          strokeWidth="1.5"
                          strokeDasharray="8 8"
                        />
                        <line
                          x1="0"
                          y1={v}
                          x2="1000"
                          y2={v}
                          stroke="#e2e8f0"
                          strokeWidth="1.5"
                          strokeDasharray="8 8"
                        />
                      </g>
                    ))}
                  </g>
                )}

                {/* Map Lane & Objective Callout Labels (Toggleable) */}
                {showLabels && (
                  <g pointerEvents="none" filter="url(#tacticalShadow)">
                    <rect
                      x="26"
                      y="22"
                      width="128"
                      height="28"
                      rx="8"
                      fill="#050811d9"
                      stroke="#f59e0b99"
                      strokeWidth="1.5"
                    />
                    <text
                      x="90"
                      y="41"
                      textAnchor="middle"
                      fill="#fde68a"
                      fontSize="13"
                      fontWeight="900"
                    >
                      CLASH LANE
                    </text>

                    <rect
                      x="846"
                      y="950"
                      width="128"
                      height="28"
                      rx="8"
                      fill="#050811d9"
                      stroke="#f59e0b99"
                      strokeWidth="1.5"
                    />
                    <text
                      x="910"
                      y="969"
                      textAnchor="middle"
                      fill="#fde68a"
                      fontSize="13"
                      fontWeight="900"
                    >
                      FARM LANE
                    </text>

                    <rect
                      x="454"
                      y="486"
                      width="92"
                      height="24"
                      rx="7"
                      fill="#050811cc"
                      stroke="#94a3b888"
                      strokeWidth="1.2"
                    />
                    <text
                      x="500"
                      y="502"
                      textAnchor="middle"
                      fill="#f8fafc"
                      fontSize="11"
                      fontWeight="900"
                    >
                      MID LANE
                    </text>

                    <rect
                      x="285"
                      y="289"
                      width="120"
                      height="26"
                      rx="8"
                      fill="#2e1065d9"
                      stroke="#c084fc"
                      strokeWidth="1.5"
                    />
                    <text
                      x="345"
                      y="306"
                      textAnchor="middle"
                      fill="#f3e8ff"
                      fontSize="11"
                      fontWeight="900"
                    >
                      OVERLORD PIT
                    </text>

                    <rect
                      x="622"
                      y="692"
                      width="106"
                      height="26"
                      rx="8"
                      fill="#451a03d9"
                      stroke="#fbbf24"
                      strokeWidth="1.5"
                    />
                    <text
                      x="675"
                      y="709"
                      textAnchor="middle"
                      fill="#fef3c7"
                      fontSize="11"
                      fontWeight="900"
                    >
                      TYRANT PIT
                    </text>
                  </g>
                )}

                {/* Broadcast Game Clock Pill (Top-Center inside Map) */}
                <g pointerEvents="none" filter="url(#tacticalShadow)">
                  <rect
                    x="335"
                    y="16"
                    width="330"
                    height="36"
                    rx="12"
                    fill="#050811e8"
                    stroke="#facc15aa"
                    strokeWidth="1.8"
                  />
                  <text
                    x="500"
                    y="39"
                    textAnchor="middle"
                    fill="#fde68a"
                    fontSize="14"
                    fontWeight="900"
                  >
                    {`${currentCp.time}  ·  STEP ${activeIndex + 1}/${checkpoints.length}: ${currentCp.title.slice(0, 20).toUpperCase()}`}
                  </text>
                </g>

                {/* Next-Move Ghost Path Preview (Current CP -> Next CP) */}
                {showNextPaths && nextCp && (
                  <g pointerEvents="none" opacity="0.72">
                    {tokens.map((tok) => {
                      const nextTok = nextCp.tokens.find(
                        (nt) => nt.id === tok.id
                      );
                      if (!nextTok) return null;
                      const dx = nextTok.x - tok.x;
                      const dy = nextTok.y - tok.y;
                      const dist = Math.hypot(dx, dy);
                      if (dist < 28) return null;
                      const ux = dx / dist;
                      const uy = dy / dist;
                      const x1 = tok.x + ux * 28;
                      const y1 = tok.y + uy * 28;
                      const x2 = nextTok.x - ux * 10;
                      const y2 = nextTok.y - uy * 10;
                      const angle = Math.atan2(dy, dx);
                      const head = 13;
                      const hx1 = x2 - head * Math.cos(angle - Math.PI / 6);
                      const hy1 = y2 - head * Math.sin(angle - Math.PI / 6);
                      const hx2 = x2 - head * Math.cos(angle + Math.PI / 6);
                      const hy2 = y2 - head * Math.sin(angle + Math.PI / 6);
                      const strokeCol =
                        tok.side === "blue" ? "#60a5fa" : "#fb7185";
                      return (
                        <g key={`ghost-${tok.id}`}>
                          <line
                            x1={x1}
                            y1={y1}
                            x2={x2}
                            y2={y2}
                            stroke={strokeCol}
                            strokeWidth="3.5"
                            strokeDasharray="7 7"
                            strokeLinecap="round"
                          />
                          <polygon
                            points={`${x2},${y2} ${hx1},${hy1} ${hx2},${hy2}`}
                            fill={strokeCol}
                          />
                          <circle
                            cx={nextTok.x}
                            cy={nextTok.y}
                            r="7"
                            fill="none"
                            stroke={strokeCol}
                            strokeWidth="2"
                            opacity="0.7"
                          />
                        </g>
                      );
                    })}
                  </g>
                )}

                {/* Saved + Active Whiteboard Drawings */}
                <g pointerEvents="none" filter="url(#tacticalShadow)">
                  {strokes.map(renderStroke)}
                  {activeStroke && renderStroke(activeStroke)}
                </g>

                {/* Draggable 5v5 Hero Tokens (smoothly animated between checkpoints!) */}
                {tokens.map((tok) => {
                  const hero = getHeroById(tok.heroId);
                  const isBlue = tok.side === "blue";
                  const ringColor = isBlue ? "#60a5fa" : "#fb7185";
                  const fillBg = isBlue ? "#1e3a8a" : "#7f1d1d";
                  const isDragging = draggingTokenId === tok.id;

                  return (
                    <g
                      key={tok.id}
                      filter="url(#tacticalShadow)"
                      onPointerDown={(e) => handleTokenPointerDown(e, tok.id)}
                      style={{
                        transform: `translate(${tok.x}px, ${tok.y}px)`,
                        transition: draggingTokenId
                          ? "none"
                          : "transform 750ms cubic-bezier(0.22, 1, 0.36, 1)",
                        cursor:
                          tool === "move"
                            ? isDragging
                              ? "grabbing"
                              : "grab"
                            : "crosshair",
                      }}
                    >
                      {isDragging && (
                        <circle
                          r="36"
                          fill={`${ringColor}33`}
                          stroke={ringColor}
                          strokeWidth="2"
                        />
                      )}
                      <circle
                        r="28"
                        fill={fillBg}
                        stroke={ringColor}
                        strokeWidth="4"
                      />
                      {hero ? (
                        <image
                          href={hero.imageUrl || `/heroes/${hero.id}.jpg`}
                          x="-26"
                          y="-26"
                          width="52"
                          height="52"
                          preserveAspectRatio="xMidYMin slice"
                          clipPath={`url(#clip-${tok.id})`}
                        />
                      ) : (
                        <text
                          y="5"
                          textAnchor="middle"
                          fill="#ffffff"
                          fontSize="12"
                          fontWeight="900"
                        >
                          {LANE_SHORT[tok.lane]}
                        </text>
                      )}

                      <rect
                        x="-36"
                        y="24"
                        width="72"
                        height="18"
                        rx="6"
                        fill="#050811e6"
                        stroke={ringColor}
                        strokeWidth="1.2"
                      />
                      <text
                        y="36"
                        textAnchor="middle"
                        fill="#f8fafc"
                        fontSize="10"
                        fontWeight="800"
                      >
                        {(hero ? hero.name : LANE_SHORT[tok.lane]).slice(0, 11)}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>

            {/* Live "NEXT MOVE" Callout Strip directly beneath the map */}
            {currentCp.nextMove.trim() && (
              <div className="mt-3 px-3 py-2 rounded-xl bg-amber-500/10 border border-amber-400/35 flex items-start gap-2">
                <span className="px-2 py-0.5 rounded-md bg-gold-500 text-obsidian-950 text-[10px] font-black uppercase tracking-wider shrink-0 mt-0.5">
                  Next Move ({currentCp.time})
                </span>
                <p className="text-xs text-amber-100 leading-relaxed font-medium">
                  {currentCp.nextMove}
                </p>
              </div>
            )}
          </div>

          {/* Checkpoint & Time Playback Bar */}
          <div className="glass-panel rounded-2xl p-3.5 space-y-3 border border-gold-500/25">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={activeIndex === 0}
                  onClick={() => selectCheckpoint(activeIndex - 1)}
                  title="Previous checkpoint"
                  className="p-1.5 rounded-lg bg-obsidian-900 hover:bg-obsidian-700 border border-slate-700 text-slate-200 disabled:opacity-35"
                >
                  <SkipBack className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  disabled={checkpoints.length <= 1}
                  onClick={() => setIsPlaying((v) => !v)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-extrabold transition-all disabled:opacity-40 ${
                    isPlaying
                      ? "bg-amber-500/20 border border-amber-400 text-amber-200"
                      : "bg-gold-500 hover:bg-gold-400 text-obsidian-950 shadow-gold-glow"
                  }`}
                >
                  {isPlaying ? (
                    <>
                      <Pause className="w-3.5 h-3.5" />
                      <span>Pause</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5" />
                      <span>Play Moves</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  disabled={activeIndex >= checkpoints.length - 1}
                  onClick={() => selectCheckpoint(activeIndex + 1)}
                  title="Next checkpoint"
                  className="p-1.5 rounded-lg bg-obsidian-900 hover:bg-obsidian-700 border border-slate-700 text-slate-200 disabled:opacity-35"
                >
                  <SkipForward className="w-3.5 h-3.5" />
                </button>
              </div>

              <button
                type="button"
                onClick={handleAddCheckpoint}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/40 text-emerald-300 text-xs font-extrabold"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Checkpoint</span>
              </button>
            </div>

            {/* Horizontal Checkpoint Stepper Pills */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {checkpoints.map((cp, idx) => {
                const active = idx === activeIndex;
                return (
                  <div
                    key={cp.id}
                    className={`group flex items-center gap-1 rounded-xl border transition-all shrink-0 ${
                      active
                        ? "bg-gold-500/20 border-gold-400 shadow-gold-glow"
                        : "bg-obsidian-950/90 border-slate-800 hover:border-slate-600"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => selectCheckpoint(idx)}
                      className="px-2.5 py-1.5 text-left flex items-center gap-1.5"
                    >
                      <span
                        className={`text-[10px] font-black px-1.5 py-0.5 rounded-md tabular-nums ${
                          active
                            ? "bg-gold-500 text-obsidian-950"
                            : "bg-slate-800 text-gold-300"
                        }`}
                      >
                        {cp.time}
                      </span>
                      <span
                        className={`text-[11px] font-bold max-w-[115px] truncate ${
                          active ? "text-white" : "text-slate-300"
                        }`}
                      >
                        {cp.title}
                      </span>
                    </button>
                    {checkpoints.length > 1 && (
                      <button
                        type="button"
                        aria-label={`Delete checkpoint ${cp.title}`}
                        onClick={() => handleDeleteCheckpoint(idx)}
                        className="pr-2 py-1.5 text-slate-500 hover:text-red-400 transition-colors"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Edit Active Checkpoint: Time, Title & Next Move */}
            <div className="pt-2 border-t border-slate-800/80 space-y-2">
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                <div className="sm:col-span-4 flex items-center gap-1">
                  <input
                    type="text"
                    name="checkpointTime"
                    aria-label="Checkpoint match clock"
                    value={currentCp.time}
                    onChange={(e) =>
                      updateActiveCheckpoint((cp) => ({
                        ...cp,
                        time: e.target.value,
                      }))
                    }
                    placeholder="4:00"
                    className="w-20 bg-obsidian-950 border border-slate-700 rounded-lg px-2 py-1.5 text-xs font-extrabold text-gold-300 text-center tabular-nums focus:outline-none focus:border-gold-400"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      updateActiveCheckpoint((cp) => ({
                        ...cp,
                        time: addSecondsToClock(cp.time, 30),
                      }))
                    }
                    className="px-2 py-1.5 rounded-lg bg-obsidian-900 hover:bg-obsidian-700 border border-slate-700 text-[10px] font-bold text-slate-300"
                  >
                    +30s
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateActiveCheckpoint((cp) => ({
                        ...cp,
                        time: addSecondsToClock(cp.time, 60),
                      }))
                    }
                    className="px-2 py-1.5 rounded-lg bg-obsidian-900 hover:bg-obsidian-700 border border-slate-700 text-[10px] font-bold text-slate-300"
                  >
                    +1m
                  </button>
                </div>

                <div className="sm:col-span-8">
                  <input
                    type="text"
                    name="checkpointTitle"
                    aria-label="Checkpoint title"
                    value={currentCp.title}
                    onChange={(e) =>
                      updateActiveCheckpoint((cp) => ({
                        ...cp,
                        title: e.target.value,
                      }))
                    }
                    placeholder="Phase title (e.g. Tyrant Pit Control)"
                    className="w-full bg-obsidian-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-bold text-white placeholder-slate-500 focus:outline-none focus:border-gold-400"
                  />
                </div>
              </div>

              <input
                type="text"
                name="checkpointNextMove"
                aria-label="Next move instruction"
                value={currentCp.nextMove}
                onChange={(e) =>
                  updateActiveCheckpoint((cp) => ({
                    ...cp,
                    nextMove: e.target.value,
                  }))
                }
                placeholder="What's the next move? (e.g. Mid shoves wave → Roam checks river bush → Jungler pulls Tyrant)"
                className="w-full bg-obsidian-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-amber-100 placeholder-slate-500 focus:outline-none focus:border-gold-400"
              />
            </div>
          </div>
        </div>

        {/* Right Controls: Coaching Tools, Rotation Presets & Playbook Notes */}
        <div className="lg:col-span-5 space-y-3">
          {/* Drawing & Interaction Toolbar */}
          <div className="glass-panel rounded-2xl p-4 space-y-3">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-gold-300 flex items-center gap-1.5">
              <Pencil className="w-3.5 h-3.5" />
              Coaching Whiteboard Tools
            </h3>

            <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5">
              {(
                [
                  { id: "move", label: "Move", icon: Move },
                  { id: "arrow", label: "Arrow", icon: ArrowUpRight },
                  { id: "pen", label: "Draw", icon: Pencil },
                  { id: "zone", label: "Zone", icon: Circle },
                  { id: "ping", label: "Ping", icon: MapPin },
                ] as const
              ).map((t) => {
                const Icon = t.icon;
                const active = tool === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTool(t.id)}
                    className={`flex flex-col items-center justify-center gap-1 py-2 px-1 rounded-xl border text-[11px] font-bold transition-all ${
                      active
                        ? "bg-gold-500 text-obsidian-950 border-gold-400 shadow-gold-glow"
                        : "bg-obsidian-950/80 border-slate-800 text-slate-300 hover:border-slate-600"
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{t.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Color Picker (for Arrow / Draw / Zone) */}
            {tool !== "move" && tool !== "ping" && (
              <div className="flex items-center justify-between gap-2 pt-1">
                <span className="text-[11px] text-slate-400 font-semibold">
                  Ink Color
                </span>
                <div className="flex items-center gap-1.5">
                  {COLORS.map((c) => (
                    <button
                      key={c.hex}
                      type="button"
                      title={c.label}
                      onClick={() => setColor(c.hex)}
                      className={`w-6 h-6 rounded-full border-2 transition-transform ${
                        color === c.hex
                          ? "scale-110 border-white ring-2 ring-gold-400/60"
                          : "border-obsidian-950"
                      }`}
                      style={{ backgroundColor: c.hex }}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Ping Sub-Type Selector */}
            {tool === "ping" && (
              <div className="grid grid-cols-3 gap-1.5 pt-1">
                {(
                  [
                    {
                      id: "engage",
                      label: "Engage (ATK)",
                      icon: Swords,
                      cls: "text-amber-300 border-amber-400/50 bg-amber-500/15",
                    },
                    {
                      id: "vision",
                      label: "Vision (EYE)",
                      icon: Eye,
                      cls: "text-emerald-300 border-emerald-400/50 bg-emerald-500/15",
                    },
                    {
                      id: "danger",
                      label: "Danger (!)",
                      icon: Flag,
                      cls: "text-rose-300 border-rose-400/50 bg-rose-500/15",
                    },
                  ] as const
                ).map((p) => {
                  const Icon = p.icon;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setPingType(p.id)}
                      className={`inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg border text-[10px] font-bold ${
                        pingType === p.id
                          ? p.cls
                          : "bg-obsidian-950 border-slate-800 text-slate-400"
                      }`}
                    >
                      <Icon className="w-3 h-3" />
                      <span>{p.label}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Undo / Clear / Toggles */}
            <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-800 flex-wrap">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={strokes.length === 0}
                  onClick={() =>
                    updateActiveCheckpoint((cp) => ({
                      ...cp,
                      strokes: cp.strokes.slice(0, -1),
                    }))
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-obsidian-900 hover:bg-obsidian-700 border border-slate-700 text-[11px] font-bold text-slate-200 disabled:opacity-40"
                >
                  <Undo2 className="w-3.5 h-3.5" />
                  <span>Undo Draw</span>
                </button>
                <button
                  type="button"
                  disabled={strokes.length === 0}
                  onClick={() =>
                    updateActiveCheckpoint((cp) => ({ ...cp, strokes: [] }))
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-obsidian-900 hover:bg-red-950/60 border border-slate-700 hover:border-red-500/40 text-[11px] font-bold text-slate-300 hover:text-red-200 disabled:opacity-40"
                >
                  <Eraser className="w-3.5 h-3.5" />
                  <span>Clear ({strokes.length})</span>
                </button>
              </div>

              <div className="flex items-center gap-2.5 text-[11px] text-slate-400 flex-wrap">
                <label className="inline-flex items-center gap-1 cursor-pointer">
                  <input
                    type="checkbox"
                    name="mapShowNextPaths"
                    checked={showNextPaths}
                    onChange={(e) =>
                      onChangeMapState((prev) => ({
                        ...prev,
                        showNextPaths: e.target.checked,
                      }))
                    }
                    className="accent-amber-500"
                  />
                  <span>Next Paths</span>
                </label>
                <label className="inline-flex items-center gap-1 cursor-pointer">
                  <input
                    type="checkbox"
                    name="mapShowLabels"
                    checked={showLabels}
                    onChange={(e) =>
                      onChangeMapState((prev) => ({
                        ...prev,
                        showLabels: e.target.checked,
                      }))
                    }
                    className="accent-amber-500"
                  />
                  <span>Labels</span>
                </label>
                <label className="inline-flex items-center gap-1 cursor-pointer">
                  <input
                    type="checkbox"
                    name="mapShowGrid"
                    checked={showGrid}
                    onChange={(e) =>
                      onChangeMapState((prev) => ({
                        ...prev,
                        showGrid: e.target.checked,
                      }))
                    }
                    className="accent-amber-500"
                  />
                  <span>Grid</span>
                </label>
              </div>
            </div>
          </div>

          {/* HoK Objective & Multi-Step Rotation Presets */}
          <div className="glass-panel rounded-2xl p-4 space-y-2.5">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-gold-300 flex items-center gap-1.5">
              <RotateCcw className="w-3.5 h-3.5" />
              HoK Timed Rotation Sequences
            </h3>
            <div className="grid grid-cols-2 gap-1.5">
              {(Object.keys(PRESET_SEQUENCES) as MapPresetId[]).map((key) => {
                const p = PRESET_SEQUENCES[key];
                const active = preset === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => applyPreset(key)}
                    className={`p-2 rounded-xl border text-left transition-all ${
                      active
                        ? "bg-gold-500/15 border-gold-400 text-gold-200 shadow-gold-glow"
                        : "bg-obsidian-950/80 border-slate-800 text-slate-300 hover:border-slate-600"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-extrabold">{p.label}</span>
                      <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-slate-800/90 text-slate-300">
                        {p.steps.length} steps
                      </span>
                    </div>
                    <div className="text-[10px] text-slate-400 line-clamp-1 mt-0.5">
                      {p.subtitle}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Overall Coach Playbook Notes */}
          <div className="glass-panel rounded-2xl p-4 space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-gold-300">
                Overall Playbook Note
              </h3>
              {coachNote && (
                <button
                  type="button"
                  onClick={() =>
                    onChangeMapState((prev) => ({ ...prev, coachNote: "" }))
                  }
                  className="text-[10px] text-slate-400 hover:text-red-300 inline-flex items-center gap-0.5"
                >
                  <Trash2 className="w-3 h-3" /> Clear
                </button>
              )}
            </div>
            <textarea
              name="coachPlaybookNote"
              aria-label="Overall playbook note"
              rows={2}
              value={coachNote}
              onChange={(e) =>
                onChangeMapState((prev) => ({
                  ...prev,
                  coachNote: e.target.value,
                }))
              }
              placeholder="Team-wide gameplan or win condition summary..."
              className="w-full bg-obsidian-950/90 border border-slate-700/80 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-gold-400 resize-none"
            />
          </div>

          {/* Quick Saved Playbooks Strip */}
          {savedMaps.length > 0 && (
            <div className="glass-panel rounded-2xl p-4 space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-gold-300 flex items-center gap-1.5">
                  <FolderOpen className="w-3.5 h-3.5" />
                  Saved Map Playbooks ({savedMaps.length})
                </h3>
                <button
                  type="button"
                  onClick={onOpenSaveModal}
                  className="text-[10px] font-bold text-gold-300 hover:text-gold-200"
                >
                  Manage All
                </button>
              </div>
              <div className="space-y-1.5 max-h-36 overflow-y-auto pr-0.5">
                {savedMaps.slice(0, 5).map((rec) => {
                  const stepCount = rec.mapState.checkpoints?.length ?? 1;
                  return (
                    <button
                      key={rec.id}
                      type="button"
                      onClick={() => onLoadSavedMap(rec)}
                      className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-obsidian-950/80 hover:bg-obsidian-800 border border-slate-800 hover:border-gold-500/40 text-left transition-colors"
                    >
                      <span className="text-[11px] font-bold text-slate-200 truncate">
                        {rec.name}
                      </span>
                      <span className="text-[10px] text-gold-300 font-semibold shrink-0">
                        {stepCount > 1 ? `${stepCount} steps · ` : ""}Load
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
