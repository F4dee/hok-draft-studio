import rawDataset from "@/data/hok-global-meta.json";
import { Hero, Lane, MetaDataset } from "@/lib/types";

export const META_DATASET: MetaDataset = rawDataset as MetaDataset;
export const HEROES: Hero[] = META_DATASET.heroes;

export const HERO_MAP: Record<string, Hero> = Object.fromEntries(
  HEROES.map((hero) => [hero.id, hero])
);

export const LANES: Lane[] = ["Clash", "Jungle", "Mid", "Farm", "Roam"];

export const LANE_LABELS: Record<Lane, string> = {
  Clash: "Clash Lane",
  Jungle: "Jungler",
  Mid: "Mid Lane",
  Farm: "Farm Lane",
  Roam: "Roamer",
};

export const LANE_SHORT: Record<Lane, string> = {
  Clash: "CLASH",
  Jungle: "JGL",
  Mid: "MID",
  Farm: "FARM",
  Roam: "ROAM",
};

export function getHeroById(id: string | undefined): Hero | undefined {
  if (!id) return undefined;
  return HERO_MAP[id];
}

export function getHeroesByLane(lane: Lane | "All"): Hero[] {
  if (lane === "All") return HEROES;
  return HEROES.filter((h) => h.lanes.includes(lane));
}

export function getTierBaseScore(tier: Hero["tier"]): number {
  switch (tier) {
    case "S+":
      return 64;
    case "S":
      return 58;
    case "A":
      return 51;
    case "B":
      return 45;
  }
}

export function getHeroInitials(name: string): string {
  const parts = name
    .replace(/[^a-zA-Z0-9\s]/g, "")
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}
