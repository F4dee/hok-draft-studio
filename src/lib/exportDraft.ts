import { DraftComparison, DraftState } from "@/lib/types";
import { getHeroById, LANE_SHORT, META_DATASET } from "@/lib/heroData";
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

export async function exportCompReportAsPng(
  state: DraftState,
  comparison: DraftComparison
): Promise<void> {
  const W = 1400;
  const H = 980;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const blueName = getSideTeamName(state, "blue");
  const redName = getSideTeamName(state, "red");
  const bProb = comparison.blueWinProb;
  const rProb = 100 - bProb;
  const nameOf = (id: string) => getHeroById(id)?.name ?? id;

  // Preload hero portraits
  const heroIds = new Set<string>([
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

  // Dark obsidian background + Blue/Red/Gold radial glow
  ctx.fillStyle = "#050811";
  ctx.fillRect(0, 0, W, H);

  const gBlue = ctx.createRadialGradient(220, 140, 20, 220, 140, 520);
  gBlue.addColorStop(0, "rgba(59, 130, 246, 0.17)");
  gBlue.addColorStop(1, "rgba(5, 8, 17, 0)");
  ctx.fillStyle = gBlue;
  ctx.fillRect(0, 0, W, H);

  const gRed = ctx.createRadialGradient(W - 220, 140, 20, W - 220, 140, 520);
  gRed.addColorStop(0, "rgba(239, 68, 68, 0.17)");
  gRed.addColorStop(1, "rgba(5, 8, 17, 0)");
  ctx.fillStyle = gRed;
  ctx.fillRect(0, 0, W, H);

  // Header
  ctx.textAlign = "left";
  ctx.fillStyle = "#facc15";
  ctx.font = "900 22px Inter, Segoe UI, sans-serif";
  ctx.fillText("HOK DRAFT STUDIO · COMP & MATCHUPS REPORT", 40, 48);

  ctx.textAlign = "right";
  ctx.fillStyle = "#94a3b8";
  ctx.font = "700 13px Inter, Segoe UI, sans-serif";
  ctx.fillText(
    `${META_DATASET.patchVersion} · ${getModeDisplayName(state.mode)} · Made by F4deee`,
    W - 40,
    46
  );

  // Top 5v5 Broadcast Banner (y=68, h=190)
  roundRect(ctx, 40, 68, W - 80, 190, 18);
  ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
  ctx.fill();
  ctx.strokeStyle = "rgba(212, 163, 55, 0.45)";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Blue Side Box
  ctx.textAlign = "left";
  ctx.fillStyle = "#60a5fa";
  ctx.font = "900 20px Inter, Segoe UI, sans-serif";
  ctx.fillText(`${blueName.slice(0, 22)} (${comparison.blue.overallScore})`, 64, 104);
  ctx.fillStyle = "#cbd5e1";
  ctx.font = "600 13px Inter, Segoe UI, sans-serif";
  ctx.fillText(
    `${comparison.blue.archetypeLabel} · E:${comparison.blue.powerSpikes.early} M:${comparison.blue.powerSpikes.mid} L:${comparison.blue.powerSpikes.late} · AD ${comparison.blue.damageSplit.physical}% / AP ${comparison.blue.damageSplit.magical}%`,
    64,
    126
  );

  state.bluePicks.slice(0, 5).forEach((p, i) => {
    const hero = getHeroById(p.heroId);
    const px = 64 + i * 96;
    drawPortrait(
      ctx,
      imgMap.get(p.heroId) ?? null,
      px,
      142,
      64,
      12,
      (hero?.name ?? "?").slice(0, 2),
      "#3b82f6"
    );
    ctx.textAlign = "center";
    ctx.fillStyle = "#e2e8f0";
    ctx.font = "700 11px Inter, Segoe UI, sans-serif";
    ctx.fillText((hero?.name ?? p.heroId).slice(0, 11), px + 32, 222);
    ctx.fillStyle = "#93c5fd";
    ctx.font = "700 10px Inter, Segoe UI, sans-serif";
    ctx.fillText(LANE_SHORT[p.assignedLane], px + 32, 236);
  });

  // Red Side Box
  ctx.textAlign = "right";
  ctx.fillStyle = "#fb7185";
  ctx.font = "900 20px Inter, Segoe UI, sans-serif";
  ctx.fillText(`(${comparison.red.overallScore}) ${redName.slice(0, 22)}`, W - 64, 104);
  ctx.fillStyle = "#cbd5e1";
  ctx.font = "600 13px Inter, Segoe UI, sans-serif";
  ctx.fillText(
    `${comparison.red.archetypeLabel} · E:${comparison.red.powerSpikes.early} M:${comparison.red.powerSpikes.mid} L:${comparison.red.powerSpikes.late} · AD ${comparison.red.damageSplit.physical}% / AP ${comparison.red.damageSplit.magical}%`,
    W - 64,
    126
  );

  state.redPicks.slice(0, 5).forEach((p, i) => {
    const hero = getHeroById(p.heroId);
    const px = W - 64 - (5 - i) * 96 + 32;
    drawPortrait(
      ctx,
      imgMap.get(p.heroId) ?? null,
      px,
      142,
      64,
      12,
      (hero?.name ?? "?").slice(0, 2),
      "#ef4444"
    );
    ctx.textAlign = "center";
    ctx.fillStyle = "#e2e8f0";
    ctx.font = "700 11px Inter, Segoe UI, sans-serif";
    ctx.fillText((hero?.name ?? p.heroId).slice(0, 11), px + 32, 222);
    ctx.fillStyle = "#fda4af";
    ctx.font = "700 10px Inter, Segoe UI, sans-serif";
    ctx.fillText(LANE_SHORT[p.assignedLane], px + 32, 236);
  });

  // Center VS & Probability Bar
  ctx.textAlign = "center";
  ctx.fillStyle = "#facc15";
  ctx.font = "900 16px Inter, Segoe UI, sans-serif";
  ctx.fillText("DRAFT EDGE", W / 2, 118);
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 24px Inter, Segoe UI, sans-serif";
  ctx.fillText(`${bProb}%  vs  ${rProb}%`, W / 2, 152);

  const pbX = W / 2 - 115;
  const pbY = 168;
  const pbW = 230;
  roundRect(ctx, pbX, pbY, pbW, 12, 6);
  ctx.save();
  ctx.clip();
  ctx.fillStyle = "#3b82f6";
  ctx.fillRect(pbX, pbY, (pbW * bProb) / 100, 12);
  ctx.fillStyle = "#ef4444";
  ctx.fillRect(pbX + (pbW * bProb) / 100, pbY, (pbW * rProb) / 100, 12);
  ctx.restore();

  const resolvedHeadline = comparison.headline
    .replace("Blue Side", blueName)
    .replace("Red Side", redName);
  ctx.fillStyle = "#fde68a";
  ctx.font = "700 12px Inter, Segoe UI, sans-serif";
  ctx.fillText(resolvedHeadline.slice(0, 44), W / 2, 206);

  // MIDDLE ROW: Left 5-Lane Matchups (x=40, w=645, y=276, h=376) | Right Counters & Synergies (x=715, w=645)
  roundRect(ctx, 40, 276, 645, 376, 16);
  ctx.fillStyle = "rgba(15, 23, 42, 0.88)";
  ctx.fill();
  ctx.strokeStyle = "rgba(148, 163, 184, 0.22)";
  ctx.stroke();

  ctx.textAlign = "left";
  ctx.fillStyle = "#facc15";
  ctx.font = "800 14px Inter, Segoe UI, sans-serif";
  ctx.fillText("5-LANE HEAD-TO-HEAD MATCHUPS", 64, 308);

  comparison.laneMatchups.forEach((lm, idx) => {
    const ry = 326 + idx * 62;
    roundRect(ctx, 60, ry, 605, 52, 10);
    ctx.fillStyle = "rgba(7, 11, 23, 0.85)";
    ctx.fill();
    ctx.strokeStyle = "rgba(51, 65, 85, 0.6)";
    ctx.stroke();

    if (lm.blueHero) {
      drawPortrait(
        ctx,
        imgMap.get(lm.blueHero.id) ?? null,
        70,
        ry + 7,
        38,
        8,
        lm.blueHero.name.slice(0, 2),
        "#3b82f6"
      );
    }
    ctx.textAlign = "left";
    ctx.fillStyle = "#f8fafc";
    ctx.font = "800 13px Inter, Segoe UI, sans-serif";
    ctx.fillText(lm.blueHero?.name ?? "Open", 118, ry + 30);

    // Center lane + edge badge
    ctx.textAlign = "center";
    ctx.fillStyle = "#94a3b8";
    ctx.font = "800 10px Inter, Segoe UI, sans-serif";
    ctx.fillText(lm.lane.toUpperCase(), 362, ry + 19);

    const edgeText =
      lm.advantage === "blue"
        ? `${blueName.slice(0, 12)} Edge`
        : lm.advantage === "red"
        ? `${redName.slice(0, 12)} Edge`
        : lm.advantage === "even"
        ? "Even"
        : "Pending";
    ctx.fillStyle =
      lm.advantage === "blue"
        ? "#60a5fa"
        : lm.advantage === "red"
        ? "#fb7185"
        : "#cbd5e1";
    ctx.font = "800 12px Inter, Segoe UI, sans-serif";
    ctx.fillText(edgeText, 362, ry + 38);

    if (lm.redHero) {
      drawPortrait(
        ctx,
        imgMap.get(lm.redHero.id) ?? null,
        616,
        ry + 7,
        38,
        8,
        lm.redHero.name.slice(0, 2),
        "#ef4444"
      );
    }
    ctx.textAlign = "right";
    ctx.fillStyle = "#f8fafc";
    ctx.font = "800 13px Inter, Segoe UI, sans-serif";
    ctx.fillText(lm.redHero?.name ?? "Open", 606, ry + 30);
  });

  // Right Box: Cross-Lane Counters + Active Synergies
  roundRect(ctx, 715, 276, 645, 376, 16);
  ctx.fillStyle = "rgba(15, 23, 42, 0.88)";
  ctx.fill();
  ctx.strokeStyle = "rgba(148, 163, 184, 0.22)";
  ctx.stroke();

  ctx.textAlign = "left";
  ctx.fillStyle = "#facc15";
  ctx.font = "800 14px Inter, Segoe UI, sans-serif";
  ctx.fillText("5V5 CROSS-LANE COUNTERS & ACTIVE SYNERGIES", 739, 308);

  const topCounters = comparison.crossCounters.slice(0, 6);
  if (topCounters.length === 0) {
    ctx.fillStyle = "#64748b";
    ctx.font = "600 13px Inter, Segoe UI, sans-serif";
    ctx.fillText("No major cross-lane counters detected yet.", 739, 342);
  } else {
    topCounters.forEach((cc, i) => {
      const cy = 338 + i * 30;
      const isBlue = cc.attackerSide === "blue";
      ctx.fillStyle = isBlue ? "#60a5fa" : "#fb7185";
      ctx.font = "800 12px Inter, Segoe UI, sans-serif";
      const tag = cc.weight >= 9 ? "HARD" : "STRONG";
      ctx.fillText(
        `[${isBlue ? "BLUE" : "RED"}] ${nameOf(cc.attackerId)}  ▶  ${nameOf(cc.targetId)}  (${tag})`,
        739,
        cy
      );
      ctx.fillStyle = "#94a3b8";
      ctx.font = "500 11px Inter, Segoe UI, sans-serif";
      ctx.fillText(cc.reason.slice(0, 56), 1030, cy);
    });
  }

  ctx.fillStyle = "#34d399";
  ctx.font = "800 13px Inter, Segoe UI, sans-serif";
  ctx.fillText("ACTIVE TEAM SYNERGIES", 739, 540);

  const allSyns = [
    ...comparison.blue.activeSynergies.slice(0, 2).map((s) => ({ side: "BLUE", ...s })),
    ...comparison.red.activeSynergies.slice(0, 2).map((s) => ({ side: "RED", ...s })),
  ];
  if (allSyns.length === 0) {
    ctx.fillStyle = "#64748b";
    ctx.font = "600 12px Inter, Segoe UI, sans-serif";
    ctx.fillText("Lock duo combos to highlight active synergies.", 739, 566);
  } else {
    allSyns.forEach((syn, i) => {
      const sy = 566 + i * 22;
      ctx.fillStyle = syn.side === "BLUE" ? "#93c5fd" : "#fda4af";
      ctx.font = "700 12px Inter, Segoe UI, sans-serif";
      ctx.fillText(
        `[${syn.side}] ${nameOf(syn.heroAId)} + ${nameOf(syn.heroBId)} — ${syn.reason.slice(0, 52)}`,
        739,
        sy
      );
    });
  }

  // BOTTOM ROW: Blue & Red Win Conditions + Priority Counter Items (y=670, h=272)
  const drawTeamBlueprint = (
    x: number,
    title: string,
    accent: string,
    analysis: DraftComparison["blue"]
  ) => {
    roundRect(ctx, x, 670, 645, 272, 16);
    ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
    ctx.fill();
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.textAlign = "left";
    ctx.fillStyle = accent;
    ctx.font = "900 14px Inter, Segoe UI, sans-serif";
    ctx.fillText(`${title.toUpperCase()} — GAMEPLAN & COUNTER ITEMS`, x + 22, 702);

    ctx.fillStyle = "#facc15";
    ctx.font = "800 11px Inter, Segoe UI, sans-serif";
    ctx.fillText("WIN CONDITIONS", x + 22, 728);
    analysis.winConditions.slice(0, 3).forEach((wc, idx) => {
      ctx.fillStyle = "#e2e8f0";
      ctx.font = "600 12px Inter, Segoe UI, sans-serif";
      ctx.fillText(`• ${wc.slice(0, 80)}`, x + 22, 748 + idx * 20);
    });

    ctx.fillStyle = "#38bdf8";
    ctx.font = "800 11px Inter, Segoe UI, sans-serif";
    ctx.fillText("PRIORITY COUNTER ITEMS", x + 22, 824);
    if (analysis.counterItems.length === 0) {
      ctx.fillStyle = "#94a3b8";
      ctx.font = "600 12px Inter, Segoe UI, sans-serif";
      ctx.fillText("Standard core builds recommended.", x + 22, 846);
    } else {
      analysis.counterItems.slice(0, 4).forEach((ci, idx) => {
        ctx.fillStyle = "#f8fafc";
        ctx.font = "700 12px Inter, Segoe UI, sans-serif";
        ctx.fillText(
          `• ${ci.category}: ${ci.itemNames.slice(0, 3).join(", ")}`,
          x + 22,
          846 + idx * 22
        );
      });
    }
  };

  drawTeamBlueprint(40, blueName, "#60a5fa", comparison.blue);
  drawTeamBlueprint(715, redName, "#fb7185", comparison.red);

  const dataUrl = canvas.toDataURL("image/png");
  const a = document.createElement("a");
  const slug = `${blueName}-vs-${redName}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  a.download = `hok-comp-report-${slug || "matchup"}.png`;
  a.href = dataUrl;
  a.click();
}
