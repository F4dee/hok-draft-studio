"use client";

import React, { useMemo, useState } from "react";
import {
  BookOpen,
  Coins,
  Package,
  Search,
  Shield,
  Sparkles,
  Swords,
  Users,
} from "lucide-react";
import { GameItem, Hero, ItemCategory, Lane, MetaTier } from "@/lib/types";
import {
  getHeroById,
  HEROES,
  LANES,
  LANE_SHORT,
  META_DATASET,
} from "@/lib/heroData";
import { ITEM_CATEGORIES, ITEMS, getItemByName } from "@/lib/itemData";
import { HeroAvatar, LaneIcon, TierBadge } from "@/components/HeroAvatar";
import { ItemChip, ItemIcon } from "@/components/ItemIcon";

type ExplorerSubTab = "heroes" | "items";

const COUNTER_EFFECT_CHIPS = [
  { id: "all", label: "All Effects" },
  { id: "anti-heal", label: "Anti-Heal" },
  { id: "anti-tank", label: "Anti-Tank" },
  { id: "anti-burst", label: "Anti-Burst" },
  { id: "anti-cc", label: "Anti-CC" },
  { id: "anti-stealth", label: "Anti-Stealth" },
  { id: "shield", label: "Shield" },
] as const;

const CATEGORY_BAR: Record<ItemCategory, string> = {
  Physical: "from-orange-500/85 via-amber-400/40 to-transparent",
  Magical: "from-sky-400/85 via-purple-400/40 to-transparent",
  Defense: "from-emerald-400/85 via-teal-400/40 to-transparent",
  Movement: "from-amber-300/85 via-gold-400/40 to-transparent",
  Jungle: "from-purple-400/85 via-fuchsia-400/40 to-transparent",
  Roam: "from-gold-400/90 via-amber-400/40 to-transparent",
  Seasonal: "from-fuchsia-400/90 via-violet-400/45 to-transparent",
};

const CATEGORY_BADGE: Record<ItemCategory, string> = {
  Physical: "bg-orange-500/15 text-orange-300 border-orange-500/40",
  Magical: "bg-sky-500/15 text-sky-300 border-sky-500/40",
  Defense: "bg-emerald-500/15 text-emerald-300 border-emerald-500/40",
  Movement: "bg-amber-500/15 text-amber-300 border-amber-500/40",
  Jungle: "bg-purple-500/15 text-purple-300 border-purple-500/40",
  Roam: "bg-gold-500/15 text-gold-300 border-gold-400/40",
  Seasonal: "bg-fuchsia-500/15 text-fuchsia-300 border-fuchsia-400/40",
};

function CounterSeverityBadge({ weight }: { weight: number }) {
  if (weight >= 9) {
    return (
      <span className="text-[9px] font-black uppercase px-1.5 py-0.5 rounded bg-rose-500/20 border border-rose-400/40 text-rose-300 shrink-0">
        Hard
      </span>
    );
  }
  if (weight >= 8) {
    return (
      <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-amber-500/15 border border-amber-400/40 text-amber-300 shrink-0">
        Strong
      </span>
    );
  }
  return (
    <span className="text-[9px] font-semibold uppercase px-1.5 py-0.5 rounded bg-slate-700/60 border border-slate-600/50 text-slate-300 shrink-0">
      Edge
    </span>
  );
}

export function MetaExplorer() {
  const [subTab, setSubTab] = useState<ExplorerSubTab>("heroes");

  // Hero explorer state
  const [search, setSearch] = useState("");
  const [laneFilter, setLaneFilter] = useState<Lane | "All">("All");
  const [tierFilter, setTierFilter] = useState<MetaTier | "All">("All");
  const [activeHeroId, setActiveHeroId] = useState<string>(HEROES[0].id);

  // Item explorer state
  const [itemSearch, setItemSearch] = useState("");
  const [itemCategory, setItemCategory] = useState<ItemCategory | "All">("All");
  const [effectFilter, setEffectFilter] = useState<string>("all");
  const [activeItemId, setActiveItemId] = useState<string>(ITEMS[0].id);

  const filteredHeroes = useMemo(() => {
    const q = search.trim().toLowerCase();
    const tierRank: Record<MetaTier, number> = { "S+": 4, S: 3, A: 2, B: 1 };
    return HEROES.filter((h) => {
      if (laneFilter !== "All" && !h.lanes.includes(laneFilter)) return false;
      if (tierFilter !== "All" && h.tier !== tierFilter) return false;
      if (q) {
        const hay = `${h.name} ${h.title} ${h.heroClass} ${h.archetypes.join(
          " "
        )}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    }).sort(
      (a, b) =>
        tierRank[b.tier] - tierRank[a.tier] || a.name.localeCompare(b.name)
    );
  }, [search, laneFilter, tierFilter]);

  const activeHero: Hero =
    HEROES.find((h) => h.id === activeHeroId) ?? HEROES[0];

  // Reverse lookup: ALL heroes that counter activeHero
  const counteredBy = useMemo(() => {
    return HEROES.filter((h) =>
      h.counters.some((c) => c.heroId === activeHero.id)
    )
      .map((h) => ({
        hero: h,
        rel: h.counters.find((c) => c.heroId === activeHero.id)!,
      }))
      .sort(
        (a, b) =>
          b.rel.weight - a.rel.weight || a.hero.name.localeCompare(b.hero.name)
      );
  }, [activeHero]);

  const filteredItems = useMemo(() => {
    const q = itemSearch.trim().toLowerCase();
    return ITEMS.filter((it) => {
      if (itemCategory !== "All" && it.category !== itemCategory) return false;
      if (effectFilter !== "all") {
        const blob = `${it.counterTag} ${it.passive} ${it.stats}`.toLowerCase();
        if (effectFilter === "anti-heal" && !blob.includes("anti-heal") && !blob.includes("heavy wound")) return false;
        if (effectFilter === "anti-tank" && !blob.includes("anti-tank") && !blob.includes("pierce") && !blob.includes("current hp")) return false;
        if (effectFilter === "anti-burst" && !blob.includes("anti-burst") && !blob.includes("invulnerable") && !blob.includes("invincibility") && !blob.includes("damage reduction")) return false;
        if (effectFilter === "anti-cc" && !blob.includes("anti-cc") && !blob.includes("cleanse") && !blob.includes("resistance")) return false;
        if (effectFilter === "anti-stealth" && !blob.includes("stealth") && !blob.includes("reveal")) return false;
        if (effectFilter === "shield" && !blob.includes("shield")) return false;
      }
      if (q) {
        const hay = `${it.name} ${it.category} ${it.stats} ${it.passive} ${it.counterTag}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [itemSearch, itemCategory, effectFilter]);

  const activeItem: GameItem =
    ITEMS.find((it) => it.id === activeItemId) ?? ITEMS[0];

  // Heroes that list activeItem as a Core Item
  const heroesBuildingActiveItem = useMemo(() => {
    return HEROES.filter((h) =>
      h.buildHints.coreItems.some(
        (ci) => getItemByName(ci)?.id === activeItem.id
      )
    );
  }, [activeItem]);

  const handleOpenItem = (item: GameItem) => {
    setActiveItemId(item.id);
    setSubTab("items");
  };

  const handleOpenHero = (heroId: string) => {
    setActiveHeroId(heroId);
    setSubTab("heroes");
  };

  return (
    <div className="space-y-4">
      {/* Dataset Patch Header + Heroes/Items Sub-Tabs */}
      <div className="glass-panel rounded-2xl p-4 gold-border flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <BookOpen className="w-4 h-4 text-gold-400" />
            <h2 className="text-sm sm:text-base font-extrabold text-white">
              Honor of Kings (Global) Meta, Counters & Items Guide
            </h2>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Patch{" "}
            <span className="text-gold-300 font-bold">
              {META_DATASET.patchVersion}
            </span>{" "}
            · {HEROES.length} Global heroes · {ITEMS.length} official items with
            icons
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Sub-Tab Toggle */}
          <div className="inline-flex items-center bg-obsidian-950/90 border border-slate-800 rounded-xl p-1">
            <button
              type="button"
              onClick={() => setSubTab("heroes")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-extrabold transition-colors ${
                subTab === "heroes"
                  ? "bg-gold-500 text-obsidian-950 shadow"
                  : "text-slate-300 hover:text-white"
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>Heroes & Counters ({HEROES.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setSubTab("items")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-extrabold transition-colors ${
                subTab === "items"
                  ? "bg-gold-500 text-obsidian-950 shadow"
                  : "text-slate-300 hover:text-white"
              }`}
            >
              <Package className="w-3.5 h-3.5" />
              <span>All Items ({ITEMS.length})</span>
            </button>
          </div>

          <div className="relative sm:w-56">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              name="metaGuideSearch"
              aria-label="Search heroes or items"
              value={subTab === "heroes" ? search : itemSearch}
              onChange={(e) =>
                subTab === "heroes"
                  ? setSearch(e.target.value)
                  : setItemSearch(e.target.value)
              }
              placeholder={
                subTab === "heroes"
                  ? "Filter hero or archetype..."
                  : "Search item, anti-heal, pierce..."
              }
              className="w-full bg-obsidian-950 border border-slate-700 rounded-xl pl-9 pr-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-gold-400"
            />
          </div>
        </div>
      </div>

      {/* ==================== SUB-TAB 1: HEROES & COUNTERS ==================== */}
      {subTab === "heroes" && (
        <>
          {/* Hero Filters */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar max-w-full">
              <button
                type="button"
                onClick={() => setLaneFilter("All")}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold shrink-0 ${
                  laneFilter === "All"
                    ? "bg-gold-500 text-obsidian-950"
                    : "bg-obsidian-900 text-slate-300"
                }`}
              >
                All Lanes
              </button>
              {LANES.map((l) => (
                <button
                  key={l}
                  type="button"
                  onClick={() => setLaneFilter(l)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold shrink-0 ${
                    laneFilter === l
                      ? "bg-gold-500 text-obsidian-950"
                      : "bg-obsidian-900 text-slate-300"
                  }`}
                >
                  <LaneIcon lane={l} className="w-3.5 h-3.5" />
                  {LANE_SHORT[l]}
                </button>
              ))}
            </div>

            <div className="flex items-center flex-wrap gap-2">
              <div className="flex items-center gap-1">
                {(["All", "S+", "S", "A", "B"] as const).map((tier) => (
                  <button
                    key={tier}
                    type="button"
                    onClick={() => setTierFilter(tier)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold border ${
                      tierFilter === tier
                        ? "bg-gold-500/20 border-gold-400 text-gold-300"
                        : "bg-obsidian-900 border-slate-800 text-slate-400"
                    }`}
                  >
                    {tier}
                  </button>
                ))}
              </div>

              <div className="hidden xl:flex items-center gap-2.5 text-[10px] text-slate-400 bg-obsidian-950/75 border border-slate-800/80 rounded-lg px-2.5 py-1">
                <span className="inline-flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-[#f97316]" />
                  Physical
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-[#38bdf8]" />
                  Magical
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-[#facc15]" />
                  True
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-[#c084fc]" />
                  Mixed
                </span>
              </div>
            </div>
          </div>

          {/* Split Roster + Hero Detail Inspector */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            <div className="lg:col-span-6 glass-panel rounded-2xl p-3">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-[280px] lg:max-h-[680px] overflow-y-auto pr-1">
                {filteredHeroes.map((hero) => (
                  <button
                    key={hero.id}
                    type="button"
                    onClick={() => setActiveHeroId(hero.id)}
                    className={`p-2 rounded-xl border text-left flex items-center gap-2 transition-all ${
                      activeHero.id === hero.id
                        ? "bg-gold-500/15 border-gold-400 shadow-gold-glow"
                        : "bg-obsidian-950/70 border-slate-800 hover:border-slate-600"
                    }`}
                  >
                    <HeroAvatar hero={hero} size="sm" />
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-white truncate">
                        {hero.name}
                      </div>
                      <div className="flex items-center gap-1 mt-0.5">
                        <TierBadge tier={hero.tier} />
                        <span className="text-[10px] text-slate-400 truncate">
                          {hero.lanes.map((l) => LANE_SHORT[l]).join("/")}
                        </span>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Hero Deep Dossier */}
            <div className="lg:col-span-6 glass-panel rounded-2xl overflow-hidden">
              {/* Hero Accent Banner */}
              <div
                style={{
                  background: `radial-gradient(circle at 12% 20%, ${activeHero.accentColor}2e 0%, rgba(8, 13, 27, 0.96) 65%)`,
                }}
                className="p-4 border-b border-slate-800/80 flex items-start gap-3.5"
              >
                <HeroAvatar hero={activeHero} size="lg" showTier />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-base sm:text-lg font-black text-white">
                      {activeHero.name}
                    </h3>
                    <TierBadge tier={activeHero.tier} />
                  </div>
                  <p className="text-xs text-gold-300 font-semibold">
                    {activeHero.title}
                  </p>
                  <div className="flex flex-wrap gap-1 mt-1.5">
                    <span className="text-[10px] px-2 py-0.5 rounded-md bg-obsidian-800/90 border border-slate-700/70 text-slate-100 font-bold">
                      {activeHero.lanes.join(" / ")}
                    </span>
                    <span className="text-[10px] px-2 py-0.5 rounded-md bg-obsidian-800/90 text-slate-300">
                      {activeHero.heroClass} · {activeHero.damageType}
                    </span>
                    {activeHero.archetypes.map((a) => (
                      <span
                        key={a}
                        className="text-[10px] px-2 py-0.5 rounded-md bg-gold-500/10 border border-gold-500/30 text-gold-300"
                      >
                        {a}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="p-4 space-y-4">
              {/* Power Spikes */}
              <div className="grid grid-cols-3 gap-2 text-center">
                {[
                  { label: "Early (0-4m)", val: activeHero.powerSpikes.early },
                  { label: "Mid (4-10m)", val: activeHero.powerSpikes.mid },
                  { label: "Late (10m+)", val: activeHero.powerSpikes.late },
                ].map((s) => (
                  <div
                    key={s.label}
                    className="rounded-xl bg-obsidian-950/90 border border-slate-800 p-2"
                  >
                    <div className="text-[10px] text-slate-400">{s.label}</div>
                    <div className="text-sm font-black text-gold-300 tabular-nums">
                      {s.val}/10
                    </div>
                    <div className="h-1 rounded-full bg-slate-800 mt-1 overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-gold-500 to-gold-300 rounded-full"
                        style={{ width: `${s.val * 10}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              {/* Compact 6-Stat Hero Profile Bars */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-3 gap-y-1.5 rounded-xl bg-obsidian-950/75 border border-slate-800/80 p-2.5">
                {(
                  [
                    { label: "Engage", val: activeHero.ratings.engage, col: "bg-amber-400" },
                    { label: "Hard CC", val: activeHero.ratings.cc, col: "bg-sky-400" },
                    { label: "Burst", val: activeHero.ratings.burst, col: "bg-rose-400" },
                    { label: "DPS", val: activeHero.ratings.sustainedDps, col: "bg-orange-400" },
                    { label: "Frontline", val: activeHero.ratings.durability, col: "bg-emerald-400" },
                    { label: "Mobility", val: activeHero.ratings.mobility, col: "bg-purple-400" },
                  ] as const
                ).map((st) => (
                  <div key={st.label} className="space-y-0.5">
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="text-slate-400 font-semibold">{st.label}</span>
                      <span className="text-slate-200 font-bold tabular-nums">{st.val}</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${st.col}`}
                        style={{ width: `${st.val * 10}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              {/* Build / Items with Official Images / Arcana / Spell */}
              <div className="rounded-xl bg-obsidian-950 border border-gold-500/30 p-3 space-y-2 text-[11px]">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-gold-300 uppercase text-[10px] tracking-wider">
                    Core Build, Arcana & Spell
                  </span>
                  <span className="text-[10px] text-slate-500">
                    Click item for stats
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {activeHero.buildHints.coreItems.map((itemName) => (
                    <ItemChip
                      key={itemName}
                      name={itemName}
                      onClick={handleOpenItem}
                    />
                  ))}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1">
                  <div>
                    <span className="text-slate-400">Arcana: </span>
                    <span className="text-slate-200">
                      {activeHero.buildHints.arcanaHint}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400">Spell: </span>
                    <span className="text-sky-300 font-semibold">
                      {activeHero.buildHints.commonSpell}
                    </span>
                  </div>
                </div>
                <p className="text-slate-300 pt-1.5 border-t border-slate-800">
                  {activeHero.buildHints.situationalTip}
                </p>
              </div>

              {/* Countered By (Full List with Portraits) & Strong Against */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Countered By */}
                <div>
                  <h4 className="text-[11px] font-extrabold uppercase tracking-wider text-rose-400 mb-1.5 flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5">
                      <Shield className="w-3.5 h-3.5" /> Countered By
                    </span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-rose-500/15 text-rose-300">
                      {counteredBy.length}
                    </span>
                  </h4>
                  <div className="space-y-1.5 max-h-[290px] overflow-y-auto pr-1">
                    {counteredBy.map(({ hero, rel }) => (
                      <button
                        key={hero.id}
                        type="button"
                        onClick={() => setActiveHeroId(hero.id)}
                        className="w-full text-left rounded-xl bg-obsidian-950/85 border border-slate-800 hover:border-rose-500/50 p-2 flex items-start gap-2 transition-colors"
                      >
                        <HeroAvatar hero={hero} size="xs" />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-[11px] font-bold text-rose-300 truncate">
                              {hero.name}
                            </span>
                            <CounterSeverityBadge weight={rel.weight} />
                          </div>
                          <div className="text-slate-400 text-[10px] leading-snug mt-0.5">
                            {rel.reason}
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Strong Against */}
                <div>
                  <h4 className="text-[11px] font-extrabold uppercase tracking-wider text-sky-400 mb-1.5 flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5">
                      <Swords className="w-3.5 h-3.5" /> Strong Against
                    </span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-sky-500/15 text-sky-300">
                      {activeHero.counters.length}
                    </span>
                  </h4>
                  <div className="space-y-1.5 max-h-[290px] overflow-y-auto pr-1">
                    {activeHero.counters.map((c) => {
                      const target = getHeroById(c.heroId);
                      if (!target) return null;
                      return (
                        <button
                          key={c.heroId}
                          type="button"
                          onClick={() => setActiveHeroId(target.id)}
                          className="w-full text-left rounded-xl bg-obsidian-950/85 border border-slate-800 hover:border-sky-500/50 p-2 flex items-start gap-2 transition-colors"
                        >
                          <HeroAvatar hero={target} size="xs" />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-1">
                              <span className="text-[11px] font-bold text-sky-300 truncate">
                                {target.name}
                              </span>
                              <CounterSeverityBadge weight={c.weight} />
                            </div>
                            <div className="text-slate-400 text-[10px] leading-snug mt-0.5">
                              {c.reason}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Synergies */}
              <div>
                <h4 className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-400 mb-1.5 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" /> Best Duo Synergies
                </h4>
                <div className="space-y-1.5">
                  {activeHero.synergies.map((s) => {
                    const partner = getHeroById(s.heroId);
                    if (!partner) return null;
                    return (
                      <button
                        key={s.heroId}
                        type="button"
                        onClick={() => setActiveHeroId(partner.id)}
                        className="w-full text-left rounded-xl bg-obsidian-950/80 border border-slate-800 hover:border-emerald-500/40 p-2 flex items-start gap-2"
                      >
                        <HeroAvatar hero={partner} size="xs" />
                        <div className="text-[11px]">
                          <span className="font-bold text-white">
                            {partner.name}
                          </span>{" "}
                          <span className="text-slate-400">— {s.reason}</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
              </div>
            </div>
          </div>
        </>
      )}

      {/* ==================== SUB-TAB 2: ALL ITEMS & EQUIPMENT ==================== */}
      {subTab === "items" && (
        <>
          {/* Category + Effect Filters */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar max-w-full py-0.5">
              <button
                type="button"
                onClick={() => setItemCategory("All")}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold shrink-0 ${
                  itemCategory === "All"
                    ? "bg-gold-500 text-obsidian-950"
                    : "bg-obsidian-900 text-slate-300"
                }`}
              >
                All ({ITEMS.length})
              </button>
              {ITEM_CATEGORIES.map((cat) => {
                const count = ITEMS.filter((i) => i.category === cat).length;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setItemCategory(cat)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-bold shrink-0 ${
                      itemCategory === cat
                        ? "bg-gold-500 text-obsidian-950"
                        : "bg-obsidian-900 text-slate-300 hover:bg-obsidian-800"
                    }`}
                  >
                    {cat} ({count})
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1 flex-wrap">
              {COUNTER_EFFECT_CHIPS.map((chip) => (
                <button
                  key={chip.id}
                  type="button"
                  onClick={() => setEffectFilter(chip.id)}
                  className={`px-2 py-1 rounded-lg text-[10px] font-bold border transition-colors ${
                    effectFilter === chip.id
                      ? "bg-gold-500/20 border-gold-400 text-gold-300"
                      : "bg-obsidian-900 border-slate-800 text-slate-400 hover:text-slate-200"
                  }`}
                >
                  {chip.label}
                </button>
              ))}
            </div>
          </div>

          {/* Items Grid + Deep Item Dossier */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            <div className="lg:col-span-7 glass-panel rounded-2xl p-3">
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 max-h-[280px] lg:max-h-[600px] overflow-y-auto pt-1 px-1 pb-2">
                {filteredItems.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveItemId(item.id)}
                    className={`p-2.5 rounded-xl border text-left flex flex-col items-center text-center gap-1.5 transition-all ${
                      activeItem.id === item.id
                        ? "bg-gold-500/15 border-gold-400 shadow-gold-glow"
                        : "bg-obsidian-950/75 border-slate-800 hover:border-slate-600 hover:-translate-y-0.5"
                    }`}
                  >
                    <ItemIcon item={item} size="md" />
                    <div className="text-[11px] font-bold text-white leading-tight line-clamp-2">
                      {item.name}
                    </div>
                    <div className="flex items-center gap-1 text-[10px] text-gold-300 font-bold">
                      <Coins className="w-3 h-3" />
                      <span>{item.cost}g</span>
                    </div>
                    <span className="text-[9px] px-1.5 py-0.5 rounded bg-obsidian-800/90 text-slate-300 line-clamp-1 max-w-full">
                      {item.counterTag}
                    </span>
                  </button>
                ))}
                {filteredItems.length === 0 && (
                  <div className="col-span-full py-10 text-center text-xs text-slate-400">
                    No items match your filter. Try clearing search or effect filters.
                  </div>
                )}
              </div>
            </div>

            {/* Active Item Inspector */}
            <div className="lg:col-span-5 glass-panel rounded-2xl overflow-hidden">
              <div
                className={`h-1 w-full bg-gradient-to-r ${CATEGORY_BAR[activeItem.category]}`}
              />
              <div className="p-4 space-y-4">
              <div className="flex items-start gap-3">
                <ItemIcon item={activeItem} size="lg" />
                <div className="min-w-0">
                  <h3 className="text-base font-extrabold text-white">
                    {activeItem.name}
                  </h3>
                  <div className="flex items-center flex-wrap gap-1.5 mt-1">
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded border ${
                        CATEGORY_BADGE[activeItem.category]
                      }`}
                    >
                      {activeItem.category}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-gold-300 bg-obsidian-950 border border-gold-500/30 px-2 py-0.5 rounded">
                      <Coins className="w-3 h-3" />
                      {activeItem.cost} Gold
                    </span>
                    <span className="text-[10px] px-2 py-0.5 rounded bg-obsidian-800 text-slate-200 font-semibold">
                      {activeItem.counterTag}
                    </span>
                  </div>
                </div>
              </div>

              <div className="rounded-xl bg-obsidian-950 border border-slate-800 p-3 space-y-2">
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-sky-400 mb-0.5">
                    Base Stats
                  </div>
                  <p className="text-xs font-semibold text-white">
                    {activeItem.stats}
                  </p>
                </div>
                <div className="pt-2 border-t border-slate-800">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-gold-400 mb-0.5">
                    Unique Passive / Active
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {activeItem.passive}
                  </p>
                </div>
              </div>

              {/* Core On Heroes */}
              <div>
                <h4 className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-400 mb-2 flex items-center justify-between">
                  <span>Core On Heroes</span>
                  <span className="text-[10px] text-slate-400">
                    {heroesBuildingActiveItem.length} hero
                    {heroesBuildingActiveItem.length === 1 ? "" : "es"}
                  </span>
                </h4>
                {heroesBuildingActiveItem.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5 max-h-[240px] overflow-y-auto pr-1">
                    {heroesBuildingActiveItem.map((h) => (
                      <button
                        key={h.id}
                        type="button"
                        onClick={() => handleOpenHero(h.id)}
                        className="inline-flex items-center gap-1.5 pr-2.5 pl-1 py-1 rounded-xl bg-obsidian-950/90 border border-slate-800 hover:border-gold-400/60 transition-colors"
                      >
                        <HeroAvatar hero={h} size="xs" />
                        <span className="text-[11px] font-bold text-slate-100">
                          {h.name}
                        </span>
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-400 bg-obsidian-950/70 border border-slate-800 rounded-xl p-3">
                    Situational counter / late-game upgrade item — build when
                    drafting into matching enemy win conditions ({activeItem.counterTag}).
                  </p>
                )}
              </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
