import {
  DraftMode,
  DraftState,
  DraftStep,
  GlobalBpRule,
  Lane,
  PickSlot,
  TeamKey,
  TeamSide,
} from "@/lib/types";
import { getHeroById, HEROES, LANES } from "@/lib/heroData";

/**
 * Ranked 6-Ban (Diamond / Master / Grandmaster Ranked):
 * 6 alternating bans (3 Blue, 3 Red) followed by snake pick order (B1, R1-2, B2-3, R3-4, B4-5, R5)
 */
export const RANKED_6BAN_STEPS: DraftStep[] = [
  { index: 0, team: "blue", action: "ban", phase: 1, label: "Blue Ban 1" },
  { index: 1, team: "red", action: "ban", phase: 1, label: "Red Ban 1" },
  { index: 2, team: "blue", action: "ban", phase: 1, label: "Blue Ban 2" },
  { index: 3, team: "red", action: "ban", phase: 1, label: "Red Ban 2" },
  { index: 4, team: "blue", action: "ban", phase: 1, label: "Blue Ban 3" },
  { index: 5, team: "red", action: "ban", phase: 1, label: "Red Ban 3" },
  { index: 6, team: "blue", action: "pick", phase: 1, label: "Blue Pick 1 (B1)" },
  { index: 7, team: "red", action: "pick", phase: 1, label: "Red Pick 1 (R1)" },
  { index: 8, team: "red", action: "pick", phase: 1, label: "Red Pick 2 (R2)" },
  { index: 9, team: "blue", action: "pick", phase: 1, label: "Blue Pick 2 (B2)" },
  { index: 10, team: "blue", action: "pick", phase: 1, label: "Blue Pick 3 (B3)" },
  { index: 11, team: "red", action: "pick", phase: 2, label: "Red Pick 3 (R3)" },
  { index: 12, team: "red", action: "pick", phase: 2, label: "Red Pick 4 (R4)" },
  { index: 13, team: "blue", action: "pick", phase: 2, label: "Blue Pick 4 (B4)" },
  { index: 14, team: "blue", action: "pick", phase: 2, label: "Blue Pick 5 (B5)" },
  { index: 15, team: "red", action: "pick", phase: 2, label: "Red Pick 5 (R5)" },
];

/**
 * Peak Tournament 10-Ban:
 * 10 alternating bans (5 Blue, 5 Red) followed by snake pick order (B1, R1-2, B2-3, R3-4, B4-5, R5)
 */
export const PEAK_10BAN_STEPS: DraftStep[] = [
  { index: 0, team: "blue", action: "ban", phase: 1, label: "Blue Ban 1" },
  { index: 1, team: "red", action: "ban", phase: 1, label: "Red Ban 1" },
  { index: 2, team: "blue", action: "ban", phase: 1, label: "Blue Ban 2" },
  { index: 3, team: "red", action: "ban", phase: 1, label: "Red Ban 2" },
  { index: 4, team: "blue", action: "ban", phase: 1, label: "Blue Ban 3" },
  { index: 5, team: "red", action: "ban", phase: 1, label: "Red Ban 3" },
  { index: 6, team: "blue", action: "ban", phase: 1, label: "Blue Ban 4" },
  { index: 7, team: "red", action: "ban", phase: 1, label: "Red Ban 4" },
  { index: 8, team: "blue", action: "ban", phase: 1, label: "Blue Ban 5" },
  { index: 9, team: "red", action: "ban", phase: 1, label: "Red Ban 5" },
  { index: 10, team: "blue", action: "pick", phase: 1, label: "Blue Pick 1 (B1)" },
  { index: 11, team: "red", action: "pick", phase: 1, label: "Red Pick 1 (R1)" },
  { index: 12, team: "red", action: "pick", phase: 1, label: "Red Pick 2 (R2)" },
  { index: 13, team: "blue", action: "pick", phase: 1, label: "Blue Pick 2 (B2)" },
  { index: 14, team: "blue", action: "pick", phase: 1, label: "Blue Pick 3 (B3)" },
  { index: 15, team: "red", action: "pick", phase: 2, label: "Red Pick 3 (R3)" },
  { index: 16, team: "red", action: "pick", phase: 2, label: "Red Pick 4 (R4)" },
  { index: 17, team: "blue", action: "pick", phase: 2, label: "Blue Pick 4 (B4)" },
  { index: 18, team: "blue", action: "pick", phase: 2, label: "Blue Pick 5 (B5)" },
  { index: 19, team: "red", action: "pick", phase: 2, label: "Red Pick 5 (R5)" },
];

/**
 * Tournament BP & Global BP (KPL / HoK Invitational / World Cup):
 * Phase 1 Bans: B-R-B-R (4 bans)
 * Phase 1 Picks: B1 -> R1,R2 -> B2,B3 -> R3 (6 picks)
 * Phase 2 Bans: R-B-R-B (4 bans)
 * Phase 2 Picks: R4 -> B4,B5 -> R5 (4 picks)
 */
export const TOURNAMENT_BP_STEPS: DraftStep[] = [
  { index: 0, team: "blue", action: "ban", phase: 1, label: "Phase 1 · Blue Ban 1" },
  { index: 1, team: "red", action: "ban", phase: 1, label: "Phase 1 · Red Ban 1" },
  { index: 2, team: "blue", action: "ban", phase: 1, label: "Phase 1 · Blue Ban 2" },
  { index: 3, team: "red", action: "ban", phase: 1, label: "Phase 1 · Red Ban 2" },
  { index: 4, team: "blue", action: "pick", phase: 1, label: "Phase 1 · Blue Pick 1 (B1)" },
  { index: 5, team: "red", action: "pick", phase: 1, label: "Phase 1 · Red Pick 1 (R1)" },
  { index: 6, team: "red", action: "pick", phase: 1, label: "Phase 1 · Red Pick 2 (R2)" },
  { index: 7, team: "blue", action: "pick", phase: 1, label: "Phase 1 · Blue Pick 2 (B2)" },
  { index: 8, team: "blue", action: "pick", phase: 1, label: "Phase 1 · Blue Pick 3 (B3)" },
  { index: 9, team: "red", action: "pick", phase: 1, label: "Phase 1 · Red Pick 3 (R3)" },
  { index: 10, team: "red", action: "ban", phase: 2, label: "Phase 2 · Red Ban 3" },
  { index: 11, team: "blue", action: "ban", phase: 2, label: "Phase 2 · Blue Ban 3" },
  { index: 12, team: "red", action: "ban", phase: 2, label: "Phase 2 · Red Ban 4" },
  { index: 13, team: "blue", action: "ban", phase: 2, label: "Phase 2 · Blue Ban 4" },
  { index: 14, team: "red", action: "pick", phase: 2, label: "Phase 2 · Red Pick 4 (R4)" },
  { index: 15, team: "blue", action: "pick", phase: 2, label: "Phase 2 · Blue Pick 4 (B4)" },
  { index: 16, team: "blue", action: "pick", phase: 2, label: "Phase 2 · Blue Pick 5 (B5)" },
  { index: 17, team: "red", action: "pick", phase: 2, label: "Phase 2 · Red Pick 5 (R5)" },
];

export function getDraftSteps(mode: DraftMode): DraftStep[] {
  if (mode === "ranked-6ban") return RANKED_6BAN_STEPS;
  if (mode === "peak-10ban") return PEAK_10BAN_STEPS;
  return TOURNAMENT_BP_STEPS;
}

export function getMaxBansPerTeam(mode: DraftMode): number {
  if (mode === "ranked-6ban") return 3;
  if (mode === "peak-10ban") return 5;
  return 4;
}

export function getTotalBans(mode: DraftMode): number {
  return getMaxBansPerTeam(mode) * 2;
}

export function getModeDisplayName(mode: DraftMode): string {
  if (mode === "ranked-6ban") return "Ranked (6 Bans)";
  if (mode === "peak-10ban") return "Peak Tournament (10 Bans)";
  return "Custom / Tournament (8 Bans)";
}

export function getTeamKeyForSide(state: DraftState, side: TeamSide): TeamKey {
  if (side === "blue") return state.blueTeamKey;
  return state.blueTeamKey === "A" ? "B" : "A";
}

export function getTeamNameForKey(state: DraftState, key: TeamKey): string {
  return key === "A" ? state.teamAName : state.teamBName;
}

export function getSideTeamName(state: DraftState, side: TeamSide): string {
  return getTeamNameForKey(state, getTeamKeyForSide(state, side));
}

export function renameTeamForSide(
  state: DraftState,
  side: TeamSide,
  name: string
): DraftState {
  const key = getTeamKeyForSide(state, side);
  return key === "A"
    ? { ...state, teamAName: name }
    : { ...state, teamBName: name };
}

export function swapTeamSides(state: DraftState): DraftState {
  return {
    ...state,
    blueTeamKey: state.blueTeamKey === "A" ? "B" : "A",
  };
}

export function createInitialDraftState(
  mode: DraftMode = "tournament-bp",
  userSide: TeamSide | "both" = "blue",
  options?: {
    globalBpEnabled?: boolean;
    globalBpRule?: GlobalBpRule;
    maxGames?: number;
    teamAName?: string;
    teamBName?: string;
    blueTeamKey?: TeamKey;
  }
): DraftState {
  const maxGames = Math.max(1, Math.min(9, options?.maxGames ?? 5));
  return {
    mode,
    globalBpEnabled: options?.globalBpEnabled ?? false,
    globalBpRule: options?.globalBpRule ?? "per-team",
    userSide,
    teamAName: options?.teamAName ?? "Team Alpha",
    teamBName: options?.teamBName ?? "Team Omega",
    blueTeamKey: options?.blueTeamKey ?? "A",
    currentStepIndex: 0,
    blueBans: [],
    redBans: [],
    bluePicks: [],
    redPicks: [],
    gameNumber: 1,
    maxGames,
    seriesHistory: [],
  };
}

export function getCurrentStep(state: DraftState): DraftStep | null {
  const steps = getDraftSteps(state.mode);
  if (state.currentStepIndex >= steps.length) return null;
  return steps[state.currentStepIndex];
}

export function isDraftComplete(state: DraftState): boolean {
  return getCurrentStep(state) === null;
}

export function isUltimateBattle(state: DraftState): boolean {
  // Authentic KPL / HoK Global Esports rule: Game 7 of BO7 unlocks all heroes!
  return (
    state.globalBpEnabled && state.maxGames === 7 && state.gameNumber === 7
  );
}

export function getGlobalBpLockedHeroes(
  state: DraftState,
  side: TeamSide
): Set<string> {
  if (!state.globalBpEnabled || isUltimateBattle(state)) {
    return new Set();
  }
  const locked = new Set<string>();
  const targetTeamKey = getTeamKeyForSide(state, side);

  for (const record of state.seriesHistory) {
    if (state.globalBpRule === "both-teams") {
      for (const id of record.bluePicks) locked.add(id);
      for (const id of record.redPicks) locked.add(id);
    } else {
      // Follow the TEAM across Blue/Red side swaps!
      const picks =
        record.blueTeamKey === targetTeamKey
          ? record.bluePicks
          : record.redPicks;
      for (const id of picks) locked.add(id);
    }
  }
  return locked;
}

export function getUnavailableHeroes(state: DraftState): {
  banned: Set<string>;
  picked: Set<string>;
  globalLockedForCurrentTeam: Set<string>;
  blueGlobalLocked: Set<string>;
  redGlobalLocked: Set<string>;
} {
  const banned = new Set([...state.blueBans, ...state.redBans]);
  const picked = new Set([
    ...state.bluePicks.map((p) => p.heroId),
    ...state.redPicks.map((p) => p.heroId),
  ]);
  const blueGlobalLocked = getGlobalBpLockedHeroes(state, "blue");
  const redGlobalLocked = getGlobalBpLockedHeroes(state, "red");
  const step = getCurrentStep(state);

  // In Global BP, a team cannot PICK heroes they already played in earlier games,
  // though they can still BAN heroes the opponent hasn't used yet.
  const globalLockedForCurrentTeam =
    step && step.action === "pick"
      ? step.team === "blue"
        ? blueGlobalLocked
        : redGlobalLocked
      : new Set<string>();

  return {
    banned,
    picked,
    globalLockedForCurrentTeam,
    blueGlobalLocked,
    redGlobalLocked,
  };
}

export function isHeroSelectableForCurrentStep(
  state: DraftState,
  heroId: string
): { selectable: boolean; reason?: string } {
  const step = getCurrentStep(state);
  if (!step) return { selectable: false, reason: "Draft complete" };

  const { banned, picked, globalLockedForCurrentTeam } =
    getUnavailableHeroes(state);

  if (banned.has(heroId)) return { selectable: false, reason: "Banned" };
  if (picked.has(heroId)) return { selectable: false, reason: "Picked" };
  if (step.action === "pick" && globalLockedForCurrentTeam.has(heroId)) {
    return { selectable: false, reason: "Used in Global BP" };
  }
  return { selectable: true };
}

export function autoAssignLane(existingPicks: PickSlot[], heroId: string): Lane {
  const hero = getHeroById(heroId);
  const takenLanes = new Set(existingPicks.map((p) => p.assignedLane));
  if (!hero) {
    return LANES.find((l) => !takenLanes.has(l)) ?? "Clash";
  }
  if (!takenLanes.has(hero.primaryLane)) {
    return hero.primaryLane;
  }
  const openFlex = hero.lanes.find((l) => !takenLanes.has(l));
  if (openFlex) return openFlex;
  return LANES.find((l) => !takenLanes.has(l)) ?? hero.primaryLane;
}

export function applyDraftHeroSelection(
  state: DraftState,
  heroId: string
): DraftState {
  const step = getCurrentStep(state);
  if (!step) return state;

  const check = isHeroSelectableForCurrentStep(state, heroId);
  if (!check.selectable) return state;

  if (step.action === "ban") {
    return {
      ...state,
      currentStepIndex: state.currentStepIndex + 1,
      blueBans:
        step.team === "blue" ? [...state.blueBans, heroId] : state.blueBans,
      redBans:
        step.team === "red" ? [...state.redBans, heroId] : state.redBans,
    };
  }

  const targetPicks = step.team === "blue" ? state.bluePicks : state.redPicks;
  const assignedLane = autoAssignLane(targetPicks, heroId);
  const nextSlot: PickSlot = {
    heroId,
    assignedLane,
    stepIndex: step.index,
  };

  return {
    ...state,
    currentStepIndex: state.currentStepIndex + 1,
    bluePicks:
      step.team === "blue" ? [...state.bluePicks, nextSlot] : state.bluePicks,
    redPicks:
      step.team === "red" ? [...state.redPicks, nextSlot] : state.redPicks,
  };
}

export function undoLastDraftStep(state: DraftState): DraftState {
  if (state.currentStepIndex === 0) return state;
  const steps = getDraftSteps(state.mode);
  const prevStep = steps[state.currentStepIndex - 1];
  if (!prevStep) return state;

  if (prevStep.action === "ban") {
    return {
      ...state,
      currentStepIndex: state.currentStepIndex - 1,
      blueBans:
        prevStep.team === "blue"
          ? state.blueBans.slice(0, -1)
          : state.blueBans,
      redBans:
        prevStep.team === "red" ? state.redBans.slice(0, -1) : state.redBans,
    };
  }

  return {
    ...state,
    currentStepIndex: state.currentStepIndex - 1,
    bluePicks:
      prevStep.team === "blue"
        ? state.bluePicks.slice(0, -1)
        : state.bluePicks,
    redPicks:
      prevStep.team === "red" ? state.redPicks.slice(0, -1) : state.redPicks,
  };
}

export function reassignPickLane(
  state: DraftState,
  side: TeamSide,
  heroId: string,
  newLane: Lane
): DraftState {
  const picks = side === "blue" ? [...state.bluePicks] : [...state.redPicks];
  const idx = picks.findIndex((p) => p.heroId === heroId);
  if (idx === -1) return state;

  const oldLane = picks[idx].assignedLane;
  const swapIdx = picks.findIndex((p) => p.assignedLane === newLane);

  picks[idx] = { ...picks[idx], assignedLane: newLane };
  if (swapIdx !== -1 && swapIdx !== idx) {
    picks[swapIdx] = { ...picks[swapIdx], assignedLane: oldLane };
  }

  return side === "blue"
    ? { ...state, bluePicks: picks }
    : { ...state, redPicks: picks };
}

export function advanceGlobalBpGame(
  state: DraftState,
  winner?: TeamSide,
  autoSwapSides = false
): DraftState {
  if (!state.globalBpEnabled || state.gameNumber >= state.maxGames) return state;
  const nextGame = state.gameNumber + 1;
  const winnerTeamKey = winner ? getTeamKeyForSide(state, winner) : undefined;
  const record = {
    gameNumber: state.gameNumber,
    blueTeamKey: state.blueTeamKey,
    bluePicks: state.bluePicks.map((p) => p.heroId),
    redPicks: state.redPicks.map((p) => p.heroId),
    blueBans: [...state.blueBans],
    redBans: [...state.redBans],
    winner,
    winnerTeamKey,
  };
  return {
    ...state,
    blueTeamKey: autoSwapSides
      ? state.blueTeamKey === "A"
        ? "B"
        : "A"
      : state.blueTeamKey,
    currentStepIndex: 0,
    blueBans: [],
    redBans: [],
    bluePicks: [],
    redPicks: [],
    gameNumber: nextGame,
    seriesHistory: [...state.seriesHistory, record],
  };
}

export function setSeriesGameWinner(
  state: DraftState,
  gameNumber: number,
  winner: TeamSide
): DraftState {
  return {
    ...state,
    seriesHistory: state.seriesHistory.map((rec) => {
      if (rec.gameNumber !== gameNumber) return rec;
      const winnerTeamKey: TeamKey =
        winner === "blue"
          ? rec.blueTeamKey
          : rec.blueTeamKey === "A"
          ? "B"
          : "A";
      return { ...rec, winner, winnerTeamKey };
    }),
  };
}

export function resetCurrentGameDraft(state: DraftState): DraftState {
  return {
    ...state,
    currentStepIndex: 0,
    blueBans: [],
    redBans: [],
    bluePicks: [],
    redPicks: [],
  };
}

/**
 * 1-click Demo / Quick Autofill: fills all remaining bans & picks with realistic
 * lane-balanced S+/S Honor of Kings Global meta heroes while respecting all
 * existing bans, picks, and Global BP series lockouts.
 */
export function autoFillRemainingDraft(state: DraftState): DraftState {
  let next = state;
  let guard = 0;

  while (guard < 30) {
    const step = getCurrentStep(next);
    if (!step) break;
    guard++;

    const selectable = HEROES.filter(
      (h) => isHeroSelectableForCurrentStep(next, h.id).selectable
    );
    if (selectable.length === 0) break;

    let pool = selectable;

    if (step.action === "ban") {
      const topMeta = selectable.filter(
        (h) => h.tier === "S+" || h.tier === "S"
      );
      pool = topMeta.length > 0 ? topMeta : selectable;
    } else {
      const teamPicks = step.team === "blue" ? next.bluePicks : next.redPicks;
      const takenLanes = new Set(teamPicks.map((p) => p.assignedLane));
      const openLanes = LANES.filter((l) => !takenLanes.has(l));
      const targetLane =
        openLanes.length > 0
          ? openLanes[Math.floor(Math.random() * openLanes.length)]
          : undefined;

      if (targetLane) {
        const primaryMatches = selectable.filter(
          (h) =>
            h.primaryLane === targetLane &&
            (h.tier === "S+" || h.tier === "S")
        );
        const anyPrimary = selectable.filter(
          (h) => h.primaryLane === targetLane
        );
        const flexMatches = selectable.filter((h) =>
          h.lanes.includes(targetLane)
        );
        pool =
          primaryMatches.length > 0
            ? primaryMatches
            : anyPrimary.length > 0
            ? anyPrimary
            : flexMatches.length > 0
            ? flexMatches
            : selectable;
      }
    }

    const chosen = pool[Math.floor(Math.random() * pool.length)];
    if (!chosen) break;
    next = applyDraftHeroSelection(next, chosen.id);
  }

  return next;
}
