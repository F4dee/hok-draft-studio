import { DraftComparison, DraftState, HeroRatings } from "@/lib/types";
import { getHeroById, LANE_SHORT, META_DATASET } from "@/lib/heroData";
import { getItemByName } from "@/lib/itemData";
import {
  getMaxBansPerTeam,
  getModeDisplayName,
  getSideTeamName,
} from "@/lib/draftEngine";

export function buildDraftTextSummary(
  state: DraftState,
  comparison: DraftComparison
): string {
  const blueName = getSideTeamName(state, "blue");
  const redName = getSideTeamName(state, "red");
  const modeLabel = getModeDisplayName(state.mode);
  const nameOf = (id: string) => getHeroById(id)?.name ?? id;

  const lines: string[] = [];
  lines.push(`**HoK Draft Studio (Global) — ${modeLabel}**`);
  if (state.globalBpEnabled) {
    const aWins = state.seriesHistory.filter((g) => g.winnerTeamKey === "A").length;
    const bWins = state.seriesHistory.filter((g) => g.winnerTeamKey === "B").length;
    lines.push(
      `Global BP · Game ${state.gameNumber}/${state.maxGames} · Series: ${state.teamAName} ${aWins} – ${bWins} ${state.teamBName}`
    );
  }
  lines.push("");

  lines.push(`🔵 **BLUE SIDE — ${blueName}** (${comparison.blue.archetypeLabel})`);
  lines.push(
    `Bans: ${state.blueBans.length > 0 ? state.blueBans.map(nameOf).join(", ") : "None"}`
  );
  lines.push(
    `Picks: ${
      state.bluePicks.length > 0
        ? state.bluePicks
            .map((p) => `${nameOf(p.heroId)} [${LANE_SHORT[p.assignedLane]}]`)
            .join(" | ")
        : "None"
    }`
  );
  lines.push("");

  lines.push(`🔴 **RED SIDE — ${redName}** (${comparison.red.archetypeLabel})`);
  lines.push(
    `Bans: ${state.redBans.length > 0 ? state.redBans.map(nameOf).join(", ") : "None"}`
  );
  lines.push(
    `Picks: ${
      state.redPicks.length > 0
        ? state.redPicks
            .map((p) => `${nameOf(p.heroId)} [${LANE_SHORT[p.assignedLane]}]`)
            .join(" | ")
        : "None"
    }`
  );
  lines.push("");
  lines.push(
    `Draft Edge: ${blueName} ${comparison.blueWinProb}% vs ${100 - comparison.blueWinProb}% ${redName}`
  );

  return lines.join("\n");
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawPortrait(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | null,
  x: number,
  y: number,
  size: number,
  radius: number,
  fallbackText: string,
  borderColor: string,
  banned = false
) {
  ctx.save();
  roundRect(ctx, x, y, size, size, radius);
  ctx.clip();

  if (img) {
    // Cover-crop anchored toward top
    const scale = Math.max(size / img.width, size / img.height);
    const dw = img.width * scale;
    const dh = img.height * scale;
    const dx = x + (size - dw) / 2;
    const dy = y;
    if (banned) ctx.filter = "grayscale(90%) brightness(65%)";
    ctx.drawImage(img, dx, dy, dw, dh);
    ctx.filter = "none";
  } else {
    ctx.fillStyle = "#16213e";
    ctx.fillRect(x, y, size, size);
    ctx.fillStyle = "#e2e8f0";
    ctx.font = `800 ${Math.round(size * 0.34)}px Inter, Segoe UI, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(fallbackText, x + size / 2, y + size / 2);
  }

  if (banned) {
    ctx.fillStyle = "rgba(127, 29, 29, 0.35)";
    ctx.fillRect(x, y, size, size);
    ctx.strokeStyle = "#ef4444";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x + 4, y + size - 4);
    ctx.lineTo(x + size - 4, y + 4);
    ctx.stroke();
  }
  ctx.restore();

  roundRect(ctx, x, y, size, size, radius);
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

export async function exportDraftAsPng(
  state: DraftState,
  comparison: DraftComparison
): Promise<void> {
  const W = 1400;
  const H = 820;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  // Preload all referenced hero images
  const heroIds = new Set<string>([
    ...state.blueBans,
    ...state.redBans,
    ...state.bluePicks.map((p) => p.heroId),
    ...state.redPicks.map((p) => p.heroId),
  ]);
  const imgMap = new Map<string, HTMLImageElement | null>();
  await Promise.all(
    [...heroIds].map(async (id) => {
      const hero = getHeroById(id);
      const src = hero?.imageUrl || `/heroes/${id}.jpg`;
      imgMap.set(id, await loadImage(src));
    })
  );

  // Background
  ctx.fillStyle = "#050811";
  ctx.fillRect(0, 0, W, H);

  // Subtle Blue / Red / Gold auras
  const gBlue = ctx.createRadialGradient(220, 120, 20, 220, 120, 480);
  gBlue.addColorStop(0, "rgba(59, 130, 246, 0.18)");
  gBlue.addColorStop(1, "rgba(5, 8, 17, 0)");
  ctx.fillStyle = gBlue;
  ctx.fillRect(0, 0, W, H);

  const gRed = ctx.createRadialGradient(W - 220, 120, 20, W - 220, 120, 480);
  gRed.addColorStop(0, "rgba(239, 68, 68, 0.16)");
  gRed.addColorStop(1, "rgba(5, 8, 17, 0)");
  ctx.fillStyle = gRed;
  ctx.fillRect(0, 0, W, H);

  // Header Banner
  roundRect(ctx, 36, 28, W - 72, 86, 18);
  ctx.fillStyle = "rgba(15, 23, 42, 0.92)";
  ctx.fill();
  ctx.strokeStyle = "rgba(212, 163, 55, 0.45)";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = "#facc15";
  ctx.font = "900 13px Inter, Segoe UI, sans-serif";
  ctx.fillText("HOK DRAFT STUDIO · HONOR OF KINGS (GLOBAL) · MADE BY F4DEEE", 62, 58);

  const modeLabel = getModeDisplayName(state.mode);
  const subtitle = state.globalBpEnabled
    ? `${modeLabel}  ·  Global BP Game ${state.gameNumber}/${state.maxGames}  ·  ${META_DATASET.patchVersion}`
    : `${modeLabel}  ·  ${META_DATASET.patchVersion}`;
  ctx.fillStyle = "#f8fafc";
  ctx.font = "800 22px Inter, Segoe UI, sans-serif";
  ctx.fillText(subtitle, 62, 92);

  // Right header: Series score if Global BP
  if (state.globalBpEnabled) {
    const aWins = state.seriesHistory.filter((g) => g.winnerTeamKey === "A").length;
    const bWins = state.seriesHistory.filter((g) => g.winnerTeamKey === "B").length;
    ctx.textAlign = "right";
    ctx.fillStyle = "#fbbf24";
    ctx.font = "800 18px Inter, Segoe UI, sans-serif";
    ctx.fillText(
      `SERIES: ${state.teamAName} ${aWins} – ${bWins} ${state.teamBName}`,
      W - 62,
      80
    );
  }

  const maxBans = getMaxBansPerTeam(state.mode);
  const blueName = getSideTeamName(state, "blue");
  const redName = getSideTeamName(state, "red");

  const drawColumn = (
    side: "blue" | "red",
    x: number,
    teamName: string,
    bans: string[],
    picks: DraftState["bluePicks"],
    archetype: string
  ) => {
    const colW = 646;
    const colY = 136;
    const colH = 568;
    const isBlue = side === "blue";
    const accent = isBlue ? "#60a5fa" : "#fb7185";
    const borderCol = isBlue
      ? "rgba(59, 130, 246, 0.45)"
      : "rgba(239, 68, 68, 0.45)";

    roundRect(ctx, x, colY, colW, colH, 18);
    ctx.fillStyle = "rgba(10, 16, 32, 0.92)";
    ctx.fill();
    ctx.strokeStyle = borderCol;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Side + Team Name Header
    ctx.textAlign = "left";
    ctx.fillStyle = accent;
    ctx.font = "900 12px Inter, Segoe UI, sans-serif";
    ctx.fillText(isBlue ? "BLUE SIDE" : "RED SIDE", x + 22, colY + 30);

    ctx.fillStyle = "#ffffff";
    ctx.font = "800 22px Inter, Segoe UI, sans-serif";
    ctx.fillText(teamName, x + 22, colY + 58);

    ctx.textAlign = "right";
    ctx.fillStyle = "#94a3b8";
    ctx.font = "700 12px Inter, Segoe UI, sans-serif";
    ctx.fillText(archetype, x + colW - 22, colY + 54);

    // Bans row
    ctx.textAlign = "left";
    ctx.fillStyle = "#94a3b8";
    ctx.font = "700 11px Inter, Segoe UI, sans-serif";
    ctx.fillText(`BANS (${bans.length}/${maxBans})`, x + 22, colY + 86);

    const banSize = 54;
    for (let i = 0; i < maxBans; i++) {
      const bx = x + 22 + i * (banSize + 12);
      const by = colY + 96;
      const hid = bans[i];
      const hero = getHeroById(hid);
      if (hero) {
        drawPortrait(
          ctx,
          imgMap.get(hero.id) ?? null,
          bx,
          by,
          banSize,
          10,
          hero.name.slice(0, 2).toUpperCase(),
          "rgba(239, 68, 68, 0.65)",
          true
        );
      } else {
        roundRect(ctx, bx, by, banSize, banSize, 10);
        ctx.fillStyle = "rgba(15, 23, 42, 0.8)";
        ctx.fill();
        ctx.strokeStyle = "#334155";
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.fillStyle = "#475569";
        ctx.font = "700 13px Inter, Segoe UI, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(`B${i + 1}`, bx + banSize / 2, by + banSize / 2);
        ctx.textBaseline = "alphabetic";
      }
    }

    // 5 Picks
    const startY = colY + 170;
    const rowH = 70;
    const gap = 8;

    for (let i = 0; i < 5; i++) {
      const ry = startY + i * (rowH + gap);
      const slot = picks[i];
      const hero = getHeroById(slot?.heroId);

      roundRect(ctx, x + 22, ry, colW - 44, rowH, 12);
      ctx.fillStyle = hero
        ? "rgba(17, 25, 46, 0.96)"
        : "rgba(9, 14, 28, 0.7)";
      ctx.fill();
      ctx.strokeStyle = hero ? "rgba(148, 163, 184, 0.22)" : "#1e293b";
      ctx.lineWidth = 1;
      ctx.stroke();

      if (hero && slot) {
        drawPortrait(
          ctx,
          imgMap.get(hero.id) ?? null,
          x + 32,
          ry + 8,
          54,
          10,
          hero.name.slice(0, 2).toUpperCase(),
          hero.tier === "S+" ? "#fbbf24" : "rgba(255,255,255,0.22)",
          false
        );

        ctx.textAlign = "left";
        ctx.fillStyle = "#ffffff";
        ctx.font = "800 17px Inter, Segoe UI, sans-serif";
        ctx.fillText(hero.name, x + 100, ry + 34);

        ctx.fillStyle = "#94a3b8";
        ctx.font = "600 12px Inter, Segoe UI, sans-serif";
        ctx.fillText(
          `${hero.heroClass} · ${hero.damageType} · Tier ${hero.tier}`,
          x + 100,
          ry + 54
        );

        // Lane badge on right
        const laneText = LANE_SHORT[slot.assignedLane];
        roundRect(ctx, x + colW - 116, ry + 20, 82, 30, 8);
        ctx.fillStyle = "rgba(212, 163, 55, 0.16)";
        ctx.fill();
        ctx.strokeStyle = "rgba(212, 163, 55, 0.45)";
        ctx.stroke();

        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = "#fcd34d";
        ctx.font = "800 12px Inter, Segoe UI, sans-serif";
        ctx.fillText(laneText, x + colW - 75, ry + 35);
        ctx.textBaseline = "alphabetic";
      } else {
        ctx.textAlign = "left";
        ctx.fillStyle = "#475569";
        ctx.font = "700 14px Inter, Segoe UI, sans-serif";
        ctx.fillText(
          `${isBlue ? "B" : "R"}${i + 1} · Open Pick Slot`,
          x + 40,
          ry + 40
        );
      }
    }
  };

  drawColumn(
    "blue",
    36,
    blueName,
    state.blueBans,
    state.bluePicks,
    comparison.blue.archetypeLabel
  );
  drawColumn(
    "red",
    W - 36 - 646,
    redName,
    state.redBans,
    state.redPicks,
    comparison.red.archetypeLabel
  );

  // Bottom Comp Edge Bar
  const footY = 724;
  roundRect(ctx, 36, footY, W - 72, 68, 16);
  ctx.fillStyle = "rgba(15, 23, 42, 0.92)";
  ctx.fill();
  ctx.strokeStyle = "rgba(148, 163, 184, 0.2)";
  ctx.stroke();

  const bProb = comparison.blueWinProb;
  const rProb = 100 - bProb;

  ctx.textAlign = "left";
  ctx.fillStyle = "#60a5fa";
  ctx.font = "800 14px Inter, Segoe UI, sans-serif";
  ctx.fillText(`${blueName} ${bProb}%`, 60, footY + 26);

  ctx.textAlign = "center";
  ctx.fillStyle = "#e2e8f0";
  ctx.font = "700 13px Inter, Segoe UI, sans-serif";
  ctx.fillText(comparison.headline, W / 2, footY + 26);

  ctx.textAlign = "right";
  ctx.fillStyle = "#fb7185";
  ctx.font = "800 14px Inter, Segoe UI, sans-serif";
  ctx.fillText(`${rProb}% ${redName}`, W - 60, footY + 26);

  // Probability bar
  const barX = 60;
  const barY = footY + 40;
  const barW = W - 120;
  const barH = 14;
  roundRect(ctx, barX, barY, barW, barH, 7);
  ctx.save();
  ctx.clip();
  ctx.fillStyle = "#3b82f6";
  ctx.fillRect(barX, barY, (barW * bProb) / 100, barH);
  ctx.fillStyle = "#ef4444";
  ctx.fillRect(barX + (barW * bProb) / 100, barY, (barW * rProb) / 100, barH);
  ctx.restore();

  // Trigger download
  const dataUrl = canvas.toDataURL("image/png");
  const a = document.createElement("a");
  const safeMode = state.mode.replace(/[^a-z0-9-]/gi, "");
  const suffix = state.globalBpEnabled ? `-g${state.gameNumber}` : "";
  a.download = `hok-draft-${safeMode}${suffix}.png`;
  a.href = dataUrl;
  a.click();
}

export function buildCompAnalysisTextSummary(
  state: DraftState,
  comparison: DraftComparison
): string {
  const blueName = getSideTeamName(state, "blue");
  const redName = getSideTeamName(state, "red");
  const nameOf = (id: string) => getHeroById(id)?.name ?? id;
  const rProb = 100 - comparison.blueWinProb;
  const headline = comparison.headline
    .replace("Blue Side", blueName)
    .replace("Red Side", redName);

  const lines: string[] = [];
  lines.push(`**HoK Draft Studio — Comp & Matchups Report**`);
  lines.push(
    `**${blueName}** (${comparison.blue.overallScore}/100 · ${comparison.blueWinProb}%) vs **${redName}** (${comparison.red.overallScore}/100 · ${rProb}%)`
  );
  lines.push(`Headline: ${headline}`);
  lines.push("");

  lines.push(
    `🔵 **${blueName}** — ${comparison.blue.archetypeLabel} | Spikes E:${comparison.blue.powerSpikes.early} M:${comparison.blue.powerSpikes.mid} L:${comparison.blue.powerSpikes.late} | Damage ${comparison.blue.damageSplit.physical}% Phys / ${comparison.blue.damageSplit.magical}% Mag / ${comparison.blue.damageSplit.trueDamage}% True`
  );
  lines.push(
    `Picks: ${
      state.bluePicks.length > 0
        ? state.bluePicks
            .map((p) => `${nameOf(p.heroId)} [${LANE_SHORT[p.assignedLane]}]`)
            .join(" · ")
        : "None"
    }`
  );
  if (comparison.blue.counterItems.length > 0) {
    lines.push(
      `Priority Counter Items: ${comparison.blue.counterItems
        .map((c) => `${c.category} (${c.itemNames.slice(0, 2).join(", ")})`)
        .join(" | ")}`
    );
  }
  lines.push("");

  lines.push(
    `🔴 **${redName}** — ${comparison.red.archetypeLabel} | Spikes E:${comparison.red.powerSpikes.early} M:${comparison.red.powerSpikes.mid} L:${comparison.red.powerSpikes.late} | Damage ${comparison.red.damageSplit.physical}% Phys / ${comparison.red.damageSplit.magical}% Mag / ${comparison.red.damageSplit.trueDamage}% True`
  );
  lines.push(
    `Picks: ${
      state.redPicks.length > 0
        ? state.redPicks
            .map((p) => `${nameOf(p.heroId)} [${LANE_SHORT[p.assignedLane]}]`)
            .join(" · ")
        : "None"
    }`
  );
  if (comparison.red.counterItems.length > 0) {
    lines.push(
      `Priority Counter Items: ${comparison.red.counterItems
        .map((c) => `${c.category} (${c.itemNames.slice(0, 2).join(", ")})`)
        .join(" | ")}`
    );
  }
  lines.push("");

  lines.push("**5-Lane Matchups:**");
  for (const lm of comparison.laneMatchups) {
    const bH = lm.blueHero?.name ?? "TBD";
    const rH = lm.redHero?.name ?? "TBD";
    const edge =
      lm.advantage === "blue"
        ? `${blueName} Edge`
        : lm.advantage === "red"
        ? `${redName} Edge`
        : lm.advantage === "even"
        ? "Even"
        : "Pending";
    lines.push(`- ${lm.lane}: ${bH} vs ${rH} → **${edge}**`);
  }

  if (comparison.crossCounters.length > 0) {
    lines.push("");
    lines.push("**Key Cross-Lane Counters:**");
    for (const cc of comparison.crossCounters.slice(0, 6)) {
      const side = cc.attackerSide === "blue" ? "🔵" : "🔴";
      lines.push(
        `- ${side} ${nameOf(cc.attackerId)} counters ${nameOf(cc.targetId)} (${cc.weight >= 9 ? "Hard" : "Strong"})`
      );
    }
  }

  return lines.join("\n");
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 3
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let cur = "";
  for (const word of words) {
    const test = cur ? `${cur} ${word}` : word;
    if (ctx.measureText(test).width <= maxWidth) {
      cur = test;
    } else {
      if (cur) lines.push(cur);
      cur = word;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (cur && lines.length < maxLines) lines.push(cur);
  // Truncate last line with ellipsis if words remain
  if (lines.length === maxLines) {
    let last = lines[maxLines - 1];
    while (ctx.measureText(last).width > maxWidth && last.length > 4) {
      last = `${last.slice(0, -2)}…`;
    }
    lines[maxLines - 1] = last;
  }
  return lines;
}

const COMP_STAT_ROWS: { key: keyof HeroRatings; label: string }[] = [
  { key: "engage", label: "Engage" },
  { key: "cc", label: "Hard CC" },
  { key: "durability", label: "Frontline" },
  { key: "burst", label: "Burst" },
  { key: "sustainedDps", label: "Sustained DPS" },
  { key: "peel", label: "Carry Peel" },
  { key: "mobility", label: "Mobility" },
  { key: "waveClear", label: "Waveclear" },
];

function getPeakPhase(spikes: { early: number; mid: number; late: number }): string {
  if (spikes.early === 0 && spikes.mid === 0 && spikes.late === 0) return "TBD";
  if (spikes.early >= spikes.mid && spikes.early >= spikes.late) return "Early Tempo";
  if (spikes.late >= spikes.mid && spikes.late >= spikes.early) return "Late Scaling";
  return "Mid Spike";
}

export async function exportCompReportAsPng(
  state: DraftState,
  comparison: DraftComparison
): Promise<void> {
  const W = 1400;
  const PAD = 36;
  const GAP = 20;
  const HALF_W = (W - PAD * 2 - GAP) / 2;

  const blueName = getSideTeamName(state, "blue");
  const redName = getSideTeamName(state, "red");
  const bProb = comparison.blueWinProb;
  const rProb = 100 - bProb;
  const nameOf = (id: string) => getHeroById(id)?.name ?? id;

  // 1. Preload all referenced hero portraits + official counter-item icons
  const heroIds = new Set<string>([
    ...state.bluePicks.map((p) => p.heroId),
    ...state.redPicks.map((p) => p.heroId),
    ...comparison.crossCounters.flatMap((c) => [c.attackerId, c.targetId]),
    ...comparison.blue.activeSynergies.flatMap((s) => [s.heroAId, s.heroBId]),
    ...comparison.red.activeSynergies.flatMap((s) => [s.heroAId, s.heroBId]),
    ...comparison.blue.counterItems.flatMap((ci) => ci.targetHeroIds),
    ...comparison.red.counterItems.flatMap((ci) => ci.targetHeroIds),
  ]);
  const itemNames = new Set<string>([
    ...comparison.blue.counterItems.flatMap((ci) => ci.itemNames),
    ...comparison.red.counterItems.flatMap((ci) => ci.itemNames),
  ]);

  const heroImgMap = new Map<string, HTMLImageElement | null>();
  const itemImgMap = new Map<string, HTMLImageElement | null>();

  await Promise.all([
    ...[...heroIds].map(async (id) => {
      const hero = getHeroById(id);
      const src = hero?.imageUrl || `/heroes/${id}.jpg`;
      heroImgMap.set(id, await loadImage(src));
    }),
    ...[...itemNames].map(async (itemName) => {
      const item = getItemByName(itemName);
      if (item?.imageUrl) {
        itemImgMap.set(itemName, await loadImage(item.imageUrl));
      }
    }),
  ]);

  // 2. Compute dynamic section heights so ZERO analysis content is clipped!
  const headerH = 66;
  const faceOffH = 228;
  const laneH = 54 + comparison.laneMatchups.length * 64 + 14;

  const shownCounters = comparison.crossCounters.slice(0, 8);
  const countersListH =
    shownCounters.length > 0 ? shownCounters.length * 54 : 74;
  const blueSyns = comparison.blue.activeSynergies.slice(0, 5);
  const redSyns = comparison.red.activeSynergies.slice(0, 5);
  const synRows = Math.max(blueSyns.length, redSyns.length, 1);
  const synergiesListH = 28 + synRows * 58;
  const sec3H = Math.max(countersListH, synergiesListH) + 64;

  const sec4H = 382; // 8-stat bars (left) | Power Spike Curve + Damage Split (right)

  const measureBlueprintHeight = (analysis: DraftComparison["blue"]) => {
    let h = 60; // header
    h += 24 + Math.max(1, analysis.winConditions.length) * 26 + 14;
    if (analysis.weaknesses.length > 0) {
      h += 24 + analysis.weaknesses.length * 26 + 14;
    }
    if (analysis.counterItems.length > 0) {
      h += 24 + analysis.counterItems.length * 102 + 12;
    }
    return Math.max(260, h);
  };
  const sec5H = Math.max(
    measureBlueprintHeight(comparison.blue),
    measureBlueprintHeight(comparison.red)
  );

  const footerH = 44;
  const H =
    headerH +
    faceOffH +
    GAP +
    laneH +
    GAP +
    sec3H +
    GAP +
    sec4H +
    GAP +
    sec5H +
    footerH +
    20;

  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  // Background + subtle Blue/Red/Gold esports glow
  ctx.fillStyle = "#050811";
  ctx.fillRect(0, 0, W, H);

  const gBlue = ctx.createRadialGradient(220, 160, 20, 220, 160, 560);
  gBlue.addColorStop(0, "rgba(59, 130, 246, 0.16)");
  gBlue.addColorStop(1, "rgba(5, 8, 17, 0)");
  ctx.fillStyle = gBlue;
  ctx.fillRect(0, 0, W, H);

  const gRed = ctx.createRadialGradient(W - 220, 160, 20, W - 220, 160, 560);
  gRed.addColorStop(0, "rgba(239, 68, 68, 0.16)");
  gRed.addColorStop(1, "rgba(5, 8, 17, 0)");
  ctx.fillStyle = gRed;
  ctx.fillRect(0, 0, W, H);

  // Subtle grid texture
  ctx.strokeStyle = "rgba(148, 163, 184, 0.035)";
  ctx.lineWidth = 1;
  for (let gx = 0; gx < W; gx += 48) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, H);
    ctx.stroke();
  }
  for (let gy = 0; gy < H; gy += 48) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(W, gy);
    ctx.stroke();
  }

  // ==================== HEADER ====================
  ctx.textAlign = "left";
  ctx.fillStyle = "#facc15";
  ctx.font = "900 22px Inter, Segoe UI, sans-serif";
  ctx.fillText("HOK DRAFT STUDIO · FULL COMP & MATCHUPS ANALYSIS", PAD, 42);

  ctx.textAlign = "right";
  ctx.fillStyle = "#94a3b8";
  ctx.font = "700 13px Inter, Segoe UI, sans-serif";
  ctx.fillText(
    `${META_DATASET.patchVersion} · ${getModeDisplayName(state.mode)}${
      state.globalBpEnabled ? ` · Game ${state.gameNumber}/${state.maxGames}` : ""
    } · Made by F4deee`,
    W - PAD,
    40
  );

  // ==================== SECTION 1: 5V5 FACE-OFF & DRAFT EDGE ====================
  let curY = headerH;
  roundRect(ctx, PAD, curY, W - PAD * 2, faceOffH, 18);
  ctx.fillStyle = "rgba(15, 23, 42, 0.92)";
  ctx.fill();
  ctx.strokeStyle = "rgba(212, 163, 55, 0.45)";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Blue Side Sub-Card
  roundRect(ctx, PAD + 18, curY + 16, 540, 128, 14);
  ctx.fillStyle = "rgba(30, 58, 138, 0.16)";
  ctx.fill();
  ctx.strokeStyle = "rgba(59, 130, 246, 0.35)";
  ctx.stroke();

  ctx.textAlign = "left";
  ctx.fillStyle = "#60a5fa";
  ctx.font = "900 18px Inter, Segoe UI, sans-serif";
  ctx.fillText(blueName.slice(0, 24), PAD + 34, curY + 42);
  ctx.fillStyle = "#93c5fd";
  ctx.font = "600 12px Inter, Segoe UI, sans-serif";
  ctx.fillText(
    `${comparison.blue.archetypeLabel} · ${getPeakPhase(comparison.blue.powerSpikes)}`,
    PAD + 34,
    curY + 60
  );

  ctx.textAlign = "right";
  ctx.fillStyle = "#60a5fa";
  ctx.font = "900 26px Inter, Segoe UI, sans-serif";
  ctx.fillText(String(comparison.blue.overallScore), PAD + 542, curY + 48);
  ctx.fillStyle = "#94a3b8";
  ctx.font = "700 9px Inter, Segoe UI, sans-serif";
  ctx.fillText("SCORE", PAD + 542, curY + 60);

  state.bluePicks.slice(0, 5).forEach((p, i) => {
    const hero = getHeroById(p.heroId);
    const px = PAD + 34 + i * 102;
    drawPortrait(
      ctx,
      heroImgMap.get(p.heroId) ?? null,
      px,
      curY + 72,
      46,
      10,
      (hero?.name ?? "?").slice(0, 2),
      "#3b82f6"
    );
    ctx.textAlign = "center";
    ctx.fillStyle = "#e2e8f0";
    ctx.font = "700 10px Inter, Segoe UI, sans-serif";
    ctx.fillText((hero?.name ?? p.heroId).slice(0, 10), px + 23, curY + 131);
  });

  // Red Side Sub-Card
  const redBoxX = W - PAD - 18 - 540;
  roundRect(ctx, redBoxX, curY + 16, 540, 128, 14);
  ctx.fillStyle = "rgba(136, 19, 55, 0.16)";
  ctx.fill();
  ctx.strokeStyle = "rgba(244, 63, 94, 0.35)";
  ctx.stroke();

  ctx.textAlign = "right";
  ctx.fillStyle = "#fb7185";
  ctx.font = "900 18px Inter, Segoe UI, sans-serif";
  ctx.fillText(redName.slice(0, 24), redBoxX + 524, curY + 42);
  ctx.fillStyle = "#fda4af";
  ctx.font = "600 12px Inter, Segoe UI, sans-serif";
  ctx.fillText(
    `${comparison.red.archetypeLabel} · ${getPeakPhase(comparison.red.powerSpikes)}`,
    redBoxX + 524,
    curY + 60
  );

  ctx.textAlign = "left";
  ctx.fillStyle = "#fb7185";
  ctx.font = "900 26px Inter, Segoe UI, sans-serif";
  ctx.fillText(String(comparison.red.overallScore), redBoxX + 16, curY + 48);
  ctx.fillStyle = "#94a3b8";
  ctx.font = "700 9px Inter, Segoe UI, sans-serif";
  ctx.fillText("SCORE", redBoxX + 16, curY + 60);

  state.redPicks.slice(0, 5).forEach((p, i) => {
    const hero = getHeroById(p.heroId);
    const px = redBoxX + 18 + i * 102;
    drawPortrait(
      ctx,
      heroImgMap.get(p.heroId) ?? null,
      px,
      curY + 72,
      46,
      10,
      (hero?.name ?? "?").slice(0, 2),
      "#ef4444"
    );
    ctx.textAlign = "center";
    ctx.fillStyle = "#e2e8f0";
    ctx.font = "700 10px Inter, Segoe UI, sans-serif";
    ctx.fillText((hero?.name ?? p.heroId).slice(0, 10), px + 23, curY + 131);
  });

  // Center VS badge
  ctx.textAlign = "center";
  ctx.fillStyle = "#facc15";
  ctx.font = "900 14px Inter, Segoe UI, sans-serif";
  ctx.fillText("VS", W / 2, curY + 72);
  ctx.fillStyle = "#f8fafc";
  ctx.font = "900 18px Inter, Segoe UI, sans-serif";
  ctx.fillText(`${bProb}% · ${rProb}%`, W / 2, curY + 98);

  // Win Edge Bar + Headline + Key Battleground
  const resolvedHeadline = comparison.headline
    .replace("Blue Side", blueName)
    .replace("Red Side", redName);
  ctx.textAlign = "left";
  ctx.fillStyle = "#ffffff";
  ctx.font = "800 14px Inter, Segoe UI, sans-serif";
  ctx.fillText(resolvedHeadline, PAD + 22, curY + 168);

  ctx.textAlign = "right";
  ctx.fillStyle = "#60a5fa";
  ctx.font = "800 12px Inter, Segoe UI, sans-serif";
  ctx.fillText(`${blueName} ${bProb}%  /  ${redName} ${rProb}%`, W - PAD - 22, curY + 168);

  const pbX = PAD + 22;
  const pbY = curY + 178;
  const pbW = W - PAD * 2 - 44;
  roundRect(ctx, pbX, pbY, pbW, 13, 7);
  ctx.save();
  ctx.clip();
  ctx.fillStyle = "#3b82f6";
  ctx.fillRect(pbX, pbY, (pbW * bProb) / 100, 13);
  ctx.fillStyle = "#ef4444";
  ctx.fillRect(pbX + (pbW * bProb) / 100, pbY, (pbW * rProb) / 100, 13);
  ctx.restore();
  ctx.fillStyle = "rgba(255,255,255,0.45)";
  ctx.fillRect(pbX + pbW / 2 - 1, pbY, 2, 13);

  ctx.textAlign = "left";
  ctx.fillStyle = "#fde68a";
  ctx.font = "800 12px Inter, Segoe UI, sans-serif";
  const kbText = comparison.keyBattleground
    .replace("Blue", blueName)
    .replace("Red", redName);
  ctx.fillText(`Key Battleground: ${kbText}`, PAD + 22, curY + 212);

  // ==================== SECTION 2: 5-LANE HEAD-TO-HEAD MATCHUPS ====================
  curY += faceOffH + GAP;
  roundRect(ctx, PAD, curY, W - PAD * 2, laneH, 16);
  ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
  ctx.fill();
  ctx.strokeStyle = "rgba(148, 163, 184, 0.2)";
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.textAlign = "left";
  ctx.fillStyle = "#facc15";
  ctx.font = "800 14px Inter, Segoe UI, sans-serif";
  ctx.fillText("5-LANE HEAD-TO-HEAD MATCHUPS", PAD + 22, curY + 32);

  comparison.laneMatchups.forEach((m, idx) => {
    const ry = curY + 48 + idx * 64;
    roundRect(ctx, PAD + 18, ry, W - PAD * 2 - 36, 56, 12);
    ctx.fillStyle =
      m.advantage === "blue"
        ? "rgba(30, 58, 138, 0.16)"
        : m.advantage === "red"
        ? "rgba(136, 19, 55, 0.16)"
        : "rgba(7, 11, 23, 0.85)";
    ctx.fill();
    ctx.strokeStyle =
      m.advantage === "blue"
        ? "rgba(59, 130, 246, 0.3)"
        : m.advantage === "red"
        ? "rgba(244, 63, 94, 0.3)"
        : "rgba(51, 65, 85, 0.6)";
    ctx.stroke();

    // Lane Label
    ctx.textAlign = "left";
    ctx.fillStyle = "#fde68a";
    ctx.font = "900 12px Inter, Segoe UI, sans-serif";
    ctx.fillText(m.lane.toUpperCase(), PAD + 34, ry + 32);

    // Blue Hero
    const faceX = PAD + 140;
    if (m.blueHero) {
      drawPortrait(
        ctx,
        heroImgMap.get(m.blueHero.id) ?? null,
        faceX,
        ry + 9,
        36,
        8,
        m.blueHero.name.slice(0, 2),
        "#3b82f6"
      );
    }
    ctx.fillStyle = "#bfdbfe";
    ctx.font = "800 12px Inter, Segoe UI, sans-serif";
    ctx.fillText(m.blueHero?.name ?? "TBD", faceX + 46, ry + 26);
    if (m.blueHero) {
      ctx.fillStyle = "#facc15";
      ctx.font = "800 10px Inter, Segoe UI, sans-serif";
      ctx.fillText(m.blueHero.tier, faceX + 46, ry + 41);
    }

    // Center Tug-of-War Meter + Edge Label
    const centerX = faceX + 265;
    const edgeText =
      m.advantage === "blue"
        ? `${blueName.slice(0, 10)} Edge`
        : m.advantage === "red"
        ? `${redName.slice(0, 10)} Edge`
        : m.advantage === "even"
        ? "Even"
        : "Pending";
    ctx.textAlign = "center";
    ctx.fillStyle =
      m.advantage === "blue"
        ? "#60a5fa"
        : m.advantage === "red"
        ? "#fb7185"
        : "#cbd5e1";
    ctx.font = "900 11px Inter, Segoe UI, sans-serif";
    ctx.fillText(edgeText, centerX, ry + 22);

    const meterW = 160;
    const meterX = centerX - meterW / 2;
    const meterY = ry + 32;
    roundRect(ctx, meterX, meterY, meterW, 7, 4);
    ctx.fillStyle = "#050811";
    ctx.fill();
    const shiftPx = Math.min(meterW / 2 - 2, Math.abs(m.scoreDelta) * 2.8);
    if (m.scoreDelta > 0) {
      ctx.fillStyle = "#60a5fa";
      ctx.fillRect(centerX - shiftPx, meterY, shiftPx, 7);
    } else if (m.scoreDelta < 0) {
      ctx.fillStyle = "#fb7185";
      ctx.fillRect(centerX, meterY, shiftPx, 7);
    }
    ctx.fillStyle = "#64748b";
    ctx.fillRect(centerX - 0.5, meterY, 1, 7);

    // Red Hero
    const redHeroX = faceX + 494;
    if (m.redHero) {
      drawPortrait(
        ctx,
        heroImgMap.get(m.redHero.id) ?? null,
        redHeroX,
        ry + 9,
        36,
        8,
        m.redHero.name.slice(0, 2),
        "#ef4444"
      );
    }
    ctx.textAlign = "right";
    ctx.fillStyle = "#fecdd3";
    ctx.font = "800 12px Inter, Segoe UI, sans-serif";
    ctx.fillText(m.redHero?.name ?? "TBD", redHeroX - 10, ry + 26);
    if (m.redHero) {
      ctx.fillStyle = "#facc15";
      ctx.font = "800 10px Inter, Segoe UI, sans-serif";
      ctx.fillText(m.redHero.tier, redHeroX - 10, ry + 41);
    }

    // Lane Tip (wrapped cleanly)
    const tipX = redHeroX + 54;
    const tipMaxW = W - PAD - 30 - tipX;
    ctx.textAlign = "left";
    ctx.fillStyle = "#cbd5e1";
    ctx.font = "500 11px Inter, Segoe UI, sans-serif";
    const tipLines = wrapText(ctx, m.tip, tipMaxW, 2);
    tipLines.forEach((line, li) => {
      ctx.fillText(line, tipX, ry + (tipLines.length === 1 ? 32 : 24 + li * 16));
    });
  });

  // ==================== SECTION 3: CROSS-LANE COUNTERS | ACTIVE SYNERGIES ====================
  curY += laneH + GAP;

  // Left Card: 5v5 Cross-Lane Counters
  roundRect(ctx, PAD, curY, HALF_W, sec3H, 16);
  ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
  ctx.fill();
  ctx.strokeStyle = "rgba(148, 163, 184, 0.2)";
  ctx.stroke();

  ctx.textAlign = "left";
  ctx.fillStyle = "#facc15";
  ctx.font = "800 14px Inter, Segoe UI, sans-serif";
  ctx.fillText("5V5 CROSS-LANE COUNTERS", PAD + 22, curY + 32);

  const bCcCount = comparison.crossCounters.filter((c) => c.attackerSide === "blue").length;
  const rCcCount = comparison.crossCounters.filter((c) => c.attackerSide === "red").length;
  ctx.textAlign = "right";
  ctx.fillStyle = "#94a3b8";
  ctx.font = "800 12px Inter, Segoe UI, sans-serif";
  ctx.fillText(`${bCcCount} Blue vs ${rCcCount} Red`, PAD + HALF_W - 22, curY + 32);

  if (shownCounters.length === 0) {
    ctx.textAlign = "center";
    ctx.fillStyle = "#64748b";
    ctx.font = "600 12px Inter, Segoe UI, sans-serif";
    ctx.fillText(
      "No major cross-lane counters detected for this draft.",
      PAD + HALF_W / 2,
      curY + 86
    );
  } else {
    shownCounters.forEach((c, i) => {
      const cy = curY + 48 + i * 54;
      const isBlue = c.attackerSide === "blue";
      roundRect(ctx, PAD + 18, cy, HALF_W - 36, 46, 10);
      ctx.fillStyle = isBlue
        ? "rgba(30, 58, 138, 0.16)"
        : "rgba(136, 19, 55, 0.16)";
      ctx.fill();
      ctx.strokeStyle = isBlue
        ? "rgba(59, 130, 246, 0.3)"
        : "rgba(244, 63, 94, 0.3)";
      ctx.stroke();

      drawPortrait(
        ctx,
        heroImgMap.get(c.attackerId) ?? null,
        PAD + 28,
        cy + 7,
        32,
        7,
        nameOf(c.attackerId).slice(0, 2),
        isBlue ? "#3b82f6" : "#ef4444"
      );
      ctx.textAlign = "center";
      ctx.fillStyle = isBlue ? "#60a5fa" : "#fb7185";
      ctx.font = "900 12px Inter, Segoe UI, sans-serif";
      ctx.fillText("▶", PAD + 70, cy + 27);
      drawPortrait(
        ctx,
        heroImgMap.get(c.targetId) ?? null,
        PAD + 80,
        cy + 7,
        32,
        7,
        nameOf(c.targetId).slice(0, 2),
        isBlue ? "#ef4444" : "#3b82f6"
      );

      ctx.textAlign = "left";
      ctx.fillStyle = "#ffffff";
      ctx.font = "800 12px Inter, Segoe UI, sans-serif";
      ctx.fillText(
        `${nameOf(c.attackerId)} counters ${nameOf(c.targetId)}`,
        PAD + 122,
        cy + 20
      );

      const tag = c.weight >= 9 ? "HARD" : c.weight >= 8 ? "STRONG" : "EDGE";
      ctx.textAlign = "right";
      ctx.fillStyle =
        c.weight >= 9 ? "#fda4af" : c.weight >= 8 ? "#fcd34d" : "#cbd5e1";
      ctx.font = "900 10px Inter, Segoe UI, sans-serif";
      ctx.fillText(tag, PAD + HALF_W - 28, cy + 20);

      ctx.textAlign = "left";
      ctx.fillStyle = "#94a3b8";
      ctx.font = "500 10.5px Inter, Segoe UI, sans-serif";
      const rLines = wrapText(ctx, c.reason, HALF_W - 156, 1);
      ctx.fillText(rLines[0] ?? "", PAD + 122, cy + 37);
    });
  }

  // Right Card: Active Team Synergies
  const rightX = PAD + HALF_W + GAP;
  roundRect(ctx, rightX, curY, HALF_W, sec3H, 16);
  ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
  ctx.fill();
  ctx.strokeStyle = "rgba(148, 163, 184, 0.2)";
  ctx.stroke();

  ctx.textAlign = "left";
  ctx.fillStyle = "#34d399";
  ctx.font = "800 14px Inter, Segoe UI, sans-serif";
  ctx.fillText("ACTIVE TEAM SYNERGIES", rightX + 22, curY + 32);

  const subColW = (HALF_W - 48) / 2;
  const drawSynCol = (
    sx: number,
    title: string,
    titleCol: string,
    borderCol: string,
    list: DraftComparison["blue"]["activeSynergies"]
  ) => {
    ctx.textAlign = "left";
    ctx.fillStyle = titleCol;
    ctx.font = "800 11px Inter, Segoe UI, sans-serif";
    ctx.fillText(`${title.toUpperCase()} COMBOS`, sx, curY + 56);

    if (list.length === 0) {
      roundRect(ctx, sx, curY + 66, subColW, 48, 10);
      ctx.fillStyle = "rgba(7, 11, 23, 0.7)";
      ctx.fill();
      ctx.strokeStyle = "rgba(51, 65, 85, 0.5)";
      ctx.stroke();
      ctx.fillStyle = "#64748b";
      ctx.font = "600 11px Inter, Segoe UI, sans-serif";
      ctx.fillText("No active duo combos.", sx + 12, curY + 94);
      return;
    }

    list.forEach((syn, idx) => {
      const sy = curY + 66 + idx * 58;
      roundRect(ctx, sx, sy, subColW, 50, 10);
      ctx.fillStyle = "rgba(7, 11, 23, 0.85)";
      ctx.fill();
      ctx.strokeStyle = borderCol;
      ctx.stroke();

      drawPortrait(
        ctx,
        heroImgMap.get(syn.heroAId) ?? null,
        sx + 8,
        sy + 9,
        28,
        6,
        nameOf(syn.heroAId).slice(0, 2),
        titleCol
      );
      drawPortrait(
        ctx,
        heroImgMap.get(syn.heroBId) ?? null,
        sx + 44,
        sy + 9,
        28,
        6,
        nameOf(syn.heroBId).slice(0, 2),
        titleCol
      );
      ctx.textAlign = "left";
      ctx.fillStyle = "#ffffff";
      ctx.font = "800 11px Inter, Segoe UI, sans-serif";
      ctx.fillText(
        `${nameOf(syn.heroAId)} + ${nameOf(syn.heroBId)}`.slice(0, 26),
        sx + 80,
        sy + 21
      );
      ctx.fillStyle = "#94a3b8";
      ctx.font = "500 10px Inter, Segoe UI, sans-serif";
      const sLines = wrapText(ctx, syn.reason, subColW - 88, 1);
      ctx.fillText(sLines[0] ?? "", sx + 80, sy + 38);
    });
  };

  drawSynCol(
    rightX + 18,
    blueName,
    "#60a5fa",
    "rgba(59, 130, 246, 0.3)",
    blueSyns
  );
  drawSynCol(
    rightX + 30 + subColW,
    redName,
    "#fb7185",
    "rgba(244, 63, 94, 0.3)",
    redSyns
  );

  // ==================== SECTION 4: 8-STAT COMP PROFILE | POWER SPIKE CURVE + DAMAGE SPLIT ====================
  curY += sec3H + GAP;

  // Left: 8-Stat Comp Profile Comparison
  roundRect(ctx, PAD, curY, HALF_W, sec4H, 16);
  ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
  ctx.fill();
  ctx.strokeStyle = "rgba(148, 163, 184, 0.2)";
  ctx.stroke();

  ctx.textAlign = "left";
  ctx.fillStyle = "#facc15";
  ctx.font = "800 14px Inter, Segoe UI, sans-serif";
  ctx.fillText("COMP PROFILE COMPARISON (8 STATS)", PAD + 22, curY + 32);

  ctx.textAlign = "right";
  ctx.fillStyle = "#60a5fa";
  ctx.font = "800 11px Inter, Segoe UI, sans-serif";
  ctx.fillText(`${blueName}  vs  ${redName}`, PAD + HALF_W - 22, curY + 32);

  COMP_STAT_ROWS.forEach((row, idx) => {
    const sy = curY + 62 + idx * 38;
    const bVal = comparison.blue.ratings[row.key];
    const rVal = comparison.red.ratings[row.key];
    const cx = PAD + HALF_W / 2;
    const barW = 190;

    // Label center
    ctx.textAlign = "center";
    ctx.fillStyle = "#cbd5e1";
    ctx.font = "800 11px Inter, Segoe UI, sans-serif";
    ctx.fillText(row.label.toUpperCase(), cx, sy + 4);

    // Blue value + bar (right-aligned toward center)
    const bBarEnd = cx - 68;
    const bBarStart = bBarEnd - barW;
    roundRect(ctx, bBarStart, sy - 5, barW, 10, 5);
    ctx.fillStyle = "#050811";
    ctx.fill();
    const bFillW = Math.min(barW, (bVal / 10) * barW);
    roundRect(ctx, bBarEnd - bFillW, sy - 5, bFillW, 10, 5);
    ctx.fillStyle = bVal >= rVal ? "#60a5fa" : "rgba(59, 130, 246, 0.65)";
    ctx.fill();

    ctx.textAlign = "right";
    ctx.fillStyle = bVal >= rVal ? "#93c5fd" : "#94a3b8";
    ctx.font = "800 12px Inter, Segoe UI, sans-serif";
    ctx.fillText(String(bVal), bBarStart - 10, sy + 4);

    // Red value + bar (left-aligned from center)
    const rBarStart = cx + 68;
    roundRect(ctx, rBarStart, sy - 5, barW, 10, 5);
    ctx.fillStyle = "#050811";
    ctx.fill();
    const rFillW = Math.min(barW, (rVal / 10) * barW);
    roundRect(ctx, rBarStart, sy - 5, rFillW, 10, 5);
    ctx.fillStyle = rVal >= bVal ? "#fb7185" : "rgba(239, 68, 68, 0.65)";
    ctx.fill();

    ctx.textAlign = "left";
    ctx.fillStyle = rVal >= bVal ? "#fda4af" : "#94a3b8";
    ctx.font = "800 12px Inter, Segoe UI, sans-serif";
    ctx.fillText(String(rVal), rBarStart + barW + 10, sy + 4);
  });

  // Right Top: Power Spike Curve (h=214)
  const spikeH = 214;
  roundRect(ctx, rightX, curY, HALF_W, spikeH, 16);
  ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
  ctx.fill();
  ctx.strokeStyle = "rgba(148, 163, 184, 0.2)";
  ctx.stroke();

  ctx.textAlign = "left";
  ctx.fillStyle = "#facc15";
  ctx.font = "800 14px Inter, Segoe UI, sans-serif";
  ctx.fillText("POWER SPIKE CURVE", rightX + 22, curY + 32);

  const chartL = rightX + 64;
  const chartR = rightX + HALF_W - 48;
  const chartT = curY + 52;
  const chartB = curY + 178;
  const xs = [chartL, (chartL + chartR) / 2, chartR];
  const toY = (v: number) =>
    chartB - (Math.max(0, Math.min(10, v)) / 10) * (chartB - chartT);

  // Grid lines
  [2, 5, 8, 10].forEach((lvl) => {
    const gy = toY(lvl);
    ctx.strokeStyle = "rgba(148, 163, 184, 0.14)";
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(chartL - 12, gy);
    ctx.lineTo(chartR + 12, gy);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.textAlign = "right";
    ctx.fillStyle = "#64748b";
    ctx.font = "700 10px Inter, Segoe UI, sans-serif";
    ctx.fillText(String(lvl), chartL - 18, gy + 3);
  });

  const bSpikes = [
    comparison.blue.powerSpikes.early,
    comparison.blue.powerSpikes.mid,
    comparison.blue.powerSpikes.late,
  ];
  const rSpikes = [
    comparison.red.powerSpikes.early,
    comparison.red.powerSpikes.mid,
    comparison.red.powerSpikes.late,
  ];

  // Translucent area fills
  const drawSpikeSeries = (
    vals: number[],
    strokeColor: string,
    fillRgba: string,
    labelOffset: number,
    labelColor: string
  ) => {
    ctx.beginPath();
    ctx.moveTo(xs[0], chartB);
    vals.forEach((v, i) => ctx.lineTo(xs[i], toY(v)));
    ctx.lineTo(xs[2], chartB);
    ctx.closePath();
    ctx.fillStyle = fillRgba;
    ctx.fill();

    ctx.beginPath();
    vals.forEach((v, i) => {
      if (i === 0) ctx.moveTo(xs[i], toY(v));
      else ctx.lineTo(xs[i], toY(v));
    });
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = 3.5;
    ctx.stroke();

    vals.forEach((v, i) => {
      const py = toY(v);
      ctx.beginPath();
      ctx.arc(xs[i], py, 5.5, 0, Math.PI * 2);
      ctx.fillStyle = strokeColor;
      ctx.fill();
      ctx.strokeStyle = "#050811";
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.textAlign = "center";
      ctx.fillStyle = labelColor;
      ctx.font = "800 12px Inter, Segoe UI, sans-serif";
      ctx.fillText(String(v), xs[i], py + labelOffset);
    });
  };

  drawSpikeSeries(bSpikes, "#60a5fa", "rgba(59, 130, 246, 0.2)", -10, "#93c5fd");
  drawSpikeSeries(rSpikes, "#fb7185", "rgba(239, 68, 68, 0.16)", 18, "#fda4af");

  ctx.textAlign = "center";
  ctx.fillStyle = "#94a3b8";
  ctx.font = "700 11px Inter, Segoe UI, sans-serif";
  ctx.fillText("Early (0-4m)", xs[0], chartB + 20);
  ctx.fillText("Mid (4-10m)", xs[1], chartB + 20);
  ctx.fillText("Late (10m+)", xs[2], chartB + 20);

  // Right Bottom: Damage Profile Split (h=152)
  const dmgY = curY + spikeH + 16;
  const dmgH = sec4H - spikeH - 16;
  roundRect(ctx, rightX, dmgY, HALF_W, dmgH, 16);
  ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
  ctx.fill();
  ctx.strokeStyle = "rgba(148, 163, 184, 0.2)";
  ctx.stroke();

  ctx.textAlign = "left";
  ctx.fillStyle = "#facc15";
  ctx.font = "800 13px Inter, Segoe UI, sans-serif";
  ctx.fillText("DAMAGE PROFILE SPLIT (AD / AP / TRUE)", rightX + 22, dmgY + 30);

  [
    { name: blueName, split: comparison.blue.damageSplit, col: "#60a5fa", y: dmgY + 58 },
    { name: redName, split: comparison.red.damageSplit, col: "#fb7185", y: dmgY + 108 },
  ].forEach((row) => {
    ctx.textAlign = "left";
    ctx.fillStyle = row.col;
    ctx.font = "800 12px Inter, Segoe UI, sans-serif";
    ctx.fillText(row.name, rightX + 22, row.y);

    ctx.textAlign = "right";
    ctx.fillStyle = "#cbd5e1";
    ctx.font = "700 11px Inter, Segoe UI, sans-serif";
    ctx.fillText(
      `AD ${row.split.physical}%  ·  AP ${row.split.magical}%  ·  True ${row.split.trueDamage}%`,
      rightX + HALF_W - 22,
      row.y
    );

    const bx = rightX + 22;
    const by = row.y + 10;
    const bw = HALF_W - 44;
    roundRect(ctx, bx, by, bw, 12, 6);
    ctx.save();
    ctx.clip();
    const wPhys = (bw * row.split.physical) / 100;
    const wMag = (bw * row.split.magical) / 100;
    const wTrue = Math.max(0, bw - wPhys - wMag);
    ctx.fillStyle = "#f97316";
    ctx.fillRect(bx, by, wPhys, 12);
    ctx.fillStyle = "#38bdf8";
    ctx.fillRect(bx + wPhys, by, wMag, 12);
    ctx.fillStyle = "#facc15";
    ctx.fillRect(bx + wPhys + wMag, by, wTrue, 12);
    ctx.restore();
  });

  // ==================== SECTION 5: BLUE & RED BLUEPRINTS (WIN CONS, VULNERABILITIES & VISUAL COUNTER ITEMS) ====================
  curY += sec4H + GAP;

  const drawFullBlueprint = (
    x: number,
    title: string,
    accent: string,
    borderCol: string,
    analysis: DraftComparison["blue"]
  ) => {
    roundRect(ctx, x, curY, HALF_W, sec5H, 16);
    ctx.fillStyle = "rgba(15, 23, 42, 0.92)";
    ctx.fill();
    ctx.strokeStyle = borderCol;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Top accent bar
    roundRect(ctx, x + 1, curY + 1, HALF_W - 2, 5, 3);
    ctx.fillStyle = accent;
    ctx.fill();

    ctx.textAlign = "left";
    ctx.fillStyle = accent;
    ctx.font = "900 14px Inter, Segoe UI, sans-serif";
    ctx.fillText(`${title.toUpperCase()} BLUEPRINT`, x + 22, curY + 34);

    ctx.textAlign = "right";
    ctx.fillStyle = "#cbd5e1";
    ctx.font = "700 11px Inter, Segoe UI, sans-serif";
    ctx.fillText(analysis.archetypeLabel, x + HALF_W - 22, curY + 34);

    let y = curY + 58;

    // Win Conditions
    ctx.textAlign = "left";
    ctx.fillStyle = "#34d399";
    ctx.font = "800 11px Inter, Segoe UI, sans-serif";
    ctx.fillText("WIN CONDITIONS", x + 22, y);
    y += 18;
    const wins =
      analysis.winConditions.length > 0
        ? analysis.winConditions
        : ["Pick heroes to unlock win conditions."];
    wins.forEach((wc) => {
      ctx.fillStyle = "#e2e8f0";
      ctx.font = "600 11.5px Inter, Segoe UI, sans-serif";
      const lines = wrapText(ctx, `✓  ${wc}`, HALF_W - 44, 2);
      lines.forEach((ln, li) => ctx.fillText(ln, x + 22, y + li * 15));
      y += lines.length === 2 ? 32 : 22;
    });

    // Vulnerabilities
    if (analysis.weaknesses.length > 0) {
      y += 8;
      ctx.fillStyle = "#fbbf24";
      ctx.font = "800 11px Inter, Segoe UI, sans-serif";
      ctx.fillText("VULNERABILITIES", x + 22, y);
      y += 18;
      analysis.weaknesses.forEach((wk) => {
        ctx.fillStyle = "#fde68a";
        ctx.font = "600 11.5px Inter, Segoe UI, sans-serif";
        const lines = wrapText(ctx, `⚠  ${wk}`, HALF_W - 44, 2);
        lines.forEach((ln, li) => ctx.fillText(ln, x + 22, y + li * 15));
        y += lines.length === 2 ? 32 : 22;
      });
    }

    // Visual Counter-Item Cards with REAL Item Icons + Target Hero Portraits
    if (analysis.counterItems.length > 0) {
      y += 8;
      ctx.fillStyle = "#facc15";
      ctx.font = "800 11px Inter, Segoe UI, sans-serif";
      ctx.fillText("RECOMMENDED COUNTER ITEMS", x + 22, y);
      y += 14;

      analysis.counterItems.forEach((alert) => {
        roundRect(ctx, x + 18, y, HALF_W - 36, 90, 12);
        ctx.fillStyle = "rgba(5, 8, 17, 0.9)";
        ctx.fill();
        ctx.strokeStyle = "rgba(51, 65, 85, 0.7)";
        ctx.stroke();

        ctx.textAlign = "left";
        ctx.fillStyle = "#fde68a";
        ctx.font = "900 11px Inter, Segoe UI, sans-serif";
        ctx.fillText(alert.category.toUpperCase(), x + 30, y + 20);

        // Target enemy hero portraits on right ("vs")
        const targets = alert.targetHeroIds.slice(0, 4);
        targets.forEach((tid, ti) => {
          const tx = x + HALF_W - 30 - (targets.length - ti) * 28;
          drawPortrait(
            ctx,
            heroImgMap.get(tid) ?? null,
            tx,
            y + 6,
            22,
            5,
            nameOf(tid).slice(0, 2),
            "#64748b"
          );
        });
        if (targets.length > 0) {
          ctx.textAlign = "right";
          ctx.fillStyle = "#64748b";
          ctx.font = "700 10px Inter, Segoe UI, sans-serif";
          ctx.fillText(
            "vs",
            x + HALF_W - 34 - targets.length * 28,
            y + 20
          );
        }

        // Reason
        ctx.textAlign = "left";
        ctx.fillStyle = "#cbd5e1";
        ctx.font = "500 10.5px Inter, Segoe UI, sans-serif";
        const rLine = wrapText(ctx, alert.reason, HALF_W - 60, 1)[0] ?? "";
        ctx.fillText(rLine, x + 30, y + 40);

        // Official Item Icon + Name Chips
        let chipX = x + 30;
        const chipY = y + 52;
        alert.itemNames.slice(0, 3).forEach((itemName) => {
          ctx.font = "700 10.5px Inter, Segoe UI, sans-serif";
          const label = itemName.slice(0, 19);
          const tw = ctx.measureText(label).width;
          const chipW = tw + 36;
          if (chipX + chipW > x + HALF_W - 24) return;

          roundRect(ctx, chipX, chipY, chipW, 28, 7);
          ctx.fillStyle = "rgba(15, 23, 42, 0.95)";
          ctx.fill();
          ctx.strokeStyle = "rgba(212, 163, 55, 0.4)";
          ctx.stroke();

          drawPortrait(
            ctx,
            itemImgMap.get(itemName) ?? null,
            chipX + 4,
            chipY + 4,
            20,
            4,
            itemName.slice(0, 1),
            "#d4a337"
          );

          ctx.textAlign = "left";
          ctx.fillStyle = "#f8fafc";
          ctx.fillText(label, chipX + 29, chipY + 18);
          chipX += chipW + 8;
        });

        y += 98;
      });
    }
  };

  drawFullBlueprint(
    PAD,
    blueName,
    "#60a5fa",
    "rgba(59, 130, 246, 0.4)",
    comparison.blue
  );
  drawFullBlueprint(
    rightX,
    redName,
    "#fb7185",
    "rgba(244, 63, 94, 0.4)",
    comparison.red
  );

  // Footer Credit
  ctx.textAlign = "center";
  ctx.fillStyle = "#64748b";
  ctx.font = "700 11px Inter, Segoe UI, sans-serif";
  ctx.fillText(
    "HoK Draft Studio (Honor of Kings Global) · Made by F4deee · https://hok-draft-studio.vercel.app",
    W / 2,
    H - 18
  );

  const dataUrl = canvas.toDataURL("image/png");
  const a = document.createElement("a");
  const slug = `${blueName}-vs-${redName}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  a.download = `hok-full-comp-analysis-${slug || "matchup"}.png`;
  a.href = dataUrl;
  a.click();
}
