import { formatDateKey, formatMinutesAsHoursMins } from "@/hooks/useStudyStore";
import { ACHIEVEMENTS_CATALOG } from "@/lib/achievements";
import type {
  ShareCardTheme,
  ShareMetricId,
  SubjectItem,
  UserProfile,
} from "@/types/app";

import {
  EXP_SPECTRUM_COLORS,
  SHARE_METRIC_CATALOG,
  type ShareAnalyticsSnapshot,
} from "./ShareProfileCard";

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = words[0];

  for (let i = 1; i < words.length; i++) {
    const next = `${current} ${words[i]}`;
    if (ctx.measureText(next).width <= maxWidth) {
      current = next;
    } else {
      lines.push(current);
      current = words[i];
      if (lines.length === maxLines) break;
    }
  }
  if (lines.length < maxLines && current) {
    lines.push(current);
  }
  return lines.slice(0, maxLines);
}

export async function downloadShareCardPng(params: {
  profile: UserProfile;
  theme: ShareCardTheme;
  metrics: ShareMetricId[];
  snapshot: ShareAnalyticsSnapshot;
  subjects: SubjectItem[];
}) {
  const { profile, theme, metrics, snapshot, subjects } = params;
  const isLight = theme === "light";

  const statMetrics = metrics.filter((id) => id !== "subjects");
  const showSubjects = metrics.includes("subjects");
  const sortedSubjects = [...subjects]
    .sort((a, b) => b.minutesStudied - a.minutesStudied)
    .slice(0, 3);
  const equippedBadges = (profile.equippedAchievements ?? [])
    .map((id) => ACHIEVEMENTS_CATALOG.find((a) => a.id === id))
    .filter((a): a is NonNullable<typeof a> => Boolean(a))
    .slice(0, 4);

  const colsCount =
    statMetrics.length === 1
      ? 1
      : statMetrics.length === 2 || statMetrics.length === 4
        ? 2
        : 3;
  const statRows =
    statMetrics.length === 0 ? 0 : Math.ceil(statMetrics.length / colsCount);

  // Dimensions at 2x crisp resolution
  const scale = 2;
  const cardW = 380;
  const padOuter = 24;
  const bannerH = 144;
  const headerBioH = 152;
  const statRowH = 76;
  const badgesRowH = equippedBadges.length > 0 ? 74 : 0;
  const subjectsRowH = showSubjects ? 68 : 0;
  const cardH =
    10 + bannerH + headerBioH + statRows * statRowH + badgesRowH + subjectsRowH;

  const canvasW = (cardW + padOuter * 2) * scale;
  const canvasH = (cardH + padOuter * 2) * scale;

  const canvas = document.createElement("canvas");
  canvas.width = canvasW;
  canvas.height = canvasH;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  ctx.scale(scale, scale);

  // Outer backdrop
  ctx.fillStyle = isLight ? "#f4f4f5" : "#09090b";
  ctx.fillRect(0, 0, cardW + padOuter * 2, cardH + padOuter * 2);

  const cx = padOuter;
  const cy = padOuter;

  // Card background
  ctx.save();
  drawRoundedRect(ctx, cx, cy, cardW, cardH, 28);
  ctx.fillStyle = isLight ? "#ffffff" : "#141416";
  ctx.fill();
  ctx.strokeStyle = isLight ? "rgba(0,0,0,0.08)" : "rgba(255,255,255,0.1)";
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.clip();

  // Banner
  const bx = cx + 10;
  const by = cy + 10;
  const bw = cardW - 20;
  const bh = bannerH;

  ctx.save();
  drawRoundedRect(ctx, bx, by, bw, bh, 20);
  ctx.clip();

  const bannerImg = profile.bannerUrl ? await loadImage(profile.bannerUrl) : null;
  if (bannerImg) {
    const ratio = Math.max(bw / bannerImg.width, bh / bannerImg.height);
    const dw = bannerImg.width * ratio;
    const dh = bannerImg.height * ratio;
    ctx.drawImage(bannerImg, bx + (bw - dw) / 2, by + (bh - dh) / 2, dw, dh);
  } else {
    const grad = ctx.createLinearGradient(bx, by, bx + bw, by + bh);
    if (isLight) {
      grad.addColorStop(0, "#c7d9ec");
      grad.addColorStop(0.5, "#e2ecf5");
      grad.addColorStop(1, "#b8cde2");
    } else {
      grad.addColorStop(0, "#1b2436");
      grad.addColorStop(0.5, "#273248");
      grad.addColorStop(1, "#171c28");
    }
    ctx.fillStyle = grad;
    ctx.fillRect(bx, by, bw, bh);
  }

  // Top-right Streak pill on banner
  const pillText = `${snapshot.streak}d Streak`;
  ctx.font = "600 12px system-ui, -apple-system, sans-serif";
  const pillW = ctx.measureText(pillText).width + 38;
  const pillH = 28;
  const px = bx + bw - pillW - 12;
  const py = by + 12;
  drawRoundedRect(ctx, px, py, pillW, pillH, 14);
  ctx.fillStyle = isLight ? "rgba(255,255,255,0.88)" : "rgba(9,9,11,0.78)";
  ctx.fill();
  ctx.fillStyle = "#f59e0b";
  ctx.fillText("🔥", px + 11, py + 18.5);
  ctx.fillStyle = isLight ? "#18181b" : "#f4f4f5";
  ctx.fillText(pillText, px + 28, py + 18.5);
  ctx.restore();

  // Avatar overlapping bottom-left of banner
  const avSize = 96;
  const avX = cx + 20;
  const avY = by + bh - avSize / 2;

  // Ring
  ctx.beginPath();
  ctx.arc(avX + avSize / 2, avY + avSize / 2, avSize / 2 + 5, 0, Math.PI * 2);
  ctx.fillStyle = isLight ? "#ffffff" : "#141416";
  ctx.fill();

  ctx.save();
  ctx.beginPath();
  ctx.arc(avX + avSize / 2, avY + avSize / 2, avSize / 2, 0, Math.PI * 2);
  ctx.clip();

  const avatarImg = profile.avatarUrl ? await loadImage(profile.avatarUrl) : null;
  if (avatarImg) {
    const ratio = Math.max(avSize / avatarImg.width, avSize / avatarImg.height);
    const dw = avatarImg.width * ratio;
    const dh = avatarImg.height * ratio;
    ctx.drawImage(
      avatarImg,
      avX + (avSize - dw) / 2,
      avY + (avSize - dh) / 2,
      dw,
      dh
    );
  } else {
    ctx.fillStyle = isLight ? "#f4f4f5" : "#27272a";
    ctx.fillRect(avX, avY, avSize, avSize);
    const initials =
      (profile.name ?? "")
        .trim()
        .split(/\s+/)
        .map((n) => n[0])
        .join("")
        .slice(0, 2)
        .toUpperCase() || "FL";
    ctx.fillStyle = isLight ? "#3f3f46" : "#e4e4e7";
    ctx.font = "600 26px Georgia, serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(initials, avX + avSize / 2, avY + avSize / 2 + 1);
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
  }
  ctx.restore();

  // goal rainbow tick bar
  const totalTicks = 24;
  const goalProgress = Math.max(0, Math.min(100, snapshot.completionPercent));
  const filledTicks = Math.round((goalProgress / 100) * totalTicks);
  const tickW = 3;
  const tickGap = 2.5;
  const ticksTotalW = totalTicks * tickW + (totalTicks - 1) * tickGap;
  const ticksStartX = cx + cardW - 20 - ticksTotalW;
  const ticksY = by + bh + 18;

  ctx.font = "500 12px system-ui, -apple-system, sans-serif";
  ctx.fillStyle = isLight ? "#71717a" : "#a1a1aa";
  ctx.fillText("goal", ticksStartX - 34, ticksY + 11);

  for (let i = 0; i < totalTicks; i++) {
    const isFilled = i < filledTicks;
    const colorIdx = Math.min(
      EXP_SPECTRUM_COLORS.length - 1,
      Math.floor((i / totalTicks) * EXP_SPECTRUM_COLORS.length)
    );
    ctx.fillStyle = isFilled
      ? EXP_SPECTRUM_COLORS[colorIdx]
      : isLight
        ? "#e4e4e7"
        : "rgba(255,255,255,0.12)";
    drawRoundedRect(
      ctx,
      ticksStartX + i * (tickW + tickGap),
      ticksY,
      tickW,
      14,
      1.5
    );
    ctx.fill();
  }

  // Name & Bio
  const textX = cx + 20;
  const nameY = avY + avSize + 28;
  const displayName = (profile.name ?? "").trim() || "Focused Learner";
  ctx.fillStyle = isLight ? "#18181b" : "#fafafa";
  ctx.font = "600 22px system-ui, -apple-system, sans-serif";
  ctx.fillText(displayName, textX, nameY);

  // Let's Do It logo right after the name
  const logoSrc = isLight ? "/lets-logo-white.png" : "/lets-logo-black.png";
  const logoImg = await loadImage(logoSrc);
  if (logoImg) {
    const nameWidth = Math.min(ctx.measureText(displayName).width, cardW - 80);
    const lx = textX + nameWidth + 8;
    const ly = nameY - 17;
    ctx.save();
    ctx.beginPath();
    ctx.arc(lx + 10, ly + 10, 10, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(logoImg, lx, ly, 20, 20);
    ctx.restore();
    ctx.beginPath();
    ctx.arc(lx + 10, ly + 10, 10, 0, Math.PI * 2);
    ctx.strokeStyle = isLight ? "rgba(0,0,0,0.1)" : "rgba(255,255,255,0.15)";
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  ctx.fillStyle = isLight ? "#71717a" : "#a1a1aa";
  ctx.font = "400 13.5px system-ui, -apple-system, sans-serif";
  const bioLines = wrapLines(
    ctx,
    (profile.bio ?? "").trim() || "Stop planning. Start doing.",
    cardW - 40,
    2
  );
  bioLines.forEach((line, idx) => {
    ctx.fillText(line, textX, nameY + 22 + idx * 19);
  });

  // Analytics Grid
  let cursorY = 10 + bannerH + headerBioH + cy;
  const dividerColor = isLight ? "rgba(0,0,0,0.07)" : "rgba(255,255,255,0.08)";

  if (statMetrics.length > 0) {
    ctx.strokeStyle = dividerColor;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx, cursorY);
    ctx.lineTo(cx + cardW, cursorY);
    ctx.stroke();

    const cellW = cardW / colsCount;
    statMetrics.forEach((metricId, idx) => {
      const def = SHARE_METRIC_CATALOG.find((m) => m.id === metricId);
      if (!def) return;
      const col = idx % colsCount;
      const row = Math.floor(idx / colsCount);
      const cellX = cx + col * cellW;
      const cellY = cursorY + row * statRowH;

      if (col < colsCount - 1) {
        ctx.beginPath();
        ctx.moveTo(cellX + cellW, cellY);
        ctx.lineTo(cellX + cellW, cellY + statRowH);
        ctx.stroke();
      }
      if (row < statRows - 1) {
        ctx.beginPath();
        ctx.moveTo(cx, cellY + statRowH);
        ctx.lineTo(cx + cardW, cellY + statRowH);
        ctx.stroke();
      }

      const val = def.getValue(snapshot, subjects);
      ctx.textAlign = "center";
      ctx.fillStyle = isLight ? "#18181b" : "#fafafa";
      ctx.font = "700 19px system-ui, -apple-system, sans-serif";
      ctx.fillText(val, cellX + cellW / 2, cellY + 36);

      ctx.fillStyle = isLight ? "#71717a" : "#a1a1aa";
      ctx.font = "500 11.5px system-ui, -apple-system, sans-serif";
      ctx.fillText(def.label, cellX + cellW / 2, cellY + 55);
      ctx.textAlign = "left";
    });

    cursorY += statRows * statRowH;
  }

  // Equipped Achievements Row
  if (equippedBadges.length > 0) {
    ctx.strokeStyle = dividerColor;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx, cursorY);
    ctx.lineTo(cx + cardW, cursorY);
    ctx.stroke();

    const loadedBadges = await Promise.all(
      equippedBadges.map(async (ach) => ({
        ach,
        img: await loadImage(ach.iconSrc),
      }))
    );

    const cellW = cardW / loadedBadges.length;
    const baseBadgeSize = 44;

    loadedBadges.forEach(({ ach, img }, idx) => {
      const cellX = cx + idx * cellW;
      if (img) {
        const s = ach.iconScale ?? 1;
        const drawSize = baseBadgeSize * s;
        const dx = cellX + (cellW - drawSize) / 2;
        const dy = cursorY + (badgesRowH - drawSize) / 2;
        ctx.drawImage(img, dx, dy, drawSize, drawSize);
      }
      // Middle-only vertical divider (not touching top or bottom border)
      if (idx < loadedBadges.length - 1) {
        ctx.strokeStyle = dividerColor;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(cellX + cellW, cursorY + 14);
        ctx.lineTo(cellX + cellW, cursorY + badgesRowH - 14);
        ctx.stroke();
      }
    });

    cursorY += badgesRowH;
  }

  // Subjects Studied Row
  if (showSubjects) {
    ctx.strokeStyle = dividerColor;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx, cursorY);
    ctx.lineTo(cx + cardW, cursorY);
    ctx.stroke();

    if (sortedSubjects.length === 0) {
      ctx.textAlign = "center";
      ctx.fillStyle = isLight ? "#a1a1aa" : "#71717a";
      ctx.font = "400 12px system-ui, -apple-system, sans-serif";
      ctx.fillText(
        "No subjects logged yet · General Deep Focus",
        cx + cardW / 2,
        cursorY + 38
      );
      ctx.textAlign = "left";
    } else {
      const subCellW = cardW / sortedSubjects.length;
      sortedSubjects.forEach((subject, idx) => {
        const sx = cx + idx * subCellW;
        if (idx < sortedSubjects.length - 1) {
          ctx.beginPath();
          ctx.moveTo(sx + subCellW, cursorY);
          ctx.lineTo(sx + subCellW, cursorY + subjectsRowH);
          ctx.stroke();
        }

        ctx.textAlign = "center";
        ctx.fillStyle = isLight ? "#18181b" : "#fafafa";
        ctx.font = "500 12px system-ui, -apple-system, sans-serif";
        const shortName =
          subject.name.length > 13
            ? `${subject.name.slice(0, 12)}…`
            : subject.name;
        ctx.fillText(shortName, sx + subCellW / 2 + 5, cursorY + 30);

        // Color dot
        const nameW = ctx.measureText(shortName).width;
        ctx.beginPath();
        ctx.arc(
          sx + subCellW / 2 + 5 - nameW / 2 - 7,
          cursorY + 26,
          3.5,
          0,
          Math.PI * 2
        );
        ctx.fillStyle = subject.color;
        ctx.fill();

        ctx.fillStyle = isLight ? "#71717a" : "#a1a1aa";
        ctx.font = "400 11px monospace";
        ctx.fillText(
          formatMinutesAsHoursMins(subject.minutesStudied),
          sx + subCellW / 2,
          cursorY + 48
        );
        ctx.textAlign = "left";
      });
    }
  }

  ctx.restore();

  const url = canvas.toDataURL("image/png");
  const a = document.createElement("a");
  a.href = url;
  a.download = `lets-do-it-card-${theme}-${formatDateKey(new Date())}.png`;
  a.click();
}
