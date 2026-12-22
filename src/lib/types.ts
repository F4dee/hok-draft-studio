export type Lane = "Clash" | "Jungle" | "Mid" | "Farm" | "Roam";

export type HeroClass =
  | "Tank"
  | "Fighter"
  | "Assassin"
  | "Mage"
  | "Marksman"
  | "Support";

export type MetaTier = "S+" | "S" | "A" | "B";

export type DamageType = "Physical" | "Magical" | "True" | "Mixed";

export type CompArchetype =
  | "Teamfight"
  | "Dive"
  | "Poke"
  | "Protect-Carry"
  | "Pick-off"
  | "Split-Push"
  | "Anti-Tank"
  | "Anti-Dive"
  | "Global-Macro"
  | "Snowball"
  | "Sustain"
  | "Shield-Heavy";

export interface HeroRelation {
  heroId: string;
  weight: number; // 1 to 10
  reason: string;
}

export interface HeroRatings {
  engage: number; // 1-10
  peel: number; // 1-10
  burst: number; // 1-10
  sustainedDps: number; // 1-10
  cc: number; // 1-10
  mobility: number; // 1-10
  durability: number; // 1-10
  waveClear: number; // 1-10
  objective: number; // 1-10
}

export interface PowerSpikes {
  early: number; // 1-10 (0-4 min)
  mid: number; // 1-10 (4-10 min)
  late: number; // 1-10 (10+ min)
}

export interface BuildHints {
  coreItems: string[];
  situationalTip: string;
  arcanaHint: string;
  commonSpell: string;
}

export type ItemCategory =
  | "Physical"
  | "Magical"
  | "Defense"
  | "Movement"
  | "Jungle"
  | "Roam"
  | "Seasonal";

export interface GameItem {
  id: string;
  name: string;
  category: ItemCategory;
  cost: number;
  stats: string;
  passive: string;
  counterTag: string;
  aliases?: string[];
  imageUrl: string;
}

export interface ItemsDataset {
  patchVersion: string;
  totalItems: number;
  items: GameItem[];
}

export interface Hero {
  id: string;
  name: string;
  title: string;
  primaryLane: Lane;
  lanes: Lane[];
  heroClass: HeroClass;
  tier: MetaTier;
  damageType: DamageType;
  accentColor: string;
  imageUrl?: string;
  hasHealing?: boolean;
  hasShields?: boolean;
  powerSpikes: PowerSpikes;
  ratings: HeroRatings;
  archetypes: CompArchetype[];
  synergies: HeroRelation[];
  counters: HeroRelation[]; // heroes THIS hero counters
  buildHints: BuildHints;
}

export interface MetaDataset {
  patchVersion: string;
  region: string;
  lastUpdated: string;
  notes: string;
  heroes: Hero[];
}

export type TeamSide = "blue" | "red";
export type TeamKey = "A" | "B";
export type DraftActionType = "ban" | "pick";

export type DraftMode = "ranked-6ban" | "peak-10ban" | "tournament-bp";

export type GlobalBpRule = "per-team" | "both-teams";

export interface DraftStep {
  index: number;
  team: TeamSide;
  action: DraftActionType;
  phase: 1 | 2;
  label: string; // e.g., "B-Ban 1", "B1", "R1"
}

export interface PickSlot {
  heroId: string;
  assignedLane: Lane;
  stepIndex: number;
}

export interface SeriesGameRecord {
  gameNumber: number;
  blueTeamKey: TeamKey;
  bluePicks: string[];
  redPicks: string[];
  blueBans: string[];
  redBans: string[];
  winner?: TeamSide;
  winnerTeamKey?: TeamKey;
}

export interface DraftState {
  mode: DraftMode;
  globalBpEnabled: boolean;
  globalBpRule: GlobalBpRule;
  userSide: TeamSide | "both";
  teamAName: string;
  teamBName: string;
  blueTeamKey: TeamKey;
  currentStepIndex: number;
  blueBans: string[];
  redBans: string[];
  bluePicks: PickSlot[];
  redPicks: PickSlot[];
  gameNumber: number; // 1..maxGames
  maxGames: number; // 1..9 (BO2, BO3, BO5, BO7, custom)
  seriesHistory: SeriesGameRecord[];
}

export type MasteryLevel = "main" | "comfort" | "pocket";

export interface SquadPlayer {
  id: string;
  name: string;
  lane: Lane;
  heroes: {
    heroId: string;
    mastery: MasteryLevel;
  }[];
}

export interface SquadProfile {
  id: string;
  name: string;
  description: string;
  players: SquadPlayer[];
}

export interface RecommendationReason {
  type: "synergy" | "counter" | "comp" | "meta" | "squad" | "deny" | "flex";
  label: string;
  delta: number;
}

export interface CoachRecommendation {
  hero: Hero;
  score: number; // 0-100
  action: DraftActionType;
  suggestedLane: Lane;
  reasons: RecommendationReason[];
  squadPlayer?: {
    playerName: string;
    mastery: MasteryLevel;
  };
}

export interface CounterItemAlert {
  id: string;
  category: string;
  reason: string;
  itemNames: string[];
  targetHeroIds: string[];
}

export interface ActiveTeamSynergy {
  heroAId: string;
  heroBId: string;
  weight: number;
  reason: string;
}

export interface CrossTeamCounter {
  attackerSide: TeamSide;
  attackerId: string;
  targetId: string;
  weight: number;
  reason: string;
}

export interface TeamAnalysis {
  side: TeamSide;
  overallScore: number; // 0-100
  archetypeLabel: string;
  archetypeTags: string[];
  ratings: HeroRatings;
  powerSpikes: PowerSpikes;
  damageSplit: {
    physical: number; // percentage 0-100
    magical: number;
    trueDamage: number;
  };
  filledLanes: Lane[];
  missingLanes: Lane[];
  strengths: string[];
  weaknesses: string[];
  winConditions: string[];
  itemizationAlerts: string[];
  counterItems: CounterItemAlert[];
  activeSynergies: ActiveTeamSynergy[];
}

export interface LaneMatchup {
  lane: Lane;
  blueHero?: Hero;
  redHero?: Hero;
  advantage: "blue" | "red" | "even" | "pending";
  scoreDelta: number;
  tip: string;
}

export interface DraftComparison {
  blue: TeamAnalysis;
  red: TeamAnalysis;
  laneMatchups: LaneMatchup[];
  crossCounters: CrossTeamCounter[];
  blueWinProb: number; // 0-100 estimated draft edge
  headline: string;
  keyBattleground: string;
}

export interface CoachBriefing {
  mode: "local" | "llm";
  providerLabel: string;
  summary: string;
  immediatePriority: string;
  tacticalBullets: string[];
  warnings: string[];
  gameplan?: {
    earlyGame: string;
    midGame: string;
    lateGame: string;
    teamfightFocus: string;
  };
}

export interface LLMSettings {
  provider: "local" | "gemini" | "openai";
  apiKey: string;
  model: string;
}

export type MapPresetId =
  | "level-1"
  | "gank-2m"
  | "tyrant-4m"
  | "overlord-10m"
  | "split-131"
  | "highground";

export type MapDrawColor =
  | "#60a5fa"
  | "#fb7185"
  | "#facc15"
  | "#34d399"
  | "#ffffff";

export type MapPingType = "engage" | "vision" | "danger";

export interface MapToken {
  id: string;
  side: TeamSide;
  lane: Lane;
  heroId?: string;
  x: number;
  y: number;
}

export interface MapDrawStroke {
  id: string;
  type: "arrow" | "pen" | "zone" | "ping";
  color: MapDrawColor;
  points: { x: number; y: number }[];
  pingType?: MapPingType;
}

export interface MapCheckpoint {
  id: string;
  time: string; // HoK match clock e.g. "0:30", "2:00", "4:00", "10:00"
  title: string; // e.g. "Wave Prep & Vision"
  nextMove: string; // Coaching callout for what to do next
  tokens: MapToken[];
  strokes: MapDrawStroke[];
}

export interface TacticalMapState {
  preset: MapPresetId;
  tokens: MapToken[];
  strokes: MapDrawStroke[];
  coachNote: string;
  showLabels: boolean;
  showGrid: boolean;
  showNextPaths?: boolean;
  checkpoints?: MapCheckpoint[];
  activeCheckpointIndex?: number;
}

export interface SavedDraftRecord {
  id: string;
  name: string;
  savedAt: string; // ISO timestamp
  draftState: DraftState;
  mapState?: TacticalMapState;
}

export interface SavedMapRecord {
  id: string;
  name: string;
  savedAt: string; // ISO timestamp
  blueTeamName: string;
  redTeamName: string;
  mapState: TacticalMapState;
}

export interface SavedAnalysisRecord {
  id: string;
  name: string;
  savedAt: string; // ISO timestamp
  blueTeamName: string;
  redTeamName: string;
  blueWinProb: number;
  blueScore: number;
  redScore: number;
  blueArchetype: string;
  redArchetype: string;
  headline: string;
  keyBattleground: string;
  draftState: DraftState;
}
