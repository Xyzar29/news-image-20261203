// The World Today — 3 December 2026 front page.
// A deterministic, network-free program: it draws a dense newspaper front
// page (1024x1024 PNG) from the story data embedded below and writes it to
// $MAKEFUN_OUTPUT_DIR/entry.png. Pure Node standard library only
// (node:fs, node:path, node:zlib). Running it twice yields identical bytes.

import { mkdirSync, writeFileSync, chmodSync } from "node:fs";
import { join } from "node:path";
import { deflateSync } from "node:zlib";

// ---------------------------------------------------------------------------
// 5x7 bitmap font. Each glyph is 7 rows of 5 pixels, "#" = on, "." = off.
// ---------------------------------------------------------------------------
type Glyph = string[];

const FONT: Record<string, Glyph> = {
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  B: ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  C: ["01110", "10001", "10000", "10000", "10000", "10001", "01110"],
  D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  F: ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  G: ["01110", "10001", "10000", "10111", "10001", "10001", "01111"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  I: ["01110", "00100", "00100", "00100", "00100", "00100", "01110"],
  J: ["00111", "00010", "00010", "00010", "00010", "10010", "01100"],
  K: ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  M: ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
  N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  Q: ["01110", "10001", "10001", "10001", "10101", "10010", "01101"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
  V: ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
  W: ["10001", "10001", "10001", "10101", "10101", "11011", "10001"],
  X: ["10001", "10001", "01010", "00100", "01010", "10001", "10001"],
  Y: ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
  Z: ["11111", "00001", "00010", "00100", "01000", "10000", "11111"],
  a: ["00000", "00000", "01110", "00001", "01111", "10001", "01111"],
  b: ["10000", "10000", "10110", "11001", "10001", "10001", "11110"],
  c: ["00000", "00000", "01110", "10001", "10000", "10001", "01110"],
  d: ["00001", "00001", "01101", "10011", "10001", "10001", "01111"],
  e: ["00000", "00000", "01110", "10001", "11111", "10000", "01110"],
  f: ["00110", "01001", "01000", "11110", "01000", "01000", "01000"],
  g: ["00000", "01111", "10001", "10001", "01111", "00001", "01110"],
  h: ["10000", "10000", "10110", "11001", "10001", "10001", "10001"],
  i: ["00100", "00000", "01100", "00100", "00100", "00100", "01110"],
  j: ["00010", "00000", "00110", "00010", "00010", "10010", "01100"],
  k: ["10000", "10000", "10010", "10100", "11000", "10100", "10010"],
  l: ["01100", "00100", "00100", "00100", "00100", "00100", "01110"],
  m: ["00000", "00000", "11010", "10101", "10101", "10101", "10101"],
  n: ["00000", "00000", "10110", "11001", "10001", "10001", "10001"],
  o: ["00000", "00000", "01110", "10001", "10001", "10001", "01110"],
  p: ["00000", "00000", "10110", "11001", "10001", "11110", "10000"],
  q: ["00000", "00000", "01101", "10011", "10001", "01111", "00001"],
  r: ["00000", "00000", "10110", "11001", "10000", "10000", "10000"],
  s: ["00000", "00000", "01111", "10000", "01110", "00001", "11110"],
  t: ["01000", "01000", "11100", "01000", "01000", "01001", "00110"],
  u: ["00000", "00000", "10001", "10001", "10001", "10011", "01101"],
  v: ["00000", "00000", "10001", "10001", "10001", "01010", "00100"],
  w: ["00000", "00000", "10001", "10101", "10101", "10101", "01010"],
  x: ["00000", "00000", "10001", "01010", "00100", "01010", "10001"],
  y: ["00000", "00000", "10001", "10001", "01111", "00001", "01110"],
  z: ["00000", "00000", "11111", "00010", "00100", "01000", "11111"],
  "0": ["01110", "10001", "10011", "10101", "11001", "10001", "01110"],
  "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  "2": ["01110", "10001", "00001", "00110", "01000", "10000", "11111"],
  "3": ["11111", "00010", "00100", "00010", "00001", "10001", "01110"],
  "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  "5": ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
  "6": ["00110", "01000", "10000", "11110", "10001", "10001", "01110"],
  "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
  "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
  "9": ["01110", "10001", "10001", "01111", "00001", "00010", "01100"],
  " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"],
  ".": ["00000", "00000", "00000", "00000", "00000", "01100", "01100"],
  ",": ["00000", "00000", "00000", "00000", "01100", "00100", "01000"],
  ":": ["00000", "01100", "01100", "00000", "01100", "01100", "00000"],
  ";": ["00000", "01100", "01100", "00000", "01100", "00100", "01000"],
  "!": ["00100", "00100", "00100", "00100", "00100", "00000", "00100"],
  "?": ["01110", "10001", "00001", "00110", "00100", "00000", "00100"],
  "-": ["00000", "00000", "00000", "11111", "00000", "00000", "00000"],
  "'": ["00100", "00100", "01000", "00000", "00000", "00000", "00000"],
  '"': ["01010", "01010", "01010", "00000", "00000", "00000", "00000"],
  "(": ["00010", "00100", "01000", "01000", "01000", "00100", "00010"],
  ")": ["01000", "00100", "00010", "00010", "00010", "00100", "01000"],
  "/": ["00001", "00010", "00010", "00100", "01000", "01000", "10000"],
  "&": ["01100", "10010", "10100", "01000", "10101", "10010", "01101"],
  "%": ["11001", "11010", "00010", "00100", "01000", "01011", "10011"],
  $: ["00100", "01111", "10100", "01110", "00101", "11110", "00100"],
  "#": ["01010", "01010", "11111", "01010", "11111", "01010", "01010"],
  "@": ["01110", "10001", "10111", "10101", "10110", "10000", "01110"],
  "+": ["00000", "00100", "00100", "11111", "00100", "00100", "00000"],
  "=": ["00000", "00000", "11111", "00000", "11111", "00000", "00000"],
  "*": ["00000", "10101", "01110", "11111", "01110", "10101", "00000"],
  "[": ["01110", "01000", "01000", "01000", "01000", "01000", "01110"],
  "]": ["01110", "00010", "00010", "00010", "00010", "00010", "01110"],
  _: ["00000", "00000", "00000", "00000", "00000", "00000", "11111"],
  "<": ["00010", "00100", "01000", "10000", "01000", "00100", "00010"],
  ">": ["01000", "00100", "00010", "00001", "00010", "00100", "01000"],
  "^": ["00100", "01010", "10001", "00000", "00000", "00000", "00000"],
  "~": ["00000", "00000", "01001", "10110", "00000", "00000", "00000"],
  "`": ["01000", "00100", "00000", "00000", "00000", "00000", "00000"],
  "|": ["00100", "00100", "00100", "00100", "00100", "00100", "00100"],
  "\\": ["10000", "01000", "01000", "00100", "00010", "00010", "00001"],
};

// ---------------------------------------------------------------------------
// Canvas: a plain RGB framebuffer with tiny drawing primitives.
// ---------------------------------------------------------------------------
const W = 1024;
const H = 1024;
const PAPER: [number, number, number] = [251, 247, 238];
const INK: [number, number, number] = [26, 26, 26];
const RED: [number, number, number] = [178, 28, 28];
const GREY: [number, number, number] = [102, 102, 102];
const WHITE: [number, number, number] = [255, 255, 255];
const BLUE: [number, number, number] = [37, 99, 235];
const RULE: [number, number, number] = [200, 190, 170];

type RGB = [number, number, number];

class Canvas {
  px = new Uint8Array(W * H * 3);
  constructor() {
    for (let i = 0; i < W * H; i++) {
      this.px[i * 3] = PAPER[0];
      this.px[i * 3 + 1] = PAPER[1];
      this.px[i * 3 + 2] = PAPER[2];
    }
  }
  set(x: number, y: number, c: RGB): void {
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    const i = (y * W + x) * 3;
    this.px[i] = c[0];
    this.px[i + 1] = c[1];
    this.px[i + 2] = c[2];
  }
  rect(x: number, y: number, w: number, h: number, c: RGB): void {
    for (let yy = y; yy < y + h; yy++)
      for (let xx = x; xx < x + w; xx++) this.set(xx, yy, c);
  }
  hline(x: number, y: number, w: number, c: RGB, th = 1): void {
    this.rect(x, y, w, th, c);
  }
  vline(x: number, y: number, h: number, c: RGB, th = 1): void {
    this.rect(x, y, th, h, c);
  }
  circle(cx: number, cy: number, r: number, c: RGB): void {
    for (let a = 0; a < 360; a += 2) {
      const rad = (a * Math.PI) / 180;
      this.set(Math.round(cx + r * Math.cos(rad)), Math.round(cy + r * Math.sin(rad)), c);
    }
  }
  disc(cx: number, cy: number, r: number, c: RGB): void {
    for (let yy = -r; yy <= r; yy++)
      for (let xx = -r; xx <= r; xx++)
        if (xx * xx + yy * yy <= r * r) this.set(cx + xx, cy + yy, c);
  }
  text(str: string, x: number, y: number, scale: number, c: RGB, bold = false): number {
    let cx = x;
    const clean = str
      .replace(/[\u2018\u2019]/g, "'")
      .replace(/[\u201C\u201D]/g, '"')
      .replace(/[\u2013\u2014]/g, "-")
      .replace(/\u2022/g, "-");
    for (const ch of clean) {
      const g = FONT[ch] ?? FONT["?"];
      for (let r = 0; r < 7; r++) {
        for (let col = 0; col < 5; col++) {
          if (g[r][col] === "1") {
            this.rect(cx + col * scale, y + r * scale, scale, scale, c);
            if (bold) this.rect(cx + col * scale + 1, y + r * scale, scale, scale, c);
          }
        }
      }
      cx += 6 * scale;
    }
    return cx;
  }
  textWidth(str: string, scale: number): number {
    return str.length * 6 * scale - scale;
  }
  textCentered(str: string, cx: number, y: number, scale: number, c: RGB, bold = false): void {
    this.text(str, cx - Math.floor(this.textWidth(str, scale) / 2), y, scale, c, bold);
  }
}

// Word-wrap a string to lines that fit maxWidth px at the given scale.
function wrap(text: string, maxWidth: number, scale: number): string[] {
  const maxChars = Math.max(1, Math.floor((maxWidth + scale) / (6 * scale)));
  const words = text.split(" ");
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const next = cur ? cur + " " + w : w;
    if (next.length <= maxChars) {
      cur = next;
    } else {
      if (cur) lines.push(cur);
      cur = w.length > maxChars ? w.slice(0, maxChars) : w;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

// ---------------------------------------------------------------------------
// The day's news. Every story below was first reported on Thursday
// 3 December 2026 (UTC or another time zone that day), verified against
// dated reporting from the source named. Headlines are kept short so each
// fits two lines in its column.
// ---------------------------------------------------------------------------
interface Story {
  h: string;
  s: string;
}

const WORLD: Story[] = [
  { h: "Kim in Beijing for first state visit in 15 years", s: "Reuters" },
  { h: "Kim and Xi vow to jointly defend sovereignty", s: "KCNA" },
  { h: "Trump clears Syria to receive US military aid", s: "Reuters" },
  { h: "Rubio warns of Ukraine war spillover", s: "Reuters" },
  { h: "US, Europe draft Ukraine peace plan", s: "JoyOfGreen" },
  { h: "Germany plans EUR 6.7bn space defence package", s: "Reuters" },
  { h: "Israel razes six settler outposts in West Bank", s: "Reuters" },
  { h: "Hezbollah backers protest in Beirut, 2nd night", s: "Reuters" },
  { h: "UAE quits Sudan peace group as war talks falter", s: "Reuters" },
  { h: "Nobel Peace Prize body chief denied a new term", s: "Reuters" },
  { h: "Senegal asks TikTok to pull migrant boat clips", s: "Reuters" },
  { h: "Russia blames Ukraine for Libya port attacks", s: "Reuters" },
  { h: "Michael Caine dies at 93; cinema mourns an icon", s: "JagranJosh" },
  { h: "Famine warnings flashing red across Africa", s: "Al Jazeera" },
  { h: "German embassy in Kyiv hit; 8 killed in strikes", s: "JoyOfGreen" },
  { h: "Israel test-flies Arrow 4 missile interceptor", s: "JoyOfGreen" },
];

const POLITICS_BUSINESS: Story[] = [
  { h: "Lok Sabha passes Delimitation Bill", s: "JagranJosh" },
  { h: "Oxford word of 2026 is 'slopaganda'", s: "JagranJosh" },
  { h: "Dutch PM calls US chip curbs 'very unwise'", s: "JoyOfGreen" },
  { h: "UK summons China envoy over stun baton row", s: "SimpleLife" },
  { h: "LA warned of flash floods as storm approaches", s: "JagranJosh" },
  { h: "Epstein estate's $35m victim deal approved", s: "Reuters" },
  { h: "US Supreme Court hears AR-15 ban arguments", s: "NPR" },
  { h: "Judge tosses Trump trans sports case vs Maine", s: "Al Jazeera" },
  { h: "Schumer survives Democratic leadership vote", s: "JagranJosh" },
  { h: "Eisenkot near forming new Israeli government", s: "JagranJosh" },
  { h: "Canada hit by suspected AI-enabled cyberattack", s: "JagranJosh" },
  { h: "Nasdaq futures slip as AI rebound loses steam", s: "Reuters" },
  { h: "Nvidia's Huang grilled again over China chips", s: "Reuters" },
  { h: "Yen breaks 160 per dollar; Tokyo warns action", s: "SimpleLife" },
  { h: "Brent crude tops $96 on Hormuz shipping fears", s: "JagranJosh" },
  { h: "Sensex falls 852 points for a second day", s: "JagranJosh" },
];

const TECH_SPORT: Story[] = [
  { h: "Tata Sons approves Rs 11,500 cr for Air India", s: "JagranJosh" },
  { h: "Salesforce slides as Snowflake lifts outlook", s: "CTOL" },
  { h: "OpenAI passes 100 million paid users", s: "CTOL" },
  { h: "CoreWeave in $4.3bn loan sale", s: "CTOL" },
  { h: "Anthropic publishes four lattice crypto papers", s: "KIMKJ" },
  { h: "Court denies Ross AI copyright rehearing", s: "KIMKJ" },
  { h: "DeepSeek ships V4.1 Flash code for Huawei chips", s: "KIMKJ" },
  { h: "OpenAI and AWS team up on cyber models", s: "KIMKJ" },
  { h: "Pranos Fusion builds PRAGYA tokamak in India", s: "JagranJosh" },
  { h: "Newcastle stun Man Utd 2-1 at St James' Park", s: "Al Jazeera" },
  { h: "Italy win fourth straight Davis Cup title", s: "BatBricks" },
  { h: "Marsh 105 seals Australia T20I win", s: "SportzCraazy" },
  { h: "India-NZ Test drawn; series ends 0-0", s: "JagranJosh" },
  { h: "Abhishek's 140 sets 582-run T20 record", s: "DeluluBlog" },
  { h: "Hakimi named African Player of the Year again", s: "Al Jazeera" },
  { h: "Sinner out of Australian Open after knee surgery", s: "BatBricks" },
];

// UTC timeline of the day, times as reported by the sources named.
const TIMELINE: { t: string; label: string }[] = [
  { t: "00:13", label: "Iran threatens Gulf hubs" },
  { t: "00:43", label: "UN famine warnings red" },
  { t: "00:58", label: "Hakimi: African Player" },
  { t: "01:21", label: "Chameleone dies" },
  { t: "01:35", label: "Dutch PM: chip curbs" },
  { t: "02:14", label: "EU targets shadow fleet" },
  { t: "10:10", label: "Nasdaq futures slip" },
  { t: "20:14", label: "Clipper flies past Earth" },
];

// ---------------------------------------------------------------------------
// PNG encoding (RGB, 8-bit, filter 0 per scanline), deterministic.
// ---------------------------------------------------------------------------
const CRC_TABLE = (() => {
  const table = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c;
  }
  return table;
})();

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Buffer): Buffer {
  const out = Buffer.alloc(8 + data.length + 4);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, "ascii");
  data.copy(out, 8);
  out.writeUInt32BE(crc32(Buffer.concat([Buffer.from(type, "ascii"), data])), 8 + data.length);
  return out;
}

function encodePNG(cv: Canvas): Buffer {
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0;
    raw.set(cv.px.subarray(y * W * 3, (y + 1) * W * 3), y * (1 + W * 3) + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  const idat = deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", idat),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

// ---------------------------------------------------------------------------
// Layout.
// ---------------------------------------------------------------------------
const MARGIN = 24;
const CONTENT_W = W - 2 * MARGIN; // 976
const COL_W = 314;
const COL_GAP = 17;
const COL_X = [MARGIN, MARGIN + COL_W + COL_GAP, MARGIN + 2 * (COL_W + COL_GAP)];
const GRID_Y = 352;
const ROW_H = 40;

function drawColumn(cv: Canvas, col: number, title: string, stories: Story[]): void {
  const x = COL_X[col];
  cv.text(title, x, 324, 2, RED, true);
  cv.hline(x, 346, COL_W, INK, 2);
  stories.forEach((st, i) => {
    const y = GRID_Y + i * ROW_H;
    const lines = wrap(st.h, COL_W - 4, 2);
    lines.slice(0, 2).forEach((ln, li) => {
      cv.text(ln, x + 2, y + 1 + li * 14, 2, INK, true);
    });
    cv.text("- " + st.s, x + 2, y + 31, 1, GREY);
  });
  cv.vline(x + COL_W + 8, 324, 16 * ROW_H + 8, RULE, 1);
}

function render(): Canvas {
  const cv = new Canvas();

  // Masthead.
  cv.textCentered("THE WORLD TODAY", W / 2, 20, 7, INK, true);
  cv.text("EDITION: WORLD", MARGIN, 80, 2, GREY);
  cv.textCentered("THURSDAY 3 DECEMBER 2026", W / 2, 78, 2, INK, true);
  cv.text("48 STORIES", W - MARGIN - cv.textWidth("48 STORIES", 2), 80, 2, GREY);
  cv.hline(MARGIN, 100, CONTENT_W, INK, 3);

  // Date-check bar.
  cv.rect(MARGIN, 106, CONTENT_W, 36, INK);
  cv.textCentered(
    "DATE CHECK: EVERY STORY BELOW WAS FIRST REPORTED ON THURSDAY 3 DECEMBER 2026",
    W / 2,
    112,
    2,
    WHITE,
    true,
  );
  cv.textCentered("48 STORIES FROM 12 SOURCES - ALL TIMES UTC", W / 2, 129, 1, WHITE);

  // Lead stories.
  const leadY = 148;
  const leadH = 100;
  // Left lead: Europa Clipper.
  cv.rect(MARGIN, leadY, 636, leadH, WHITE);
  cv.hline(MARGIN, leadY, 636, RED, 3);
  cv.text("SPACE - LEAD STORY", MARGIN + 10, leadY + 8, 1, RED, true);
  cv.text("EUROPA CLIPPER SWINGS PAST EARTH", MARGIN + 10, leadY + 20, 3, INK, true);
  const leftSub = wrap(
    "NASA's largest deep-space craft slingshots past Earth at 20:14 UTC, bound for Jupiter and its ocean moon Europa.",
    600,
    2,
  );
  leftSub.forEach((ln, i) => cv.text(ln, MARGIN + 10, leadY + 48 + i * 15, 2, INK));
  // Right lead: Kim in Beijing.
  const rx = MARGIN + 636 + 8;
  cv.rect(rx, leadY, 332, leadH, WHITE);
  cv.hline(rx, leadY, 332, RED, 3);
  cv.text("ASIA - LEAD STORY", rx + 10, leadY + 8, 1, RED, true);
  cv.text("KIM IN BEIJING", rx + 10, leadY + 20, 3, INK, true);
  const rightSub = wrap(
    "First state visit to China in 15 years; Xi and Kim vow to defend sovereignty.",
    312,
    2,
  );
  rightSub.forEach((ln, i) => cv.text(ln, rx + 10, leadY + 48 + i * 15, 2, INK));

  // UTC timeline strip.
  cv.text("THE DAY IN UTC", MARGIN, 256, 2, RED, true);
  cv.text("ALL TIMES UTC, THURSDAY 3 DECEMBER 2026", W - MARGIN - cv.textWidth("ALL TIMES UTC, THURSDAY 3 DECEMBER 2026", 1), 258, 1, GREY);
  const tlY = 288;
  cv.hline(MARGIN, tlY, CONTENT_W, INK, 2);
  const slot = CONTENT_W / TIMELINE.length;
  TIMELINE.forEach((item, i) => {
    const cx = MARGIN + slot * i + slot / 2;
    cv.disc(Math.round(cx), tlY + 1, 4, RED);
    cv.textCentered(item.t, Math.round(cx), tlY - 16, 1, INK, true);
    const labelLines = wrap(item.label, slot - 22, 1);
    labelLines.slice(0, 2).forEach((ln, li) => {
      cv.textCentered(ln, Math.round(cx), tlY + 12 + li * 9, 1, INK);
    });
  });

  // Story grid.
  drawColumn(cv, 0, "WORLD", WORLD);
  drawColumn(cv, 1, "POLITICS & BUSINESS", POLITICS_BUSINESS);
  drawColumn(cv, 2, "TECH - SPORT - SCIENCE", TECH_SPORT);

  // Footer.
  cv.hline(MARGIN, 998, CONTENT_W, INK, 2);
  cv.textCentered(
    "SOURCES: REUTERS - AL JAZEERA - KCNA - NPR - NASA - JAGRANJOSH - CTOL - KIMKJ - SIMPLELIFE - SPORTZCRAAZY - BATBRICKS - DELULUBLOG",
    W / 2,
    1006,
    1,
    GREY,
  );

  return cv;
}

function main(): void {
  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "out";
  mkdirSync(outDir, { recursive: true });
  const png = encodePNG(render());
  const outPath = join(outDir, "entry.png");
  writeFileSync(outPath, png);
  chmodSync(outPath, 0o644);
}

main();
