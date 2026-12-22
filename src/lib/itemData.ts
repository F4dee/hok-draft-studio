import rawItems from "@/data/hok-global-items.json";
import { GameItem, ItemCategory, ItemsDataset } from "@/lib/types";

export const ITEMS_DATASET: ItemsDataset = rawItems as ItemsDataset;
export const ITEMS: GameItem[] = ITEMS_DATASET.items;

export const ITEM_CATEGORIES: ItemCategory[] = [
  "Physical",
  "Magical",
  "Defense",
  "Movement",
  "Jungle",
  "Roam",
  "Seasonal",
];

const ITEM_BY_ID = new Map<string, GameItem>();
const ITEM_BY_NAME = new Map<string, GameItem>();

for (const item of ITEMS) {
  ITEM_BY_ID.set(item.id, item);
  ITEM_BY_NAME.set(item.name.toLowerCase(), item);
  if (item.aliases) {
    for (const alias of item.aliases) {
      ITEM_BY_NAME.set(alias.toLowerCase(), item);
    }
  }
}

export function getItemById(id: string | undefined): GameItem | undefined {
  if (!id) return undefined;
  return ITEM_BY_ID.get(id);
}

export function getItemByName(name: string | undefined): GameItem | undefined {
  if (!name) return undefined;
  return ITEM_BY_NAME.get(name.trim().toLowerCase());
}
