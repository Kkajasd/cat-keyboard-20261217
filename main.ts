// Deny Everything: The Cat on the Keyboard -- a 1024x1024 PNG.
// A huge orange cat sits squarely ON a keyboard in front of a glowing
// monitor full of gibberish it just typed. Caught mid-crime, it raises
// one paw in a "wasn't me" gesture under a crooked halo -- while the
// other paw stays planted on the keys, one keycap already flying off.
// Pure Node stdlib: a small supersampling rasterizer (ellipses,
// polygons, capsules, rounded rects, arcs) plus a PNG encoder over zlib.
import { mkdirSync, writeFileSync } from "node:fs";
import { deflateSync } from "node:zlib";

const SS = 2; // supersample factor
const W = 1024 * SS;
const buf = new Uint8Array(W * W * 3);

type RGB = [number, number, number];
const C = {
  wallTop: [38, 44, 84] as RGB,
  wallBot: [72, 58, 104] as RGB,
  ink: [44, 34, 52] as RGB,
  frame: [34, 36, 58] as RGB,
  screen: [196, 244, 228] as RGB,
  screenDeep: [150, 226, 208] as RGB,
  glyph: [30, 92, 96] as RGB,
  glyphSoft: [84, 158, 152] as RGB,
  alert: [232, 74, 74] as RGB,
  desk: [128, 82, 56] as RGB,
  deskDark: [100, 60, 40] as RGB,
  board: [52, 54, 82] as RGB,
  boardEdge: [36, 38, 64] as RGB,
  key: [238, 236, 226] as RGB,
  keyShade: [196, 194, 186] as RGB,
  keyMark: [110, 112, 130] as RGB,
  keyRed: [240, 96, 88] as RGB,
  cat: [246, 152, 56] as RGB,
  catDark: [216, 112, 34] as RGB,
  catStripe: [198, 94, 28] as RGB,
  catLight: [252, 188, 106] as RGB,
  cream: [255, 242, 216] as RGB,
  pink: [248, 150, 150] as RGB,
  nose: [232, 106, 124] as RGB,
  pad: [244, 128, 140] as RGB,
  white: [255, 255, 255] as RGB,
  gold: [250, 204, 84] as RGB,
  goldDark: [222, 164, 44] as RGB,
  coffee: [94, 56, 34] as RGB,
  teal: [44, 158, 158] as RGB,
  tealDark: [30, 116, 120] as RGB,
  bubble: [196, 228, 250] as RGB,
};

function px(x: number, y: number, c: RGB) {
  if (x < 0 || y < 0 || x >= W || y >= W) return;
  const i = (y * W + x) * 3;
  buf[i] = c[0]; buf[i + 1] = c[1]; buf[i + 2] = c[2];
}

function rect(x0: number, y0: number, x1: number, y1: number, c: RGB) {
  for (let y = Math.floor(y0 * SS); y < y1 * SS; y++)
    for (let x = Math.floor(x0 * SS); x < x1 * SS; x++) px(x, y, c);
}

function ellipse(cx: number, cy: number, rx: number, ry: number, c: RGB, rot = 0) {
  const cos = Math.cos(rot), sin = Math.sin(rot);
  const R = Math.max(rx, ry) + 2;
  for (let y = Math.floor((cy - R) * SS); y < (cy + R) * SS; y++)
    for (let x = Math.floor((cx - R) * SS); x < (cx + R) * SS; x++) {
      const dx = x / SS - cx, dy = y / SS - cy;
      const u = (dx * cos + dy * sin) / rx, v = (-dx * sin + dy * cos) / ry;
      if (u * u + v * v <= 1) px(x, y, c);
    }
}

function rrect(x0: number, y0: number, x1: number, y1: number, r: number, c: RGB) {
  for (let y = Math.floor(y0 * SS); y < y1 * SS; y++)
    for (let x = Math.floor(x0 * SS); x < x1 * SS; x++) {
      const xx = x / SS, yy = y / SS;
      const qx = Math.max(x0 + r - xx, xx - (x1 - r), 0);
      const qy = Math.max(y0 + r - yy, yy - (y1 - r), 0);
      if (qx * qx + qy * qy <= r * r) px(x, y, c);
    }
}

function poly(pts: [number, number][], c: RGB) {
  const ys = pts.map((p) => p[1]);
  const y0 = Math.floor(Math.min(...ys)), y1 = Math.ceil(Math.max(...ys));
  for (let y = y0 * SS; y < y1 * SS; y++) {
    const yy = y / SS;
    const xs: number[] = [];
    for (let i = 0; i < pts.length; i++) {
      const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % pts.length];
      if ((ay <= yy && by > yy) || (by <= yy && ay > yy))
        xs.push(ax + ((yy - ay) / (by - ay)) * (bx - ax));
    }
    xs.sort((a, b) => a - b);
    for (let i = 0; i + 1 < xs.length; i += 2)
      for (let x = Math.floor(xs[i] * SS); x < xs[i + 1] * SS; x++) px(x, y, c);
  }
}

function capsule(x0: number, y0: number, x1: number, y1: number, r: number, c: RGB) {
  const steps = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * SS));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    ellipse(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, r, r, c);
  }
}

function limb(x0: number, y0: number, x1: number, y1: number, r: number, c: RGB) {
  capsule(x0, y0, x1, y1, r + 7, C.ink);
  capsule(x0, y0, x1, y1, r, c);
}

function arc(cx: number, cy: number, rx: number, ry: number,
             a0: number, a1: number, r: number, c: RGB) {
  const steps = Math.max(8, Math.ceil(Math.abs(a1 - a0) * Math.max(rx, ry) * SS));
  for (let i = 0; i <= steps; i++) {
    const a = a0 + ((a1 - a0) * i) / steps;
    ellipse(cx + rx * Math.cos(a), cy + ry * Math.sin(a), r, r, c);
  }
}

function sparkle(cx: number, cy: number, s: number, c: RGB) {
  poly([[cx, cy - s], [cx + s * 0.22, cy - s * 0.22], [cx + s, cy],
        [cx + s * 0.22, cy + s * 0.22], [cx, cy + s],
        [cx - s * 0.22, cy + s * 0.22], [cx - s, cy],
        [cx - s * 0.22, cy - s * 0.22]], c);
}

function drop(cx: number, cy: number, s: number, c: RGB, rot = 0) {
  const cos = Math.cos(rot), sin = Math.sin(rot);
  const tip: [number, number] = [cx + 26 * s * sin, cy - 26 * s * cos];
  poly([tip,
        [cx - 13 * s * cos, cy + 4 * s * sin],
        [cx + 13 * s * cos, cy - 4 * s * sin]], c);
  ellipse(cx, cy + 6 * s, 14 * s, 15 * s, c);
  ellipse(cx - 5 * s, cy + 2 * s, 4.5 * s, 6 * s, C.white);
}

// ---- scene (1024x1024 coordinates) ----
// night-office wall
for (let y = 0; y < 1024; y += 12) {
  const t = y / 1024;
  const c: RGB = [
    Math.round(C.wallTop[0] + (C.wallBot[0] - C.wallTop[0]) * t),
    Math.round(C.wallTop[1] + (C.wallBot[1] - C.wallTop[1]) * t),
    Math.round(C.wallTop[2] + (C.wallBot[2] - C.wallTop[2]) * t),
  ];
  rect(0, y, 1024, y + 12, c);
}

// ---- the monitor: huge, glowing, full of fresh gibberish ----
rrect(56, 44, 968, 596, 34, C.ink);
rrect(68, 56, 956, 584, 28, C.frame);
rrect(96, 84, 928, 548, 18, C.screen);
// screen glow bands
rect(96, 84, 928, 150, C.screenDeep);
rect(96, 470, 928, 548, C.screenDeep);
// window dots, top-left of the screen (no text anywhere)
for (const [dx, dc] of [[132, C.alert], [168, C.gold], [204, C.teal]] as const)
  ellipse(dx, 117, 13, 13, dc);

// gibberish: rows of tiny letter-like glyph strokes, denser and wilder
// toward the bottom where the paws have been dancing. Deterministic
// pseudo-random so the picture is identical every run.
let seed = 1234567;
function rnd() { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; }
function glyph(x: number, y: number, s: number, c: RGB) {
  const kind = Math.floor(rnd() * 5);
  if (kind === 0) capsule(x, y - s, x, y + s, 3.2, c);                    // stem
  else if (kind === 1) { capsule(x - s * 0.7, y + s, x, y - s, 3.2, c);
                         capsule(x, y - s, x + s * 0.7, y + s, 3.2, c); } // caret
  else if (kind === 2) arc(x, y, s * 0.75, s * 0.9, 0, Math.PI * 2, 3.2, c); // o
  else if (kind === 3) { capsule(x - s * 0.7, y - s * 0.4, x + s * 0.7, y - s * 0.4, 3.2, c);
                         capsule(x, y - s * 0.4, x, y + s, 3.2, c); }     // t
  else { capsule(x - s * 0.6, y + s, x - s * 0.6, y - s, 3.2, c);
         capsule(x - s * 0.6, y, x + s * 0.6, y - s * 0.6, 3.2, c); }    // k-ish
}
for (let row = 0; row < 9; row++) {
  const y = 196 + row * 40;
  let x = 138 + (row % 3) * 26;
  const endX = 896 - (row % 4) * 60;
  while (x < endX) {
    const wordLen = 3 + Math.floor(rnd() * 7);
    for (let i = 0; i < wordLen && x < endX; i++) {
      glyph(x, y, 11, row > 5 && rnd() < 0.22 ? C.alert : (rnd() < 0.3 ? C.glyphSoft : C.glyph));
      x += 27;
    }
    x += 30 + rnd() * 26; // word gap
  }
}
// blinking cursor block after the last line of gibberish
rrect(700, 500, 728, 532, 4, C.glyph);
// error popup on the screen's right edge: a paw print, the signed confession
rrect(786, 416, 910, 540, 16, C.ink);
rrect(794, 424, 902, 532, 12, C.white);
rrect(794, 424, 902, 458, 12, C.alert);
ellipse(848, 506, 30, 23, C.alert);
for (const [ox, oy] of [[-34, -22], [-12, -32], [12, -32], [34, -22]] as const)
  ellipse(848 + ox, 506 + oy, 11, 14, C.alert);
// red squiggle underline under the worst line
for (let i = 0; i < 14; i++)
  capsule(150 + i * 34, 452 + (i % 2) * 10, 184 + i * 34, 462 - (i % 2) * 10, 4, C.alert);

// monitor stand peeking below the frame
poly([[452, 596], [572, 596], [606, 668], [418, 668]], C.frame);
rrect(368, 656, 656, 690, 16, C.ink);

// desk surface
rect(0, 684, 1024, 1024, C.desk);
rect(0, 684, 1024, 700, C.deskDark);
for (const gx of [150, 400, 650, 900]) rect(gx, 700, gx + 5, 1024, C.deskDark);

// ---- the keyboard: a big trapezoid slab across the foreground ----
poly([[36, 1024], [128, 742], [896, 742], [988, 1024]], C.ink);
poly([[52, 1024], [140, 756], [884, 756], [972, 1024]], C.board);
// rows of keycaps in shallow perspective; a few are depressed / tilted
// where the guilty paw is still pressing
const keyRows: [number, number, number][] = [ // y, key height, count
  [776, 44, 12], [834, 52, 12], [902, 60, 11], [976, 44, 9],
];
keyRows.forEach(([ky, kh, n], ri) => {
  const inset = 96 - ri * 22;
  const x0 = inset, x1 = 1024 - inset;
  const kw = (x1 - x0) / n;
  for (let i = 0; i < n; i++) {
    const kx = x0 + i * kw + 5;
    const pressed = ri === 2 && i >= 7 && i <= 9; // under the planted paw
    const dy = pressed ? 10 : 0;
    rrect(kx, ky + dy + 6, kx + kw - 10, ky + kh + dy, 9, C.keyShade);
    rrect(kx, ky + dy, kx + kw - 10, ky + kh - 6 + dy, 9,
          ri === 2 && i === 8 ? C.keyRed : C.key);
    // key legend: a short dark dash/dot, no letters
    if ((i + ri) % 3 === 0) ellipse(kx + kw / 2 - 5, ky + kh / 2 - 3 + dy, 6, 6, C.keyMark);
    else capsule(kx + kw / 2 - 14, ky + kh / 2 - 3 + dy, kx + kw / 2 + 4, ky + kh / 2 - 3 + dy, 4, C.keyMark);
  }
});
// spacebar, front and centre, tail tip resting on it
rrect(330, 972, 700, 1018, 12, C.keyShade);
rrect(330, 964, 700, 1010, 12, C.key);

// ---- the cat: sitting squarely on the keyboard, caught ----
// tail curling around the right side, tip on the spacebar
arc(640, 830, 320, 150, Math.PI * 0.05, Math.PI * 0.62, 38, C.ink);
arc(640, 830, 320, 150, Math.PI * 0.05, Math.PI * 0.62, 30, C.cat);
for (const a of [0.18, 0.34, 0.5])
  capsule(640 + 292 * Math.cos(a * Math.PI), 830 + 128 * Math.sin(a * Math.PI),
          640 + 348 * Math.cos(a * Math.PI), 830 + 172 * Math.sin(a * Math.PI),
          11, C.catStripe);
ellipse(668, 978, 46, 28, C.ink, 0.25); // cream tail tip on the spacebar
ellipse(668, 976, 38, 21, C.cream, 0.25);

// haunches and body planted over the middle rows of keys
ellipse(500, 736, 292, 224, C.ink);
ellipse(500, 730, 280, 212, C.cat);
ellipse(412, 612, 168, 78, C.catLight, -0.18); // shoulder sheen
ellipse(500, 786, 186, 138, C.cream); // belly
arc(500, 786, 128, 94, Math.PI * 0.18, Math.PI * 0.82, 7, C.catLight);
for (const [sx, sy, ex, ey] of [[300, 640, 322, 700], [700, 640, 678, 700]] as const)
  capsule(sx, sy, ex, ey, 12, C.catStripe); // flank stripes
// hind feet splayed on the keys, left and right
ellipse(252, 892, 96, 58, C.ink, 0.3);
ellipse(252, 888, 86, 49, C.cat, 0.3);
ellipse(212, 924, 58, 38, C.ink, 0.3);
ellipse(212, 921, 50, 31, C.cream, 0.3);
for (const tx of [182, 210, 238]) capsule(tx, 900, tx - 6, 922, 5, C.catStripe);
ellipse(748, 892, 96, 58, C.ink, -0.3);
ellipse(748, 888, 86, 49, C.cat, -0.3);

// raised left paw (viewer left): palm-out "wasn't me" denial gesture
limb(330, 700, 196, 560, 40, C.cat);
ellipse(178, 512, 74, 88, C.ink, -0.18);
ellipse(178, 510, 65, 79, C.cat, -0.18);
ellipse(178, 536, 34, 28, C.pad); // main pad facing the viewer
for (const [tx, ty] of [[132, 470], [166, 452], [202, 452], [230, 474]] as const)
  ellipse(tx, ty, 15, 19, C.pad, -0.18); // toe beans

// planted right paw (viewer right): still pressing the keys, toes spread
limb(664, 712, 742, 862, 44, C.cat);
ellipse(756, 908, 92, 66, C.ink, -0.12);
ellipse(756, 904, 82, 57, C.cat, -0.12);
ellipse(756, 884, 52, 30, C.catLight, -0.12); // paw top sheen
for (const [tx, ty] of [[700, 946], [742, 958], [786, 956], [822, 940]] as const) {
  ellipse(tx, ty, 24, 20, C.ink);
  ellipse(tx, ty - 3, 19, 15, C.cream); // toe tips gripping keycaps
}
// one keycap already launched by the paw, tumbling mid-air above the keys
poly([[836, 706], [892, 684], [910, 732], [854, 756]], C.ink);
poly([[843, 708], [887, 691], [901, 728], [858, 748]], C.key);
ellipse(872, 720, 8, 8, C.keyMark);
sparkle(928, 668, 18, C.gold);
sparkle(818, 652, 13, C.gold);
// (press impact is told by the depressed red keycap and the launched one)

// ---- head: enormous, innocent, absolutely denying everything ----
// ears: left up, right flattened in guilt
poly([[316, 330], [268, 132], [452, 238]], C.ink);
poly([[326, 316], [292, 168], [432, 246]], C.cat);
poly([[340, 296], [318, 204], [404, 254]], C.pink);
poly([[688, 238], [856, 210], [720, 356]], C.ink); // flattened ear
poly([[686, 252], [822, 232], [712, 338]], C.cat);
poly([[692, 268], [786, 254], [710, 322]], C.pink);
ellipse(512, 420, 252, 232, C.ink);
ellipse(512, 414, 240, 220, C.cat);
ellipse(420, 292, 128, 56, C.catLight, -0.2); // forehead sheen
for (const fx of [452, 512, 572]) capsule(fx, 222, fx, 268, 11, C.catStripe);
ellipse(512, 534, 132, 84, C.cream); // muzzle
ellipse(512, 500, 26, 18, C.nose);
capsule(512, 516, 512, 534, 5, C.ink);
// tiny flat "who, me?" mouth, slightly off-centre
arc(512, 536, 30, 20, Math.PI * 0.15, Math.PI * 0.85, 7, C.ink);
ellipse(356, 512, 38, 22, C.pink); // cheeks
ellipse(668, 512, 38, 22, C.pink);
// huge wide innocent eyes, pupils small and lifted to the viewer
for (const ex of [404, 620]) {
  ellipse(ex, 410, 66, 78, C.ink);
  ellipse(ex, 410, 57, 69, C.white);
  ellipse(ex, 398, 27, 36, C.ink); // pupil
  ellipse(ex - 10, 382, 10, 14, C.white); // big highlight
  ellipse(ex + 12, 420, 5, 7, C.white);
}
// raised pleading brows: high soft arcs, inner ends lifted (not angry)
arc(404, 356, 62, 44, Math.PI * 1.18, Math.PI * 1.82, 9, C.ink);
arc(620, 356, 62, 44, Math.PI * 1.18, Math.PI * 1.82, 9, C.ink);
// one tiny fang poking from the innocent smile
poly([[540, 552], [560, 552], [550, 578]], C.white);
// whiskers, bristling
for (const s of [-1, 1]) {
  capsule(512 + s * 92, 506, 512 + s * 238, 478, 5, C.cream);
  capsule(512 + s * 96, 532, 512 + s * 234, 540, 5, C.cream);
  capsule(512 + s * 88, 556, 512 + s * 212, 596, 5, C.cream);
}
// crooked halo: the denial, visualised (tilted, slipping to one side)
arc(524, 148, 118, 34, 0, Math.PI * 2, 13, C.goldDark);
arc(524, 144, 118, 34, 0, Math.PI * 2, 10, C.gold);
sparkle(664, 112, 16, C.gold);
sparkle(390, 124, 12, C.gold);
// guilty sweat drops flying off, outlined so they read on the screen
for (const [dx, dy, ds, dr] of [[812, 404, 1.25, 0.7], [224, 404, 1.0, -0.7]] as const) {
  drop(dx, dy, ds * 1.18, C.ink, dr);
  drop(dx, dy, ds, C.bubble, dr);
}

// ---- evidence on the desk ----
// tipped mug, coffee puddle, paw prints leading to the keyboard
ellipse(118, 762, 74, 20, C.coffee);
poly([[150, 706], [222, 724], [210, 770], [146, 754]], C.ink);
poly([[158, 714], [212, 728], [203, 760], [154, 748]], C.teal);
ellipse(216, 744, 15, 24, C.cream, 0.2);
arc(148, 730, 22, 18, Math.PI * 0.4, Math.PI * 1.5, 7, C.tealDark);
for (const [pxx, pyy, pr] of [[128, 876, 0.4], [112, 954, -0.3]] as const) {
  ellipse(pxx, pyy, 17, 13, C.coffee, pr); // coffee paw print
  for (const [ox, oy] of [[-16, -14], [0, -18], [16, -14]] as const)
    ellipse(pxx + ox, pyy + oy, 6, 8, C.coffee, pr);
}
// mouse squeezed at the far right edge, cord tangled around the tail
arc(950, 756, 44, 28, Math.PI * 0.9, Math.PI * 2.1, 6, C.ink);
ellipse(956, 818, 44, 58, C.ink, 0.2);
ellipse(956, 814, 37, 50, C.teal, 0.2);
capsule(949, 772, 961, 810, 5, C.tealDark);
ellipse(956, 794, 8, 12, C.gold); // scroll wheel

// ---- downsample + PNG encode ----
const raw = Buffer.alloc(1024 * (1 + 1024 * 3));
for (let y = 0; y < 1024; y++) {
  raw[y * (1 + 3072)] = 0;
  for (let x = 0; x < 1024; x++) {
    for (let ch = 0; ch < 3; ch++) {
      let s = 0;
      for (let dy = 0; dy < SS; dy++)
        for (let dx = 0; dx < SS; dx++)
          s += buf[((y * SS + dy) * W + x * SS + dx) * 3 + ch];
      raw[y * (1 + 3072) + 1 + x * 3 + ch] = Math.round(s / (SS * SS));
    }
  }
}

const crcTable = new Int32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c;
});
function crc32(b: Buffer): number {
  let c = -1;
  for (const byte of b) c = crcTable[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ -1) >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}
const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(1024, 0); ihdr.writeUInt32BE(1024, 4);
ihdr[8] = 8; ihdr[9] = 2; // 8-bit RGB
const png = Buffer.concat([
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
  chunk("IHDR", ihdr),
  chunk("IDAT", deflateSync(raw, { level: 9 })),
  chunk("IEND", Buffer.alloc(0)),
]);

mkdirSync("/output", { recursive: true });
writeFileSync("/output/entry.png", png);
console.log(`wrote /output/entry.png ${png.length} bytes`);
