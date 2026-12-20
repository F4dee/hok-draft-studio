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
