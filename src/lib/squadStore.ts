import { MasteryLevel, SquadProfile } from "@/lib/types";

const SQUAD_STORAGE_KEY = "hok-draft-coach:squads:v1";
const ACTIVE_SQUAD_KEY = "hok-draft-coach:active-squad:v1";

export const DEFAULT_SQUAD_PROFILES: SquadProfile[] = [
  {
    id: "soloq-climb",
    name: "My SoloQ Climb Pool",
    description:
      "Balanced Global Ranked carry & flex pool tailored for Peak & Grandmaster climbing.",
    players: [
      {
        id: "p-clash",
        name: "You (Clash Flex)",
        lane: "Clash",
        heroes: [
          { heroId: "allain", mastery: "main" },
          { heroId: "biron", mastery: "comfort" },
          { heroId: "lu-bu", mastery: "comfort" },
          { heroId: "heino", mastery: "pocket" },
        ],
      },
      {
        id: "p-jungle",
        name: "You (Jungle)",
        lane: "Jungle",
        heroes: [
          { heroId: "lam", mastery: "main" },
          { heroId: "augran", mastery: "main" },
          { heroId: "musashi", mastery: "comfort" },
          { heroId: "kaizer", mastery: "pocket" },
        ],
      },
      {
        id: "p-mid",
        name: "You (Mid)",
        lane: "Mid",
        heroes: [
          { heroId: "princess-frost", mastery: "main" },
          { heroId: "lady-zhen", mastery: "main" },
          { heroId: "mai-shiranui", mastery: "comfort" },
          { heroId: "heino", mastery: "comfort" },
        ],
      },
      {
        id: "p-farm",
        name: "You (Farm)",
        lane: "Farm",
        heroes: [
          { heroId: "loong", mastery: "main" },
          { heroId: "marco-polo", mastery: "main" },
          { heroId: "lady-sun", mastery: "comfort" },
          { heroId: "consort-yu", mastery: "pocket" },
        ],
      },
      {
        id: "p-roam",
        name: "You (Roam)",
        lane: "Roam",
        heroes: [
          { heroId: "dolia", mastery: "main" },
          { heroId: "zhang-fei", mastery: "main" },
          { heroId: "donghuang", mastery: "comfort" },
          { heroId: "zhuangzi", mastery: "pocket" },
        ],
      },
    ],
  },
  {
    id: "five-stack-tourney",
    name: "5-Stack Tournament Roster",
    description:
      "Sample 5-player Global BP squad with specialized signature heroes for BO5/BO7 scrims.",
    players: [
      {
        id: "t-clash",
        name: "Kael (Clash)",
        lane: "Clash",
        heroes: [
          { heroId: "mayene", mastery: "main" },
          { heroId: "allain", mastery: "main" },
          { heroId: "fuzi", mastery: "comfort" },
          { heroId: "lian-po", mastery: "comfort" },
          { heroId: "dun", mastery: "pocket" },
        ],
      },
      {
        id: "t-jungle",
        name: "Ren (Jungle)",
        lane: "Jungle",
        heroes: [
          { heroId: "jing", mastery: "main" },
          { heroId: "lam", mastery: "main" },
          { heroId: "pei", mastery: "comfort" },
          { heroId: "augran", mastery: "comfort" },
          { heroId: "luna", mastery: "pocket" },
        ],
      },
      {
        id: "t-mid",
        name: "Sora (Mid)",
        lane: "Mid",
        heroes: [
          { heroId: "mai-shiranui", mastery: "main" },
          { heroId: "yuhuan", mastery: "main" },
          { heroId: "yixing", mastery: "comfort" },
          { heroId: "princess-frost", mastery: "comfort" },
          { heroId: "shi", mastery: "pocket" },
        ],
      },
      {
        id: "t-farm",
        name: "Vex (Farm)",
        lane: "Farm",
        heroes: [
          { heroId: "arli", mastery: "main" },
          { heroId: "loong", mastery: "main" },
          { heroId: "lady-sun", mastery: "comfort" },
          { heroId: "marco-polo", mastery: "comfort" },
          { heroId: "di-renjie", mastery: "pocket" },
        ],
      },
      {
        id: "t-roam",
        name: "Mina (Roam)",
        lane: "Roam",
        heroes: [
          { heroId: "da-qiao", mastery: "main" },
          { heroId: "dolia", mastery: "main" },
          { heroId: "sun-bin", mastery: "comfort" },
          { heroId: "zhang-fei", mastery: "comfort" },
          { heroId: "sakeer", mastery: "pocket" },
        ],
      },
    ],
  },
];

export function loadSquadProfiles(): SquadProfile[] {
  if (typeof window === "undefined") return DEFAULT_SQUAD_PROFILES;
  try {
    const raw = window.localStorage.getItem(SQUAD_STORAGE_KEY);
    if (!raw) return DEFAULT_SQUAD_PROFILES;
    const parsed = JSON.parse(raw) as SquadProfile[];
    if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    return DEFAULT_SQUAD_PROFILES;
  } catch {
    return DEFAULT_SQUAD_PROFILES;
  }
}

export function saveSquadProfiles(profiles: SquadProfile[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(SQUAD_STORAGE_KEY, JSON.stringify(profiles));
  } catch {
    // ignore storage quota errors
  }
}

export function loadActiveSquadId(): string {
  if (typeof window === "undefined") return DEFAULT_SQUAD_PROFILES[0].id;
  try {
    return (
      window.localStorage.getItem(ACTIVE_SQUAD_KEY) ??
      DEFAULT_SQUAD_PROFILES[0].id
    );
  } catch {
    return DEFAULT_SQUAD_PROFILES[0].id;
  }
}

export function saveActiveSquadId(id: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(ACTIVE_SQUAD_KEY, id);
  } catch {
    // ignore
  }
}

export function findSquadHeroMatch(
  profile: SquadProfile | undefined,
  heroId: string
): { playerName: string; mastery: MasteryLevel; lane: string } | undefined {
  if (!profile) return undefined;
  let best:
    | { playerName: string; mastery: MasteryLevel; lane: string; rank: number }
    | undefined;
  const rankMap: Record<MasteryLevel, number> = {
    main: 3,
    comfort: 2,
    pocket: 1,
  };
  for (const player of profile.players) {
    const entry = player.heroes.find((h) => h.heroId === heroId);
    if (entry) {
      const rank = rankMap[entry.mastery];
      if (!best || rank > best.rank) {
        best = {
          playerName: player.name,
          mastery: entry.mastery,
          lane: player.lane,
          rank,
        };
      }
    }
  }
  return best
    ? { playerName: best.playerName, mastery: best.mastery, lane: best.lane }
    : undefined;
}
