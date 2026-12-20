import {
  DraftComparison,
  DraftState,
  SavedAnalysisRecord,
  SavedDraftRecord,
  SavedMapRecord,
  TacticalMapState,
} from "@/lib/types";

const SAVED_DRAFTS_KEY = "hok-draft-studio:saved-drafts:v1";
const SAVED_MAPS_KEY = "hok-draft-studio:saved-maps:v1";
const SAVED_ANALYSES_KEY = "hok-draft-studio:saved-analyses:v1";
const AUTOSAVE_DRAFT_KEY = "hok-draft-studio:autosave-draft:v1";
const AUTOSAVE_MAP_KEY = "hok-draft-studio:autosave-map:v1";

function safeReadJson<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWriteJson(key: string, value: unknown): boolean {
  if (typeof window === "undefined") return false;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

// --- Auto-save active session ---
export function loadAutosavedDraft(): DraftState | null {
  const parsed = safeReadJson<DraftState | null>(AUTOSAVE_DRAFT_KEY, null);
  if (
    parsed &&
    typeof parsed === "object" &&
    Array.isArray(parsed.blueBans) &&
    Array.isArray(parsed.redBans) &&
    Array.isArray(parsed.bluePicks) &&
    Array.isArray(parsed.redPicks)
  ) {
    return parsed;
  }
  return null;
}

export function saveAutosavedDraft(state: DraftState): void {
  safeWriteJson(AUTOSAVE_DRAFT_KEY, state);
}

export function loadAutosavedMap(): TacticalMapState | null {
  const parsed = safeReadJson<TacticalMapState | null>(AUTOSAVE_MAP_KEY, null);
  if (
    parsed &&
    typeof parsed === "object" &&
    Array.isArray(parsed.tokens) &&
    Array.isArray(parsed.strokes)
  ) {
    return parsed;
  }
  return null;
}

export function saveAutosavedMap(state: TacticalMapState): void {
  safeWriteJson(AUTOSAVE_MAP_KEY, state);
}

// --- Named Saved Drafts ---
export function loadSavedDrafts(): SavedDraftRecord[] {
  const list = safeReadJson<SavedDraftRecord[]>(SAVED_DRAFTS_KEY, []);
  return Array.isArray(list) ? list : [];
}

export function persistSavedDrafts(records: SavedDraftRecord[]): boolean {
  return safeWriteJson(SAVED_DRAFTS_KEY, records);
}

export function createSavedDraftRecord(
  name: string,
  draftState: DraftState,
  mapState?: TacticalMapState
): SavedDraftRecord {
  return {
    id: `draft-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: name.trim() || "Untitled Draft",
    savedAt: new Date().toISOString(),
    draftState: JSON.parse(JSON.stringify(draftState)) as DraftState,
    mapState: mapState
      ? (JSON.parse(JSON.stringify(mapState)) as TacticalMapState)
      : undefined,
  };
}

// --- Named Saved Maps (Playbooks) ---
export function loadSavedMaps(): SavedMapRecord[] {
  const list = safeReadJson<SavedMapRecord[]>(SAVED_MAPS_KEY, []);
  return Array.isArray(list) ? list : [];
}

export function persistSavedMaps(records: SavedMapRecord[]): boolean {
  return safeWriteJson(SAVED_MAPS_KEY, records);
}

export function createSavedMapRecord(
  name: string,
  blueTeamName: string,
  redTeamName: string,
  mapState: TacticalMapState
): SavedMapRecord {
  return {
    id: `map-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: name.trim() || "Untitled Playbook",
    savedAt: new Date().toISOString(),
    blueTeamName,
    redTeamName,
    mapState: JSON.parse(JSON.stringify(mapState)) as TacticalMapState,
  };
}

// --- Named Saved Comp & Matchup Results ---
export function loadSavedAnalyses(): SavedAnalysisRecord[] {
  const list = safeReadJson<SavedAnalysisRecord[]>(SAVED_ANALYSES_KEY, []);
  return Array.isArray(list) ? list : [];
}

export function persistSavedAnalyses(records: SavedAnalysisRecord[]): boolean {
  return safeWriteJson(SAVED_ANALYSES_KEY, records);
}

export function createSavedAnalysisRecord(
  name: string,
  blueTeamName: string,
  redTeamName: string,
  draftState: DraftState,
  comparison: DraftComparison
): SavedAnalysisRecord {
  return {
    id: `analysis-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: name.trim() || `${blueTeamName} vs ${redTeamName} Analysis`,
    savedAt: new Date().toISOString(),
    blueTeamName,
    redTeamName,
    blueWinProb: comparison.blueWinProb,
    blueScore: comparison.blue.overallScore,
    redScore: comparison.red.overallScore,
    blueArchetype: comparison.blue.archetypeLabel,
    redArchetype: comparison.red.archetypeLabel,
    headline: comparison.headline
      .replace("Blue Side", blueTeamName)
      .replace("Red Side", redTeamName),
    keyBattleground: comparison.keyBattleground,
    draftState: JSON.parse(JSON.stringify(draftState)) as DraftState,
  };
}

// --- JSON Backup Export / Import (Shareable with teammates) ---
export interface SaveLibraryBackup {
  version: 1;
  exportedAt: string;
  drafts: SavedDraftRecord[];
  maps: SavedMapRecord[];
  analyses?: SavedAnalysisRecord[];
}

export function downloadSaveLibraryJson(
  drafts: SavedDraftRecord[],
  maps: SavedMapRecord[],
  analyses: SavedAnalysisRecord[] = []
): void {
  const payload: SaveLibraryBackup = {
    version: 1,
    exportedAt: new Date().toISOString(),
    drafts,
    maps,
    analyses,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `hok-draft-studio-saves-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export function parseSaveLibraryJson(raw: string): {
  drafts: SavedDraftRecord[];
  maps: SavedMapRecord[];
  analyses: SavedAnalysisRecord[];
} | null {
  try {
    const parsed = JSON.parse(raw) as Partial<SaveLibraryBackup>;
    if (!parsed || typeof parsed !== "object") return null;
    const drafts = Array.isArray(parsed.drafts)
      ? parsed.drafts.filter(
          (d) => d && typeof d.id === "string" && d.draftState
        )
      : [];
    const maps = Array.isArray(parsed.maps)
      ? parsed.maps.filter(
          (m) => m && typeof m.id === "string" && m.mapState
        )
      : [];
    const analyses = Array.isArray(parsed.analyses)
      ? parsed.analyses.filter(
          (a) => a && typeof a.id === "string" && a.draftState
        )
      : [];
    if (drafts.length === 0 && maps.length === 0 && analyses.length === 0) {
      return null;
    }
    return { drafts, maps, analyses };
  } catch {
    return null;
  }
}
