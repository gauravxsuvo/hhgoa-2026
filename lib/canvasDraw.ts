import { BRAND, type ExportFormat, FORMAT_META } from "./brand";

export interface PhotoTransform {
  scale: number; // 1 = cover-fit (min zoom), grows from there
  x: number; // px offset of image center from box center, in canvas px
  y: number;
}

export interface CropBox {
  x: number;
  y: number;
  w: number;
  h: number;
  shape: "square" | "roundedRect";
  radius?: number;
}

export const MAX_ZOOM = 3.2;

export function getCropBox(format: ExportFormat): CropBox {
  if (format === "pfp") {
    return { x: 0, y: 0, w: 1080, h: 1080, shape: "square" };
  }
  return { x: 220, y: 230, w: 640, h: 640, shape: "roundedRect", radius: 28 };
}

export function coverBaseScale(imgW: number, imgH: number, box: CropBox): number {
  return Math.max(box.w / imgW, box.h / imgH);
}

export function clampTransform(
  t: PhotoTransform,
  imgW: number,
  imgH: number,
  box: CropBox
): PhotoTransform {
  const scale = Math.min(Math.max(t.scale, 1), MAX_ZOOM);
  const base = coverBaseScale(imgW, imgH, box);
  const eff = base * scale;
  const drawW = imgW * eff;
  const drawH = imgH * eff;
  const maxX = Math.max(0, (drawW - box.w) / 2);
  const maxY = Math.max(0, (drawH - box.h) / 2);
  return {
    scale,
    x: Math.min(Math.max(t.x, -maxX), maxX),
    y: Math.min(Math.max(t.y, -maxY), maxY),
  };
}

export function initialTransform(): PhotoTransform {
  return { scale: 1, x: 0, y: 0 };
}

function roundRectPath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  roundRectPathVar(ctx, x, y, w, h, r, r, r, r);
}

/** Rounded rect with an independent radius per corner, for a hand-cut sticker feel rather than a uniform pill. */
function roundRectPathVar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  rTL: number,
  rTR: number,
  rBR: number,
  rBL: number
) {
  const cap = Math.min(w, h) / 2;
  rTL = Math.min(rTL, cap);
  rTR = Math.min(rTR, cap);
  rBR = Math.min(rBR, cap);
  rBL = Math.min(rBL, cap);
  ctx.beginPath();
  ctx.moveTo(x + rTL, y);
  ctx.arcTo(x + w, y, x + w, y + h, rTR);
  ctx.arcTo(x + w, y + h, x, y + h, rBR);
  ctx.arcTo(x, y + h, x, y, rBL);
  ctx.arcTo(x, y, x + w, y, rTL);
  ctx.closePath();
}

/** Sawtooth / pixel-tooth border, echoing the site's CTA button edge treatment. */
function pixelToothEdge(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  side: "top" | "bottom",
  tooth = 10
) {
  const steps = Math.round(w / tooth);
  const stepW = w / steps;
  ctx.beginPath();
  ctx.moveTo(x, y);
  for (let i = 0; i < steps; i++) {
    const dir = i % 2 === 0 ? 1 : -1;
    const dy = side === "top" ? dir * (tooth / 2.4) : -dir * (tooth / 2.4);
    ctx.lineTo(x + stepW * (i + 0.5), y + dy);
    ctx.lineTo(x + stepW * (i + 1), y);
  }
  ctx.stroke();
}

function drawPhotoCover(
  ctx: CanvasRenderingContext2D,
  img: CanvasImageSource,
  imgW: number,
  imgH: number,
  box: CropBox,
  t: PhotoTransform
) {
  ctx.save();
  if (box.shape === "roundedRect") {
    roundRectPath(ctx, box.x, box.y, box.w, box.h, box.radius ?? 0);
    ctx.clip();
  } else {
    ctx.beginPath();
    ctx.rect(box.x, box.y, box.w, box.h);
    ctx.clip();
  }
  const base = coverBaseScale(imgW, imgH, box);
  const eff = base * t.scale;
  const drawW = imgW * eff;
  const drawH = imgH * eff;
  const cx = box.x + box.w / 2 + t.x;
  const cy = box.y + box.h / 2 + t.y;
  ctx.drawImage(img, cx - drawW / 2, cy - drawH / 2, drawW, drawH);
  ctx.restore();
}

function fitText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  startPx: number,
  minPx: number,
  weight: number,
  family: string
): number {
  let size = startPx;
  while (size > minPx) {
    ctx.font = `${weight} ${size}px ${family}`;
    if (ctx.measureText(text).width <= maxWidth) break;
    size -= 2;
  }
  return size;
}

function hashNumber(str: string, mod: number): number {
  let h = 0;
  for (let i = 0; i < str.length; i++) {
    h = (h * 31 + str.charCodeAt(i)) >>> 0;
  }
  return h % mod;
}

function drawPalm(ctx: CanvasRenderingContext2D, x: number, y: number, scale: number, color: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(-2, -40, 0, -60);
  ctx.quadraticCurveTo(2, -40, 0, 0);
  ctx.fill();
  const fronds = [
    [-46, -18, -70, -4],
    [46, -18, 70, -4],
    [-30, -30, -34, -58],
    [30, -30, 34, -58],
    [0, -34, -6, -66],
    [4, -32, 20, -62],
  ];
  for (const f of fronds) {
    ctx.beginPath();
    ctx.moveTo(0, -58);
    ctx.quadraticCurveTo(f[0], f[1], f[2], f[3]);
    ctx.lineWidth = 7;
    ctx.strokeStyle = color;
    ctx.lineCap = "round";
    ctx.stroke();
  }
  ctx.restore();
}

export interface CardFields {
  name: string;
  role: string;
  title: string;
}

export function drawScene(
  ctx: CanvasRenderingContext2D,
  format: ExportFormat,
  img: HTMLImageElement | null,
  transform: PhotoTransform,
  fields: CardFields
) {
  const { w, h } = FORMAT_META[format];
  ctx.clearRect(0, 0, w, h);

  if (format === "pfp") {
    drawPfp(ctx, img, transform);
  } else {
    drawCard(ctx, w, h, img, transform, fields);
  }
}

function drawPfp(ctx: CanvasRenderingContext2D, img: HTMLImageElement | null, transform: PhotoTransform) {
  const C = BRAND.colors;
  const size = 1080;
  const box = getCropBox("pfp");
  const cx = size / 2;
  const cy = size / 2;

  // base fill so empty state still reads on-brand
  ctx.fillStyle = C.green;
  ctx.fillRect(0, 0, size, size);

  if (img) {
    drawPhotoCover(ctx, img, img.naturalWidth, img.naturalHeight, box, transform);
  }

  // subtle vignette so the ring pops against any photo
  const grad = ctx.createRadialGradient(cx, cy, size * 0.24, cx, cy, size * 0.46);
  grad.addColorStop(0, "rgba(5,20,10,0)");
  grad.addColorStop(1, "rgba(5,20,10,0.36)");
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.46, 0, Math.PI * 2);
  ctx.fill();

  // ring stack, kept well clear of the canvas edge so it never feels maxed-out or cramped
  const R_OUTER = 470;
  const R_YELLOW = 448;
  const YELLOW_WIDTH = 26;
  const R_PINK = 431;
  const R_WHITE = 422;

  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, R_OUTER, 0, Math.PI * 2);
  ctx.lineWidth = 9;
  ctx.strokeStyle = C.greenDark;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, R_YELLOW, 0, Math.PI * 2);
  ctx.lineWidth = YELLOW_WIDTH;
  ctx.strokeStyle = C.yellow;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, R_PINK, 0, Math.PI * 2);
  ctx.lineWidth = 5;
  ctx.strokeStyle = C.pink;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, R_WHITE, 0, Math.PI * 2);
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = "rgba(255,255,255,0.9)";
  ctx.stroke();
  ctx.restore();

  // pixel-tooth notches riding the yellow ring
  ctx.save();
  const r1 = R_YELLOW - YELLOW_WIDTH / 2;
  const r2 = R_YELLOW + YELLOW_WIDTH / 2;
  for (let i = 0; i < 44; i++) {
    if (i % 2 === 0) continue;
    const angle = (i / 44) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(cx, cy, (r1 + r2) / 2, angle, angle + 0.042);
    ctx.lineWidth = r2 - r1;
    ctx.strokeStyle = "rgba(11,104,57,0.14)";
    ctx.stroke();
  }
  ctx.restore();

  // bottom badge pill, sized to sit clear of the ring with margin on every side
  const pillW = 468;
  const pillH = 70;
  const pillX = cx - pillW / 2;
  const pillY = 796;
  ctx.save();
  roundRectPath(ctx, pillX, pillY, pillW, pillH, pillH / 2);
  ctx.fillStyle = C.green;
  ctx.fill();
  ctx.lineWidth = 4.5;
  ctx.strokeStyle = C.yellow;
  ctx.stroke();
  ctx.fillStyle = C.yellow;
  ctx.font = `700 27px "Victor Mono"`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.letterSpacing = "1.5px";
  ctx.fillText("HACKER HOUSE GOA", cx, pillY + pillH / 2 - 11);
  ctx.font = `600 16px "Victor Mono"`;
  ctx.fillStyle = "rgba(254,225,1,0.8)";
  ctx.letterSpacing = "1px";
  ctx.fillText(BRAND.dates.toUpperCase(), cx, pillY + pillH / 2 + 17);
  ctx.letterSpacing = "0px";
  ctx.restore();

  // गोवा sticker, tucked inside the ring with clear space around it
  drawGoaTag(ctx, cx - 288, cy - 268, 0.56);
}

function drawGoaTag(ctx: CanvasRenderingContext2D, x: number, y: number, scale: number) {
  const C = BRAND.colors;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.1);
  ctx.scale(scale, scale);
  ctx.shadowColor = "rgba(5,20,10,0.25)";
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 6;
  roundRectPathVar(ctx, -86, -48, 172, 96, 40, 16, 34, 14);
  ctx.fillStyle = C.pink;
  ctx.fill();
  ctx.shadowColor = "transparent";
  roundRectPathVar(ctx, -72, -37, 144, 74, 32, 11, 27, 9);
  ctx.fillStyle = C.yellow;
  ctx.fill();
  ctx.fillStyle = C.pink;
  ctx.font = `700 44px "Noto Sans Devanagari", "Imbue", sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("गोवा", 0, 3);
  ctx.restore();
}

function drawCard(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  img: HTMLImageElement | null,
  transform: PhotoTransform,
  fields: CardFields
) {
  const C = BRAND.colors;
  const box = getCropBox("card");

  const M = 64; // shared content margin, kept consistent top to bottom

  // card body
  ctx.fillStyle = C.cream;
  ctx.fillRect(0, 0, w, h);

  // outer card border, inset with real breathing room instead of hugging the edge
  ctx.save();
  ctx.strokeStyle = C.green;
  ctx.lineWidth = 3;
  ctx.strokeRect(30, 30, w - 60, h - 60);
  ctx.restore();

  // header band
  const headerH = 300;
  ctx.fillStyle = C.green;
  ctx.fillRect(0, 0, w, headerH);
  ctx.save();
  ctx.strokeStyle = C.yellow;
  ctx.lineWidth = 4;
  pixelToothEdge(ctx, 0, headerH, w, "bottom", 18);
  ctx.restore();

  // header top row
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = C.yellow;
  ctx.font = `700 21px "Victor Mono"`;
  ctx.textAlign = "left";
  ctx.letterSpacing = "1.5px";
  ctx.fillText(`${BRAND.location} · ${BRAND.dates}`, M, 60);
  ctx.textAlign = "right";
  ctx.fillText("BUILDER PASS", w - M, 60);
  ctx.letterSpacing = "0px";

  // wordmark, single line so the photo badge below never eats it, with a hard poster-shadow like the real logo
  ctx.textAlign = "center";
  ctx.font = `600 84px "Imbue"`;
  ctx.fillStyle = "rgba(5,20,10,0.4)";
  ctx.fillText("HACKER HOUSE", w / 2 + 4, 178 + 5);
  ctx.fillStyle = C.yellow;
  ctx.fillText("HACKER HOUSE", w / 2, 178);

  // goa tag as a corner stamp, clear of the wordmark
  drawGoaTag(ctx, w - M - 66, 122, 0.56);

  // photo slot
  ctx.save();
  roundRectPath(ctx, box.x - 12, box.y - 12, box.w + 24, box.h + 24, (box.radius ?? 0) + 12);
  ctx.fillStyle = C.pink;
  ctx.shadowColor = "rgba(5,20,10,0.35)";
  ctx.shadowBlur = 30;
  ctx.shadowOffsetY = 14;
  ctx.fill();
  ctx.restore();

  if (img) {
    drawPhotoCover(ctx, img, img.naturalWidth, img.naturalHeight, box, transform);
  } else {
    roundRectPath(ctx, box.x, box.y, box.w, box.h, box.radius ?? 0);
    ctx.fillStyle = "#E4D6B4";
    ctx.fill();
  }
  ctx.save();
  roundRectPath(ctx, box.x, box.y, box.w, box.h, box.radius ?? 0);
  ctx.lineWidth = 6;
  ctx.strokeStyle = C.yellow;
  ctx.stroke();
  ctx.restore();

  const contentW = w - 2 * M;
  const photoBottom = box.y + box.h;

  // name
  const name = (fields.name || "YOUR NAME HERE").toUpperCase();
  const nameSize = fitText(ctx, name, contentW, 66, 34, 700, "Imbue");
  ctx.fillStyle = C.greenDarker;
  ctx.font = `700 ${nameSize}px "Imbue"`;
  ctx.textAlign = "center";
  ctx.fillText(name, w / 2, photoBottom + 98);

  // role pill
  const role = (fields.role || "BUILDER").toUpperCase();
  ctx.font = `700 26px "Victor Mono"`;
  const roleW = Math.min(contentW, ctx.measureText(role).width + 70);
  const roleY = photoBottom + 134;
  roundRectPath(ctx, w / 2 - roleW / 2, roleY, roleW, 54, 27);
  ctx.fillStyle = C.green;
  ctx.fill();
  ctx.fillStyle = C.yellow;
  ctx.letterSpacing = "1.5px";
  ctx.fillText(truncateToWidth(ctx, role, roleW - 40), w / 2, roleY + 36);
  ctx.letterSpacing = "0px";

  // title pill (pink)
  const title = fields.title || "CERTIFIED VIBE SHIPPER";
  const titleY = roleY + 82;
  ctx.font = `700 24px "Victor Mono"`;
  const titleText = `★ ${title.toUpperCase()} ★`;
  const titleW = Math.min(contentW, ctx.measureText(titleText).width + 60);
  roundRectPath(ctx, w / 2 - titleW / 2, titleY, titleW, 52, 26);
  ctx.fillStyle = C.pink;
  ctx.fill();
  ctx.fillStyle = C.cream;
  ctx.fillText(truncateToWidth(ctx, titleText, titleW - 40), w / 2, titleY + 34);

  // perforated divider
  const divY = titleY + 104;
  ctx.save();
  ctx.setLineDash([2, 10]);
  ctx.lineCap = "round";
  ctx.lineWidth = 4;
  ctx.strokeStyle = C.greenDark;
  ctx.beginPath();
  ctx.moveTo(M, divY);
  ctx.lineTo(w - M, divY);
  ctx.stroke();
  ctx.restore();
  ctx.beginPath();
  ctx.arc(30, divY, 20, 0, Math.PI * 2);
  ctx.arc(w - 30, divY, 20, 0, Math.PI * 2);
  ctx.fillStyle = "#FFFFFF";
  ctx.fill();

  // footer stub
  ctx.textAlign = "left";
  ctx.fillStyle = C.greenDark;
  ctx.font = `700 21px "Victor Mono"`;
  const builderNo = String(hashNumber(name + fields.role, 9000) + 1000);
  ctx.fillText(`NO. ${builderNo}`, M, divY + 58);
  ctx.textAlign = "right";
  ctx.fillStyle = C.pink;
  ctx.fillText(BRAND.hashtag, w - M, divY + 58);

  ctx.textAlign = "center";
  ctx.fillStyle = "rgba(11,104,57,0.55)";
  ctx.font = `600 17px "Victor Mono"`;
  ctx.letterSpacing = "1px";
  ctx.fillText("APPLY AT HHGOA.COM", w / 2, h - 48);
  ctx.letterSpacing = "0px";

  drawPalm(ctx, M + 12, h - 46, 0.85, "rgba(11,104,57,0.45)");
  drawPalm(ctx, w - M - 12, h - 46, -0.85, "rgba(11,104,57,0.45)");
}

function truncateToWidth(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let t = text;
  while (t.length > 3 && ctx.measureText(t + "…").width > maxWidth) {
    t = t.slice(0, -1);
  }
  return t + "…";
}
