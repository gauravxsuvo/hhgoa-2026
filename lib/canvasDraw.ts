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
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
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
  const grad = ctx.createRadialGradient(cx, cy, size * 0.28, cx, cy, size * 0.53);
  grad.addColorStop(0, "rgba(5,20,10,0)");
  grad.addColorStop(1, "rgba(5,20,10,0.38)");
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.54, 0, Math.PI * 2);
  ctx.fill();

  // outer ring stack
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, 522, 0, Math.PI * 2);
  ctx.lineWidth = 10;
  ctx.strokeStyle = C.greenDark;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, 498, 0, Math.PI * 2);
  ctx.lineWidth = 30;
  ctx.strokeStyle = C.yellow;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, 480, 0, Math.PI * 2);
  ctx.lineWidth = 6;
  ctx.strokeStyle = C.pink;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, 470, 0, Math.PI * 2);
  ctx.lineWidth = 3;
  ctx.strokeStyle = "rgba(255,255,255,0.9)";
  ctx.stroke();
  ctx.restore();

  // pixel-tooth notches riding the yellow ring, four compass points
  ctx.save();
  ctx.fillStyle = C.green;
  for (let i = 0; i < 40; i++) {
    const angle = (i / 40) * Math.PI * 2;
    const r1 = 483;
    const r2 = 513;
    const notchAngle = 0.045;
    if (i % 2 === 0) continue;
    ctx.beginPath();
    ctx.arc(cx, cy, (r1 + r2) / 2, angle, angle + notchAngle);
    ctx.lineWidth = r2 - r1;
    ctx.strokeStyle = "rgba(11,104,57,0.14)";
    ctx.stroke();
  }
  ctx.restore();

  // bottom badge pill: HACKER HOUSE GOA 26
  const pillW = 520;
  const pillH = 74;
  const pillX = cx - pillW / 2;
  const pillY = 852;
  ctx.save();
  roundRectPath(ctx, pillX, pillY, pillW, pillH, pillH / 2);
  ctx.fillStyle = C.green;
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = C.yellow;
  ctx.stroke();
  ctx.fillStyle = C.yellow;
  ctx.font = `700 30px "Victor Mono"`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.letterSpacing = "2px";
  ctx.fillText("HACKER HOUSE GOA", cx, pillY + pillH / 2 - 12);
  ctx.font = `600 18px "Victor Mono"`;
  ctx.fillStyle = "rgba(254,225,1,0.85)";
  ctx.fillText(BRAND.dates.toUpperCase(), cx, pillY + pillH / 2 + 18);
  ctx.restore();

  // गोवा tag top-left inside ring
  drawGoaTag(ctx, cx - 330, cy - 300, 0.62);
}

function drawGoaTag(ctx: CanvasRenderingContext2D, x: number, y: number, scale: number) {
  const C = BRAND.colors;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.09);
  ctx.scale(scale, scale);
  roundRectPath(ctx, -84, -46, 168, 92, 18);
  ctx.fillStyle = C.pink;
  ctx.fill();
  roundRectPath(ctx, -70, -36, 140, 72, 12);
  ctx.fillStyle = C.yellow;
  ctx.fill();
  ctx.fillStyle = C.pink;
  ctx.font = `700 46px "Noto Sans Devanagari", "Imbue", sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("गोवा", 0, 2);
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

  // card body
  ctx.fillStyle = C.cream;
  ctx.fillRect(0, 0, w, h);

  // outer card border (pixel tooth top/bottom of whole card for texture)
  ctx.save();
  ctx.strokeStyle = C.green;
  ctx.lineWidth = 3;
  ctx.strokeRect(20, 20, w - 40, h - 40);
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
  ctx.font = `700 22px "Victor Mono"`;
  ctx.textAlign = "left";
  ctx.letterSpacing = "2px";
  ctx.fillText(`${BRAND.location} · ${BRAND.dates}`, 56, 56);
  ctx.textAlign = "right";
  ctx.fillText("BUILDER PASS", w - 56, 56);
  ctx.letterSpacing = "0px";

  // wordmark, single line so the photo badge below never eats it
  ctx.textAlign = "center";
  ctx.fillStyle = C.yellow;
  ctx.font = `600 88px "Imbue"`;
  ctx.fillText("HACKER HOUSE", w / 2, 168);

  // goa tag as a corner stamp, clear of the wordmark
  drawGoaTag(ctx, w - 130, 118, 0.56);

  // photo slot
  ctx.save();
  roundRectPath(ctx, box.x - 10, box.y - 10, box.w + 20, box.h + 20, (box.radius ?? 0) + 10);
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

  // name
  const name = (fields.name || "YOUR NAME HERE").toUpperCase();
  const nameSize = fitText(ctx, name, w - 140, 66, 34, 700, "Imbue");
  ctx.fillStyle = C.greenDarker;
  ctx.font = `700 ${nameSize}px "Imbue"`;
  ctx.textAlign = "center";
  ctx.fillText(name, w / 2, box.y + box.h + 90);

  // role pill
  const role = (fields.role || "BUILDER").toUpperCase();
  ctx.font = `700 26px "Victor Mono"`;
  const roleW = Math.min(w - 140, ctx.measureText(role).width + 70);
  const roleY = box.y + box.h + 118;
  roundRectPath(ctx, w / 2 - roleW / 2, roleY, roleW, 54, 27);
  ctx.fillStyle = C.green;
  ctx.fill();
  ctx.fillStyle = C.yellow;
  ctx.letterSpacing = "1.5px";
  ctx.fillText(truncateToWidth(ctx, role, roleW - 40), w / 2, roleY + 36);
  ctx.letterSpacing = "0px";

  // title pill (pink)
  const title = fields.title || "CERTIFIED VIBE SHIPPER";
  const titleY = roleY + 74;
  ctx.font = `700 24px "Victor Mono"`;
  const titleText = `★ ${title.toUpperCase()} ★`;
  const titleW = Math.min(w - 100, ctx.measureText(titleText).width + 60);
  roundRectPath(ctx, w / 2 - titleW / 2, titleY, titleW, 52, 26);
  ctx.fillStyle = C.pink;
  ctx.fill();
  ctx.fillStyle = C.cream;
  ctx.fillText(truncateToWidth(ctx, titleText, titleW - 40), w / 2, titleY + 34);

  // perforated divider
  const divY = titleY + 96;
  ctx.save();
  ctx.setLineDash([2, 10]);
  ctx.lineCap = "round";
  ctx.lineWidth = 4;
  ctx.strokeStyle = C.greenDark;
  ctx.beginPath();
  ctx.moveTo(56, divY);
  ctx.lineTo(w - 56, divY);
  ctx.stroke();
  ctx.restore();
  ctx.beginPath();
  ctx.arc(20, divY, 20, 0, Math.PI * 2);
  ctx.arc(w - 20, divY, 20, 0, Math.PI * 2);
  ctx.fillStyle = "#FFFFFF";
  ctx.fill();

  // footer stub
  const footerY = divY;
  ctx.textAlign = "left";
  ctx.fillStyle = C.greenDark;
  ctx.font = `700 22px "Victor Mono"`;
  const builderNo = String(hashNumber(name + fields.role, 9000) + 1000);
  ctx.fillText(`NO. ${builderNo}`, 56, footerY + 62);
  ctx.textAlign = "right";
  ctx.fillStyle = C.pink;
  ctx.fillText(BRAND.hashtag, w - 56, footerY + 62);

  ctx.textAlign = "center";
  ctx.fillStyle = "rgba(11,104,57,0.55)";
  ctx.font = `600 18px "Victor Mono"`;
  ctx.letterSpacing = "1px";
  ctx.fillText("APPLY AT HHGOA.COM", w / 2, h - 42);
  ctx.letterSpacing = "0px";

  drawPalm(ctx, 70, h - 40, 0.9, "rgba(11,104,57,0.5)");
  drawPalm(ctx, w - 70, h - 40, -0.9, "rgba(11,104,57,0.5)");
}

function truncateToWidth(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let t = text;
  while (t.length > 3 && ctx.measureText(t + "…").width > maxWidth) {
    t = t.slice(0, -1);
  }
  return t + "…";
}
