import {
  ActiveTeamSynergy,
  CoachRecommendation,
  CounterItemAlert,
  CrossTeamCounter,
  DraftComparison,
  DraftState,
  Hero,
  HeroRatings,
  Lane,
  LaneMatchup,
  PickSlot,
  PowerSpikes,
  RecommendationReason,
  SquadProfile,
  TeamAnalysis,
  TeamSide,
} from "@/lib/types";
import {
  getCurrentStep,
  getUnavailableHeroes,
  isHeroSelectableForCurrentStep,
} from "@/lib/draftEngine";
import { getHeroById, getTierBaseScore, HEROES, LANES } from "@/lib/heroData";
import { findSquadHeroMatch } from "@/lib/squadStore";

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function getHeroList(picks: PickSlot[]): Hero[] {
  return picks
    .map((p) => getHeroById(p.heroId))
    .filter((h): h is Hero => Boolean(h));
}

function getMissingLanes(picks: PickSlot[]): Lane[] {
  const filled = new Set(picks.map((p) => p.assignedLane));
  return LANES.filter((l) => !filled.has(l));
}

function averageRatings(heroes: Hero[]): HeroRatings {
  const zero: HeroRatings = {
    engage: 0,
    peel: 0,
    burst: 0,
    sustainedDps: 0,
    cc: 0,
    mobility: 0,
    durability: 0,
    waveClear: 0,
    objective: 0,
  };
  if (heroes.length === 0) return zero;

  for (const h of heroes) {
    zero.engage += h.ratings.engage;
    zero.peel += h.ratings.peel;
    zero.burst += h.ratings.burst;
    zero.sustainedDps += h.ratings.sustainedDps;
    zero.cc += h.ratings.cc;
    zero.mobility += h.ratings.mobility;
    zero.durability += h.ratings.durability;
    zero.waveClear += h.ratings.waveClear;
    zero.objective += h.ratings.objective;
  }

  const n = heroes.length;
  return {
    engage: Math.round((zero.engage / n) * 10) / 10,
    peel: Math.round((zero.peel / n) * 10) / 10,
    burst: Math.round((zero.burst / n) * 10) / 10,
    sustainedDps: Math.round((zero.sustainedDps / n) * 10) / 10,
    cc: Math.round((zero.cc / n) * 10) / 10,
    mobility: Math.round((zero.mobility / n) * 10) / 10,
    durability: Math.round((zero.durability / n) * 10) / 10,
    waveClear: Math.round((zero.waveClear / n) * 10) / 10,
    objective: Math.round((zero.objective / n) * 10) / 10,
  };
}

function averagePowerSpikes(heroes: Hero[]): PowerSpikes {
  if (heroes.length === 0) return { early: 0, mid: 0, late: 0 };
  const early =
    heroes.reduce((s, h) => s + h.powerSpikes.early, 0) / heroes.length;
  const mid = heroes.reduce((s, h) => s + h.powerSpikes.mid, 0) / heroes.length;
  const late =
    heroes.reduce((s, h) => s + h.powerSpikes.late, 0) / heroes.length;
  return {
    early: Math.round(early * 10) / 10,
    mid: Math.round(mid * 10) / 10,
    late: Math.round(late * 10) / 10,
  };
}

function computeDamageSplit(heroes: Hero[]) {
  if (heroes.length === 0) {
    return { physical: 0, magical: 0, trueDamage: 0 };
  }
  let phys = 0;
  let mag = 0;
  let tr = 0;
  for (const h of heroes) {
    if (h.damageType === "Physical") phys += 1;
    else if (h.damageType === "Magical") mag += 1;
    else if (h.damageType === "True") {
      tr += 0.65;
      phys += 0.35;
    } else {
      // Mixed
      phys += 0.55;
      mag += 0.45;
    }
  }
  const total = phys + mag + tr || 1;
  const physical = Math.round((phys / total) * 100);
  const magical = Math.round((mag / total) * 100);
  const trueDamage = Math.max(0, 100 - physical - magical);
  return { physical, magical, trueDamage };
}

function detectCompArchetype(heroes: Hero[]): {
  label: string;
  tags: string[];
} {
  if (heroes.length === 0) {
    return { label: "Draft Pending", tags: [] };
  }
  const counts: Record<string, number> = {};
  for (const h of heroes) {
    for (const tag of h.archetypes) {
      counts[tag] = (counts[tag] ?? 0) + 1;
    }
  }
  const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1]);
  const topTags = sorted.slice(0, 3).map(([k]) => k);
  const top = sorted[0]?.[0];

  const labelMap: Record<string, string> = {
    Teamfight: "5v5 Hard-Engage Teamfight",
    Dive: "Explosive Backline Dive",
    Poke: "Long-Range Poke & Siege",
    "Protect-Carry": "Protect-the-Hypercarry",
    "Pick-off": "Fog-of-War Pick & Burst",
    "Split-Push": "1-3-1 Split-Push Macro",
    "Global-Macro": "Global Map-Tempo Macro",
    Snowball: "Early Invade & Snowball",
    Sustain: "Extended Brawl & Sustain",
    "Anti-Tank": "Tank-Shred True Damage",
    "Anti-Dive": "Counter-Engage Fortress",
    "Shield-Heavy": "Heavy Shield Wall",
  };

  return {
    label: (top && labelMap[top]) || "Balanced Skirmish Comp",
    tags: topTags,
  };
}

export function analyzeTeam(
  side: TeamSide,
  allyPicks: PickSlot[],
  enemyPicks: PickSlot[]
): TeamAnalysis {
  const allies = getHeroList(allyPicks);
  const enemies = getHeroList(enemyPicks);
  const ratings = averageRatings(allies);
  const powerSpikes = averagePowerSpikes(allies);
  const damageSplit = computeDamageSplit(allies);
  const filledLanes = allyPicks.map((p) => p.assignedLane);
  const missingLanes = getMissingLanes(allyPicks);
  const { label: archetypeLabel, tags: archetypeTags } =
    detectCompArchetype(allies);

  const strengths: string[] = [];
  const weaknesses: string[] = [];
  const winConditions: string[] = [];
  const itemizationAlerts: string[] = [];
  const counterItems: CounterItemAlert[] = [];
  const activeSynergies: ActiveTeamSynergy[] = [];

  if (allies.length > 0) {
    // Strengths & Weaknesses
    const frontlineCount = allies.filter(
      (h) => h.ratings.durability >= 8 || h.heroClass === "Tank"
    ).length;
    const hardCcCount = allies.filter((h) => h.ratings.cc >= 8).length;

    if (ratings.engage >= 7.3)
      strengths.push("Strong primary initiation and river-fight engage");
    if (ratings.cc >= 7.4)
      strengths.push("High crowd-control chaining for clean picks & peel");
    if (ratings.durability >= 7.2 || frontlineCount >= 2)
      strengths.push("Reliable frontline durability to soak objective fights");
    if (ratings.sustainedDps >= 7.6)
      strengths.push("High sustained DPS for Tyrant, Overlord, and late sieges");
    if (ratings.waveClear >= 8.0)
      strengths.push("Fast lane priority and high-ground siege defense");
    if (ratings.mobility >= 7.6)
      strengths.push("Superior map rotation speed and flank threat");
    if (powerSpikes.late >= 8.5)
      strengths.push("Elite late-game scaling past the 10-minute Overlord mark");
    if (powerSpikes.early >= 8.0)
      strengths.push("Dominant 0–4 min early skirmish and invade pressure");

    if (allies.length >= 3 && frontlineCount === 0) {
      weaknesses.push(
        "No durable frontline tank — vulnerable to bush face-checks and hard engage"
      );
    }
    if (allies.length >= 3 && hardCcCount === 0 && ratings.cc < 5.5) {
      weaknesses.push(
        "Low hard CC — difficult to lock down hyper-mobile carries or stop dives"
      );
    }
    if (allies.length >= 3 && damageSplit.physical >= 82) {
      weaknesses.push(
        "Heavy Physical damage skew — enemy can cheaply stack Ominous Premonition & Spikemail"
      );
    }
    if (allies.length >= 3 && damageSplit.magical >= 78) {
      weaknesses.push(
        "Heavy Magical damage skew — enemy Succubus Cloak rush significantly reduces burst"
      );
    }
    if (allies.length >= 3 && ratings.waveClear < 6.0) {
      weaknesses.push("Below-average waveclear — prone to early turret sieges");
    }
    if (allies.length >= 3 && ratings.peel < 4.8) {
      const immobileCarry = allies.find(
        (h) => h.primaryLane === "Farm" && h.ratings.mobility <= 3
      );
      if (immobileCarry) {
        weaknesses.push(
          `Low peel around immobile carry (${immobileCarry.name}) — guard flanks closely`
        );
      }
    }

    // Win conditions
    if (powerSpikes.early >= 7.8 && powerSpikes.early > powerSpikes.late) {
      winConditions.push(
        "Push early Mid/Jungle priority to secure 4-minute Tyrant and crack outer turrets before enemy carries scale."
      );
    } else if (powerSpikes.late >= 8.4) {
      winConditions.push(
        "Play disciplined early waves, trade cross-map safely, and force 5v5 fights once core carries hit 3 items (10+ min)."
      );
    } else {
      winConditions.push(
        "Spike around 4–10 minute mid-game skirmishes with coordinated Mid-Roam-Jungle rotations."
      );
    }

    if (archetypeTags.includes("Split-Push") || archetypeTags.includes("Global-Macro")) {
      winConditions.push(
        "Apply constant opposite-lane split pressure so enemy must send 2 defenders before objective spawns."
      );
    } else if (archetypeTags.includes("Protect-Carry")) {
      winConditions.push(
        "Play disciplined front-to-back around your Farm Laner—save CC strictly to peel divers."
      );
    } else if (archetypeTags.includes("Dive")) {
      winConditions.push(
        "Control river vision and collapse from twin flank angles onto the enemy Farm/Mid carries simultaneously."
      );
    } else if (archetypeTags.includes("Poke")) {
      winConditions.push(
        "Arrive at Tyrant/Overlord 15 seconds early to chunk enemy health bars before committing to hard engage."
      );
    }

    // Synergy highlights (collect all active duo synergies for this team)
    const seenPairs = new Set<string>();
    for (let i = 0; i < allies.length; i++) {
      for (let j = i + 1; j < allies.length; j++) {
        const a = allies[i];
        const b = allies[j];
        const rel =
          a.synergies.find((s) => s.heroId === b.id) ||
          b.synergies.find((s) => s.heroId === a.id);
        const pairKey = [a.id, b.id].sort().join("|");
        if (rel && !seenPairs.has(pairKey)) {
          seenPairs.add(pairKey);
          activeSynergies.push({
            heroAId: a.id,
            heroBId: b.id,
            weight: rel.weight,
            reason: rel.reason,
          });
        }
      }
    }
    activeSynergies.sort((x, y) => y.weight - x.weight);
    if (activeSynergies.length > 0 && activeSynergies[0].weight >= 8) {
      const top = activeSynergies[0];
      const ha = getHeroById(top.heroAId);
      const hb = getHeroById(top.heroBId);
      if (ha && hb) {
        winConditions.push(`Key Combo — ${ha.name} + ${hb.name}: ${top.reason}`);
      }
    }
  }

  // Itemization alerts & visual counter-item cards based on ENEMY picks
  if (enemies.length > 0) {
    const enemyHealers = enemies.filter(
      (e) =>
        e.hasHealing ||
        ["cai-yan", "augran", "dr-bian", "yuhuan", "heino", "sakeer", "dyadia", "fatih", "mi-yue"].includes(
          e.id
        )
    );
    if (
      enemyHealers.length >= 2 ||
      enemies.some((e) =>
        ["cai-yan", "augran", "dr-bian", "yuhuan", "heino", "sakeer"].includes(e.id)
      )
    ) {
      const names = enemyHealers.slice(0, 3).map((h) => h.name).join(", ");
      itemizationAlerts.push(
        `Anti-Heal Mandatory: Rush Mortal Punisher (AD), Venomous Staff (AP), or Blazing Cape (Tank) vs ${names}.`
      );
      counterItems.push({
        id: "anti-heal",
        category: "Anti-Heal",
        reason: `Cuts healing & lifesteal by 35% against ${names}.`,
        itemNames: ["Mortal Punisher", "Venomous Staff", "Blazing Cape"],
        targetHeroIds: enemyHealers.slice(0, 4).map((h) => h.id),
      });
    }

    const enemyBurstAssassins = enemies.filter(
      (e) =>
        (e.heroClass === "Assassin" || e.archetypes.includes("Dive")) &&
        e.ratings.burst >= 8
    );
    if (enemyBurstAssassins.length >= 1) {
      const names = enemyBurstAssassins.slice(0, 3).map((h) => h.name).join(", ");
      itemizationAlerts.push(
        `Dive Survival: Fighters build Pure Sky; Mages build Splendor; Supports consider Redemption vs ${names}.`
      );
      counterItems.push({
        id: "anti-burst",
        category: "Anti-Burst / Dive",
        reason: `Survive instant burst & flank dives from ${names}.`,
        itemNames: ["Pure Sky", "Splendor", "Crimson Shadow - Redemption"],
        targetHeroIds: enemyBurstAssassins.slice(0, 4).map((h) => h.id),
      });
    }

    const enemyHeavyCc = enemies.filter((e) => e.ratings.cc >= 8);
    if (enemyHeavyCc.length >= 2) {
      const names = enemyHeavyCc.slice(0, 3).map((h) => h.name).join(", ");
      itemizationAlerts.push(
        `CC Mitigation: Prioritize Boots of Resistance across frontline/bruisers against ${names}.`
      );
      counterItems.push({
        id: "anti-cc",
        category: "CC Resistance",
        reason: `Shortens stun/taunt/freeze chains from ${names}.`,
        itemNames: ["Boots of Resistance", "Ardent Dominator"],
        targetHeroIds: enemyHeavyCc.slice(0, 4).map((h) => h.id),
      });
    }

    const enemyTanks = enemies.filter(
      (e) => e.ratings.durability >= 8 || e.heroClass === "Tank"
    );
    if (enemyTanks.length >= 2) {
      const names = enemyTanks.slice(0, 3).map((h) => h.name).join(", ");
      itemizationAlerts.push(
        `Tank Shred: Prioritize Daybreaker (ADC), Starbreaker (Fighter), & Void Staff (Mage) vs ${names}.`
      );
      counterItems.push({
        id: "anti-tank",
        category: "Tank Shred",
        reason: `40–45% armor & magic pierce to melt ${names}.`,
        itemNames: ["Daybreaker", "Void Staff", "Starbreaker"],
        targetHeroIds: enemyTanks.slice(0, 4).map((h) => h.id),
      });
    }

    const enemyApThreat = enemies.filter(
      (e) => e.damageType === "Magical" && e.ratings.burst >= 8
    );
    if (enemyApThreat.length >= 2) {
      const names = enemyApThreat.slice(0, 3).map((h) => h.name).join(", ");
      itemizationAlerts.push(
        `Magic Defense: Frontline should rush Succubus Cloak or Longnight Guardian against ${names}.`
      );
      counterItems.push({
        id: "anti-magic",
        category: "Magic Defense",
        reason: `Absorbs heavy AP poke & burst from ${names}.`,
        itemNames: ["Succubus Cloak", "Longnight Guardian", "Runic Blade"],
        targetHeroIds: enemyApThreat.slice(0, 4).map((h) => h.id),
      });
    }

    const enemyCritCarries = enemies.filter(
      (e) =>
        e.heroClass === "Marksman" &&
        e.damageType === "Physical" &&
        e.ratings.sustainedDps >= 9
    );
    if (enemyCritCarries.length >= 1) {
      const names = enemyCritCarries.slice(0, 3).map((h) => h.name).join(", ");
      counterItems.push({
        id: "anti-adc",
        category: "Anti-Marksman",
        reason: `Cuts attack speed by 40% & mitigates basic attacks from ${names}.`,
        itemNames: ["Ominous Premonition", "Boots of Fortitude"],
        targetHeroIds: enemyCritCarries.slice(0, 4).map((h) => h.id),
      });
    }

    const enemyStealth = enemies.filter((e) =>
      ["prince-of-lanling", "arke", "guiguzi"].includes(e.id)
    );
    if (enemyStealth.length >= 1) {
      const names = enemyStealth.map((h) => h.name).join(", ");
      counterItems.push({
        id: "anti-stealth",
        category: "Anti-Stealth Vision",
        reason: `Roamer active reveals invisible flanks from ${names}.`,
        itemNames: ["Crimson Shadow - Radiance", "Guardian - Radiance"],
        targetHeroIds: enemyStealth.map((h) => h.id),
      });
    }
  }

  // Compute Overall Comp Score (0-100)
  let score = 50;
  if (allies.length > 0) {
    const tierAvg =
      allies.reduce((acc, h) => acc + getTierBaseScore(h.tier), 0) /
      allies.length;
    score = tierAvg;

    // Synergy bonus
    let synBonus = 0;
    for (const a of allies) {
      for (const b of allies) {
        if (a.id === b.id) continue;
        const s = a.synergies.find((r) => r.heroId === b.id);
        if (s) synBonus += s.weight * 0.7;
      }
    }
    score += Math.min(16, synBonus);

    // Counter bonus vs enemies
    let counterDelta = 0;
    for (const a of allies) {
      for (const e of enemies) {
        const good = a.counters.find((c) => c.heroId === e.id);
        if (good) counterDelta += good.weight * 0.75;
        const bad = e.counters.find((c) => c.heroId === a.id);
        if (bad) counterDelta -= bad.weight * 0.65;
      }
    }
    score += clamp(counterDelta, -14, 16);

    // Balance adjustments
    if (allies.length >= 4) {
      const hasFrontline = allies.some(
        (h) => h.ratings.durability >= 8 || h.heroClass === "Tank"
      );
      if (hasFrontline) score += 4;
      else score -= 7;

      if (damageSplit.physical >= 25 && damageSplit.magical >= 20) score += 4;
      else if (damageSplit.physical >= 85 || damageSplit.magical >= 82)
        score -= 6;

      if (ratings.cc >= 6.5) score += 3;
      else if (ratings.cc < 4.5) score -= 5;
    }
  }

  return {
    side,
    overallScore: Math.round(clamp(score, 20, 99)),
    archetypeLabel,
    archetypeTags,
    ratings,
    powerSpikes,
    damageSplit,
    filledLanes,
    missingLanes,
    strengths: strengths.slice(0, 4),
    weaknesses: weaknesses.slice(0, 4),
    winConditions: winConditions.slice(0, 4),
    itemizationAlerts: itemizationAlerts.slice(0, 4),
    counterItems: counterItems.slice(0, 5),
    activeSynergies: activeSynergies.slice(0, 6),
  };
}

export function compareDraft(state: DraftState): DraftComparison {
  const blue = analyzeTeam("blue", state.bluePicks, state.redPicks);
  const red = analyzeTeam("red", state.redPicks, state.bluePicks);

  const laneMatchups: LaneMatchup[] = LANES.map((lane) => {
    const bSlot = state.bluePicks.find((p) => p.assignedLane === lane);
    const rSlot = state.redPicks.find((p) => p.assignedLane === lane);
    const blueHero = getHeroById(bSlot?.heroId);
    const redHero = getHeroById(rSlot?.heroId);

    if (!blueHero || !redHero) {
      return {
        lane,
        blueHero,
        redHero,
        advantage: "pending",
        scoreDelta: 0,
        tip: blueHero
          ? `${blueHero.name} locked in — watch for enemy ${lane} counterpick.`
          : redHero
          ? `${redHero.name} locked in — look for a favorable ${lane} response.`
          : `Awaiting ${lane} lane selections.`,
      };
    }

    let delta = 0;
    let tip = `Even skill matchup — lane priority hinges on level-4 jungle/roam timings.`;

    const blueCountersRed = blueHero.counters.find(
      (c) => c.heroId === redHero.id
    );
    const redCountersBlue = redHero.counters.find(
      (c) => c.heroId === blueHero.id
    );

    if (blueCountersRed) {
      delta += blueCountersRed.weight * 1.4;
      tip = `${blueHero.name} edge: ${blueCountersRed.reason}.`;
    }
    if (redCountersBlue) {
      delta -= redCountersBlue.weight * 1.4;
      tip = `${redHero.name} edge: ${redCountersBlue.reason}.`;
    }
    if (blueCountersRed && redCountersBlue) {
      tip = `Volatile skill lane: ${blueHero.name} & ${redHero.name} both hold kill threat.`;
    }

    // Early lane spike tiebreaker
    delta += (blueHero.powerSpikes.early - redHero.powerSpikes.early) * 0.6;
    delta +=
      (getTierBaseScore(blueHero.tier) - getTierBaseScore(redHero.tier)) * 0.25;

    const advantage =
      delta >= 2.5 ? "blue" : delta <= -2.5 ? "red" : "even";

    if (!blueCountersRed && !redCountersBlue) {
      if (advantage === "blue") {
        tip = `${blueHero.name} holds earlier wave priority and trade tempo over ${redHero.name}.`;
      } else if (advantage === "red") {
        tip = `${redHero.name} commands earlier lane pressure — ${blueHero.name} should farm cleanly to spike.`;
      }
    }

    return {
      lane,
      blueHero,
      redHero,
      advantage,
      scoreDelta: Math.round(delta * 10) / 10,
      tip,
    };
  });

  const diff = blue.overallScore - red.overallScore;
  const blueWinProb =
    state.bluePicks.length === 0 && state.redPicks.length === 0
      ? 50
      : Math.round(clamp(50 + diff * 1.25, 22, 78));

  let headline = "Balanced Draft Opening — Focus on Flexible Power Picks";
  if (state.bluePicks.length + state.redPicks.length >= 4) {
    if (blueWinProb >= 57) {
      headline = `Blue Side holds a draft edge (${blue.archetypeLabel})`;
    } else if (blueWinProb <= 43) {
      headline = `Red Side holds a draft edge (${red.archetypeLabel})`;
    } else {
      headline = `Even Draft — Execution around 4-min Tyrant & 10-min Overlord decides`;
    }
  }

  let keyBattleground =
    "Mid-Jungle 2v2 priority around the first 4-minute Tyrant spawn.";
  if (blue.powerSpikes.early - red.powerSpikes.early >= 1.2) {
    keyBattleground =
      "Early Tempo (0–6 min): Blue must snowball early dragons before Red's carries hit 3 items.";
  } else if (red.powerSpikes.early - blue.powerSpikes.early >= 1.2) {
    keyBattleground =
      "Early Tempo (0–6 min): Red must accelerate tower pressure before Blue outscales late.";
  } else if (
    blue.archetypeTags.includes("Split-Push") ||
    red.archetypeTags.includes("Split-Push")
  ) {
    keyBattleground =
      "Sidelane Wave Macro: Managing opposite-lane split pressure before Tempest/Overlord fights.";
  }

  // Compute all 5v5 cross-team hard & strong counters
  const crossCounters: CrossTeamCounter[] = [];
  const blueHeroList = state.bluePicks
    .map((p) => getHeroById(p.heroId))
    .filter((h): h is Hero => h !== undefined);
  const redHeroList = state.redPicks
    .map((p) => getHeroById(p.heroId))
    .filter((h): h is Hero => h !== undefined);

  for (const bh of blueHeroList) {
    for (const rh of redHeroList) {
      const bVsR = bh.counters.find((c) => c.heroId === rh.id);
      if (bVsR) {
        crossCounters.push({
          attackerSide: "blue",
          attackerId: bh.id,
          targetId: rh.id,
          weight: bVsR.weight,
          reason: bVsR.reason,
        });
      }
      const rVsB = rh.counters.find((c) => c.heroId === bh.id);
      if (rVsB) {
        crossCounters.push({
          attackerSide: "red",
          attackerId: rh.id,
          targetId: bh.id,
          weight: rVsB.weight,
          reason: rVsB.reason,
        });
      }
    }
  }
  crossCounters.sort((a, b) => b.weight - a.weight);

  return {
    blue,
    red,
    laneMatchups,
    crossCounters,
    blueWinProb,
    headline,
    keyBattleground,
  };
}

export function getCoachRecommendations(
  state: DraftState,
  options?: {
    squadProfile?: SquadProfile;
    boostSquad?: boolean;
    laneFilter?: Lane | "All";
    limit?: number;
  }
): CoachRecommendation[] {
  const step = getCurrentStep(state);
  if (!step) return [];

  const activeSide = step.team;
  const enemySide: TeamSide = activeSide === "blue" ? "red" : "blue";
  const allyPicks = activeSide === "blue" ? state.bluePicks : state.redPicks;
  const enemyPicks = enemySide === "blue" ? state.bluePicks : state.redPicks;
  const allies = getHeroList(allyPicks);
  const enemies = getHeroList(enemyPicks);
  const missingAllyLanes = getMissingLanes(allyPicks);
  const missingEnemyLanes = getMissingLanes(enemyPicks);
  const { redGlobalLocked, blueGlobalLocked } = getUnavailableHeroes(state);
  const enemyGlobalLocked =
    enemySide === "blue" ? blueGlobalLocked : redGlobalLocked;

  const limit = options?.limit ?? 8;
  const boostSquad = options?.boostSquad ?? true;
  const results: CoachRecommendation[] = [];

  for (const hero of HEROES) {
    const { selectable } = isHeroSelectableForCurrentStep(state, hero.id);
    if (!selectable) continue;

    if (
      options?.laneFilter &&
      options.laneFilter !== "All" &&
      !hero.lanes.includes(options.laneFilter)
    ) {
      continue;
    }

    const reasons: RecommendationReason[] = [];

    if (step.action === "pick") {
      // PICK SCORING ENGINE
      let score = getTierBaseScore(hero.tier);
      reasons.push({
        type: "meta",
        label: `${hero.tier} Tier Global meta strength`,
        delta: Math.round(score - 50),
      });

      // Lane Need Fit
      const fillsOpenPrimary = missingAllyLanes.includes(hero.primaryLane);
      const openFlexLane = hero.lanes.find((l) => missingAllyLanes.includes(l));
      const suggestedLane: Lane = fillsOpenPrimary
        ? hero.primaryLane
        : openFlexLane ?? hero.primaryLane;

      if (fillsOpenPrimary) {
        score += 10;
      } else if (openFlexLane) {
        score += 8;
        reasons.push({
          type: "flex",
          label: `Flexes cleanly into open ${openFlexLane} lane`,
          delta: 8,
        });
      } else {
        // Already filled all lanes this hero plays
        score -= 28;
      }

      // Early Draft Flex Value (Phase 1 picks B1-B3 / R1-R3)
      if (allyPicks.length < 3 && hero.lanes.length >= 2) {
        score += 4;
        reasons.push({
          type: "flex",
          label: `Multi-lane flex (${hero.lanes.join("/")}) conceals draft`,
          delta: 4,
        });
      }

      // Synergy with current allies
      for (const ally of allies) {
        const direct = hero.synergies.find((s) => s.heroId === ally.id);
        const reverse = ally.synergies.find((s) => s.heroId === hero.id);
        const rel = direct ?? reverse;
        if (rel) {
          const pts = Math.round(rel.weight * 1.45);
          score += pts;
          reasons.push({
            type: "synergy",
            label: `Synergy w/ ${ally.name}: ${rel.reason}`,
            delta: pts,
          });
        }
      }

      // Countering current enemies
      for (const enemy of enemies) {
        const countersEnemy = hero.counters.find((c) => c.heroId === enemy.id);
        if (countersEnemy) {
          const pts = Math.round(countersEnemy.weight * 1.6);
          score += pts;
          reasons.push({
            type: "counter",
            label: `Counters ${enemy.name}: ${countersEnemy.reason}`,
            delta: pts,
          });
        }
        const counteredByEnemy = enemy.counters.find(
          (c) => c.heroId === hero.id
        );
        if (counteredByEnemy) {
          const pen = -Math.round(counteredByEnemy.weight * 1.55);
          score += pen;
          reasons.push({
            type: "counter",
            label: `Risky into ${enemy.name} (${counteredByEnemy.reason})`,
            delta: pen,
          });
        }
      }

      // Comp Gap Filling
      if (allies.length >= 2) {
        const hasTank = allies.some(
          (a) => a.ratings.durability >= 8 || a.heroClass === "Tank"
        );
        if (!hasTank && (hero.ratings.durability >= 8 || hero.heroClass === "Tank")) {
          score += 9;
          reasons.push({
            type: "comp",
            label: "Fills critical frontline durability gap",
            delta: 9,
          });
        }

        const avgCc =
          allies.reduce((s, a) => s + a.ratings.cc, 0) / allies.length;
        if (avgCc < 5.8 && hero.ratings.cc >= 8) {
          score += 7;
          reasons.push({
            type: "comp",
            label: "Adds vital hard CC & pick lockdown",
            delta: 7,
          });
        }

        const physCount = allies.filter((a) => a.damageType === "Physical").length;
        const magCount = allies.filter((a) => a.damageType === "Magical").length;
        if (physCount >= 3 && (hero.damageType === "Magical" || hero.damageType === "True")) {
          score += 7;
          reasons.push({
            type: "comp",
            label: `Balances heavy Physical comp with ${hero.damageType} damage`,
            delta: 7,
          });
        } else if (magCount >= 3 && hero.damageType === "Physical") {
          score += 6;
          reasons.push({
            type: "comp",
            label: "Balances heavy Magical comp with Physical DPS",
            delta: 6,
          });
        }

        // Peel for immobile hypercarry
        const immobileCarry = allies.find(
          (a) => a.primaryLane === "Farm" && a.ratings.mobility <= 3
        );
        if (immobileCarry && hero.ratings.peel >= 8) {
          score += 6;
          reasons.push({
            type: "comp",
            label: `High peel protects immobile carry (${immobileCarry.name})`,
            delta: 6,
          });
        }
      }

      // Enemy comp-wide counters (e.g. enemy tank/shield heavy -> Anti-Tank/True damage)
      const enemyTankCount = enemies.filter((e) => e.ratings.durability >= 8).length;
      if (enemyTankCount >= 2 && (hero.damageType === "True" || hero.archetypes.includes("Anti-Tank"))) {
        score += 7;
        reasons.push({
          type: "counter",
          label: "Shreds enemy frontline-heavy tank composition",
          delta: 7,
        });
      }
      const enemyHighMobility = enemies.filter((e) => e.ratings.mobility >= 9).length;
      if (enemyHighMobility >= 2 && hero.ratings.cc >= 9) {
        score += 7;
        reasons.push({
          type: "counter",
          label: "Hard lockdown punishes enemy hyper-mobile draft",
          delta: 7,
        });
      }

      // Squad / Personal Hero Pool Match
      const squadMatch =
        options?.squadProfile &&
        (state.userSide === "both" || state.userSide === activeSide)
          ? findSquadHeroMatch(options.squadProfile, hero.id)
          : undefined;

      if (squadMatch && boostSquad) {
        const bonus =
          squadMatch.mastery === "main"
            ? 9
            : squadMatch.mastery === "comfort"
            ? 5
            : 3;
        score += bonus;
        reasons.push({
          type: "squad",
          label: `${squadMatch.playerName} ${squadMatch.mastery.toUpperCase()} pick`,
          delta: bonus,
        });
      }

      const sortedReasons = reasons
        .filter((r) => Math.abs(r.delta) >= 3)
        .sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta))
        .slice(0, 3);

      results.push({
        hero,
        score: Math.round(clamp(score, 15, 99)),
        action: "pick",
        suggestedLane,
        reasons: sortedReasons,
        squadPlayer: squadMatch
          ? {
              playerName: squadMatch.playerName,
              mastery: squadMatch.mastery,
            }
          : undefined,
      });
    } else {
      // BAN SCORING ENGINE
      // Don't waste a ban on a hero the enemy is already locked out of in Global BP!
      if (enemyGlobalLocked.has(hero.id)) {
        continue;
      }

      let score = getTierBaseScore(hero.tier);
      if (hero.tier === "S+") {
        score += 10;
        reasons.push({
          type: "meta",
          label: "Top-priority S+ Global meta threat",
          delta: 10,
        });
      } else if (hero.tier === "S") {
        score += 4;
      }

      // Phase 2 Target Bans: Does enemy still need this hero's lane?
      const enemyNeedsLane = hero.lanes.some((l) =>
        missingEnemyLanes.includes(l)
      );
      if (enemies.length >= 2 && !enemyNeedsLane) {
        // Enemy already filled all lanes this hero plays
        score -= 26;
      }

      // Ban hard counters to OUR already-picked heroes!
      for (const ally of allies) {
        const countersUs = hero.counters.find((c) => c.heroId === ally.id);
        if (countersUs) {
          const pts = Math.round(countersUs.weight * 1.9);
          score += pts;
          reasons.push({
            type: "deny",
            label: `Protects ${ally.name} — ${countersUs.reason}`,
            delta: pts,
          });
        }
      }

      // Deny deadly synergies with ENEMY already-picked heroes!
      for (const enemy of enemies) {
        const combosWithEnemy =
          hero.synergies.find((s) => s.heroId === enemy.id) ||
          enemy.synergies.find((s) => s.heroId === hero.id);
        if (combosWithEnemy) {
          const pts = Math.round(combosWithEnemy.weight * 1.75);
          score += pts;
          reasons.push({
            type: "deny",
            label: `Breaks ${enemy.name} combo: ${combosWithEnemy.reason}`,
            delta: pts,
          });
        }
      }

      // Red Side Phase 1 Ban priority: deny strong Blue-1 first picks
      if (step.phase === 1 && activeSide === "red" && hero.tier === "S+") {
        score += 5;
        reasons.push({
          type: "deny",
          label: "Denies Blue Side first-pick (B1) power spike",
          delta: 5,
        });
      }

      // Global Macro / Flex threats in Tournament & Global BP
      if (
        (state.mode === "tournament-bp" || state.globalBpEnabled) &&
        (hero.archetypes.includes("Global-Macro") || hero.lanes.length >= 2)
      ) {
        score += 5;
        reasons.push({
          type: "flex",
          label: "High pro-play flex & map-tempo priority",
          delta: 5,
        });
      }

      const sortedReasons = reasons
        .filter((r) => r.delta > 0)
        .sort((a, b) => b.delta - a.delta)
        .slice(0, 3);

      results.push({
        hero,
        score: Math.round(clamp(score, 15, 99)),
        action: "ban",
        suggestedLane: hero.primaryLane,
        reasons: sortedReasons,
      });
    }
  }

  return results
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}
