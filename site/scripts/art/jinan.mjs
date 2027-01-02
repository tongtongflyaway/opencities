// Draws four landmarks of Jinan, and the old halls at Baotu Spring and in Xingguochan Temple.
//   node site/scripts/art/jinan.mjs chaoran .cache/chaoran.glb     (or cathedral, jiefang, ifc, or a hall from HALLS)
// Plans and turns come from OpenStreetMap, in meters east and north of the spot in SPOTS. Sizes that no outline or source gives are estimates.
import { writeFileSync } from "node:fs";
import { glb, mix, shape } from "./tools.mjs";

export const SPOTS = { chaoran: "36.67481, 117.02588", cathedral: "36.68576, 117.06006", jiefang: "36.66279, 117.02768", ifc: "36.66959, 117.09779" };
/** Each hall's spot, its turn from east, half its length and depth, and its height. The heights are estimates. */
export const HALLS = {
  "luoyuan": ["36.660924, 117.009425", 4.1, 6.7, 5.3, 10.5],
  "luoyuan-rear": ["36.660793, 117.009440", -85.3, 8.0, 6.6, 9.5],
  "sanhuang": ["36.661162, 117.009422", 3.0, 6.9, 5.0, 9],
  "daxiong": ["36.637364, 117.029423", -87.5, 13.0, 6.6, 10.5],
  "guanyin": ["36.637283, 117.029272", 1.3, 7.3, 3.1, 7],
  "ancestors": ["36.637281, 117.029110", 1.3, 7.2, 3.0, 7],
  "main-gate": ["36.637398, 117.029743", -88.4, 8.6, 3.4, 7.5],
  "east-gate": ["36.637422, 117.029586", -85.1, 8.1, 4.2, 7],
  "meditation": ["36.637514, 117.029055", 1.6, 7.7, 2.0, 6.4],
  "jade-buddha": ["36.637516, 117.029250", 0.0, 9.7, 2.0, 6.4],
  "guest": ["36.637523, 117.029490", 2.2, 11.8, 1.7, 8],
};
const { PI, cos, sin, abs, max, min, hypot } = Math, [, , which, file] = process.argv, s = shape(), at = (e, n, y) => [e, y, -n];
/** A frame of its own for each building: `u` to its right and `v` to its back, turned by `deg` from east. */
const frame = (e, n, deg) => { const a = (deg * PI) / 180, c = cos(a), d = sin(a); return (u, v, y) => at(e + u * c - v * d, n + u * d + v * c, y); };
const turned = (m, C, u, v, list, sides = 12, { flute = 0, turn = 0 } = {}) => s.skin(m, list.map(([y, r]) => Array.from({ length: sides }, (_, i) => { const a = (i / sides) * 2 * PI + turn, q = max(r, 0.02) * (flute && i % 2 ? 1 - flute : 1); return C(u + q * cos(a), v + q * sin(a), y); })), { base: true });
const block = (m, C, u0, u1, v0, v1, y0, y1) => s.skin(m, [y0, y1].map((y) => [C(u0, v0, y), C(u1, v0, y), C(u1, v1, y), C(u0, v1, y)]), { base: true });
const DARK = "paint #3a3532", GLASS = "glass #53656f", DOOR = "wood #6b4231";

/** A tiled roof with hips that curve and corners that lift. It covers `w` by `d` meters (halves), rises to `top` over a hole of `iw` by `id`, and has a pale soffit. */
function hips(m, C, u, v, w, d, iw, id, y0, top, { lift = 0.7, rib = "" } = {}) {
  const N = 10, K = 5, side = [], edge = (a, b) => Array.from({ length: N }, (_, i) => mix(a, b, i / N));
  const ringAt = (t) => { const W = mix(w, iw, t), D = mix(d, id, t), y = mix(y0, top, t ** 1.35), p = [...edge(-1, 1).map((k) => [k, -1]), ...edge(-1, 1).map((k) => [1, k]), ...edge(1, -1).map((k) => [k, 1]), ...edge(1, -1).map((k) => [-1, k])]; return p.map(([a, b]) => C(u + a * W, v + b * D, y + lift * (1 - t) ** 3 * min(abs(a), abs(b)) ** 7)); };
  for (let k = 0; k <= K; k++) side.push(ringAt(k / K));
  s.skin(m, side, { cap: iw > 0.2 && id > 0.2 });
  const e = side[0], low = e.map(([x, y, z]) => [x, y - 0.35, z]); for (let i = 0; i < e.length; i++) { const j = (i + 1) % e.length; s.quad("paint #8c4a34", low[i], low[j], e[j], e[i]); }
  s.quad("paint #7d6a55", C(u - w, v + d, y0 - 0.2), C(u + w, v + d, y0 - 0.2), C(u + w, v - d, y0 - 0.2), C(u - w, v - d, y0 - 0.2));
  if (rib) for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) for (let k = 0; k < K; k++) { const q = (t) => { const p = C(u + a * mix(w, iw, t), v + b * mix(d, id, t), mix(y0, top, t ** 1.35) + lift * (1 - t) ** 3 + 0.12); return p; }; s.bar(rib, q(k / K), q((k + 1) / K), 0.36); }
}
/** The gable roof above, with its ridge along `u` or along `v`. */
function gable(m, C, u, v, w, d, y0, top, { wall = "paint #a5402f", ridge = "", alongV = false, over = 0 } = {}) {
  const p = (a, b, y) => (alongV ? C(u - b, v + a, y) : C(u + a, v + b, y)), K = 4, h = (t) => mix(y0, top, t ** 1.25);
  for (const k of [-1, 1]) { for (let i = 0; i < K; i++) { const [t0, t1] = [i / K, (i + 1) / K], q = [p(-w - over, k * d * (1 - t0), h(t0)), p(w + over, k * d * (1 - t0), h(t0)), p(w + over, k * d * (1 - t1), h(t1)), p(-w - over, k * d * (1 - t1), h(t1))]; if (k > 0) q.reverse(); s.quad(m, ...q); if (over) s.quad(m, ...[...q].reverse().map(([x, y, z]) => [x, y - 0.25, z])); const e = [p(k * w, -d * (1 - t0), h(t0)), p(k * w, d * (1 - t0), h(t0)), p(k * w, d * (1 - t1), h(t1)), p(k * w, -d * (1 - t1), h(t1))]; if (k < 0) e.reverse(); s.quad(wall, ...e); } }
  if (ridge) { s.bar(ridge, p(-w - over, 0, top + 0.3), p(w + over, 0, top + 0.3), 0.7); for (const k of [-1, 1]) s.bar(ridge, p(k * (w + over - 0.3), 0, top + 0.3), p(k * (w + over + 0.2), 0, top + 1.5), 0.55); }
}
const columns = (m, C, list, y0, y1, r) => { for (const [u, v] of list) turned(m, C, u, v, [[y0, r * 1.25], [y0 + 0.5, r], [y1, r * 0.94]], 10); };

const draw = {
  // Seven floors in the manner of the Song dynasty, under copper tiles, on a white base. Each tier is a cross: a middle with a porch on every side.
  chaoran() {
    const C = frame(-4.6, -0.7, 5), TILE = "copper #6b5136", RIB = "copper #86663f", RED = "copper #7a4630", WALL = "paint #a8693f", PANE = "lamp #c98d4e", BASE = "stone #d9d6cc", GOLD = "gold #c79a45";
    block(BASE, C, -15.5, 15.5, -18, 18, 0, 1.6); block(BASE, C, -14.2, 14.2, -16.7, 16.7, 1.6, 3.2);
    const rail = (u0, u1, v0, v1, y) => { const p = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]; p.forEach((a, i) => { const b = p[(i + 1) % 4], n = Math.round(hypot(b[0] - a[0], b[1] - a[1]) / 2); s.bar(BASE, C(...a, y + 1), C(...b, y + 1), 0.16); for (let k = 0; k < n; k++) s.bar(BASE, C(mix(a[0], b[0], k / n), mix(a[1], b[1], k / n), y), C(mix(a[0], b[0], k / n), mix(a[1], b[1], k / n), y + 1.25), 0.24); }); };
    rail(-15.3, 15.3, -17.8, 17.8, 1.6); rail(-14, 14, -16.5, 16.5, 3.2);
    const foot = [3.2, 12, 20, 28, 36], top = 41.4;
    for (let f = 0; f < 5; f++) { const k = f * 0.75, U = 8.9 - k * 0.8, V = 10.6 - k, y0 = foot[f], y1 = f < 4 ? foot[f + 1] : top, arm = [[U * 0.72, V + 3.6 - k * 0.4], [U + 2.9 - k * 0.3, V * 0.66]];
      for (const [a, b] of [[U, V], ...arm]) { block(WALL, C, -a, a, -b, b, y0, y1);
        for (const [face, long] of [[-1, true], [1, true], [-1, false], [1, false]]) { const L = long ? a : b, D = long ? b : a, n = max(3, Math.round((2 * L) / 2.9)), p = (q, y, o = 0.07) => (long ? C(-face * q, face * (D + o), y) : C(face * (D + o), face * q, y)); for (let i = 0; i < n; i++) { const q = -L + ((i + 0.5) * 2 * L) / n, h = L / n - 0.3; s.quad(PANE, p(q - h, y0 + 1.1), p(q + h, y0 + 1.1), p(q + h, y1 - 3), p(q - h, y1 - 3)); s.bar(RED, p(q, y0 + 1, 0.12), p(q, y1 - 3, 0.12), 0.16); s.bar(RED, p(q - h, (y0 + y1) / 2 - 1, 0.12), p(q + h, (y0 + y1) / 2 - 1, 0.12), 0.16); } for (let i = 0; i <= n; i++) { const q = -L + (i * 2 * L) / n; s.bar(RED, p(q, y0, 0.2), p(q, y1 - 1, 0.2), 0.5); } } }
      if (f < 4) for (const [a, b] of [[U, V], ...arm]) { hips(TILE, C, 0, 0, a + 2.1, b + 2.1, a - 0.6, b - 0.6, y1 - 2, y1 - 0.1, { lift: 0.9, rib: RIB }); block(RED, C, -a - 0.9, a + 0.9, -b - 0.9, b + 0.9, y1 - 0.15, y1 + 0.1); rail2(C, RED, a + 0.9, b + 0.9, y1); } }
    // The top: two gables that cross, over one more eave.
    const k = 3, U = 8.9 - k * 0.8, V = 10.6 - k; hips(TILE, C, 0, 0, U + 4.4, V + 4.4, U - 1, V - 1, top - 1.8, top + 1.4, { lift: 1.3, rib: RIB }); gable(TILE, C, 0, 0, V + 1.8, U - 1.2, top + 0.9, 49.4, { alongV: true, wall: WALL, ridge: RIB, over: 0.5 }); gable(TILE, C, 0, 0, U + 2.2, V - 2.6, top + 0.9, 49.4, { wall: WALL, ridge: RIB, over: 0.5 }); turned(GOLD, C, 0, 0, [[49.2, 0.9], [50, 1], [50.5, 0.45], [51, 0.6], [51.7, 0.04]], 10);
    // The lower hall on the east side.
    const E = frame(16.8, 1.7, 4.3); block(BASE, E, -9.4, 9.6, -9.6, 9.6, 0, 3.2); block(WALL, E, -9.6, 6.6, -6.4, 6.4, 3.2, 9.2); columns(RED, E, [-7, -2.5, 2, 6.5].flatMap((u) => [[u, -7.3], [u, 7.3]]).concat([-4.4, 0, 4.4].map((v) => [7.6, v])), 3.2, 8.6, 0.32); hips(TILE, E, -1, 0, 10, 8.6, 7.6, 5.4, 8.4, 10.4, { lift: 0.8, rib: RIB }); gable(TILE, E, -1, 0, 7.6, 5.4, 10.4, 14, { wall: WALL, ridge: RIB });
  },

  // Gray stone with two towers over the west front, a cross of transepts and two slender towers beside the round east end.
  cathedral() {
    const STONE = "ashlar #a39d92", TRIM = "stone #b3ada1", TILE = "slate #55585a", C = frame(-34.6, -4.6, -82.1), TOP = 48;
    const pane = (m, u, v, [nu, nv], wide, y0, y1, out = 0.1) => { const w = wide / 2, p = (q, y) => C(u + nu * out - nv * q, v + nv * out + nu * q, y); s.quad(m, p(-w, y0), p(w, y0), p(w, y1 - w * 1.5), p(-w, y1 - w * 1.5)); s.tri(m, p(-w, y1 - w * 1.5), p(w, y1 - w * 1.5), p(0, y1)); };
    const spike = (u, v, y0, y1, r) => turned(TRIM, C, u, v, [[y0, r], [mix(y0, y1, 0.6), r * 0.9], [mix(y0, y1, 0.62), r * 1.15], [mix(y0, y1, 0.66), r * 0.7], [y1, 0.04]], 4, { turn: PI / 4 });
    const cross = (u, v, y, h) => { s.bar(DARK, C(u, v, y), C(u, v, y + h), 0.2); s.bar(DARK, C(u - h * 0.28, v, y + h * 0.66), C(u + h * 0.28, v, y + h * 0.66), 0.2); };
    block(STONE, C, -10.3, 10.3, 5, 39, 0, 8.6); for (const k of [-1, 1]) { const q = [C(k * 10.5, 5, 8.6), C(k * 10.5, 39, 8.6), C(k * 5.9, 39, 12), C(k * 5.9, 5, 12)]; if (k < 0) q.reverse(); s.quad(TILE, ...q); }
    block(STONE, C, -6, 6, 0.8, 55, 0, 17); gable(TILE, C, 0, 27.9, 27.1, 6.1, 17, 24.5, { alongV: true, wall: STONE, over: 0.1 }); block(STONE, C, -14.4, 14.4, 39.4, 52, 0, 15.5); gable(TILE, C, 0, 45.7, 14.4, 6.4, 15.5, 22.5, { wall: STONE });
    for (const k of [-1, 1]) { for (let i = 0; i < 6; i++) { const v = 9.5 + i * 5.2; pane(GLASS, k * 10.3, v, [k, 0], 1.7, 2.4, 7.4); pane(GLASS, k * 6, v, [k, 0], 1.8, 12.4, 16.4); spike(k * 10.7, v + 2.6, 0, 13, 0.7); s.bar(TRIM, C(k * 10.5, v + 2.6, 10.6), C(k * 6.1, v + 2.6, 15.2), 0.45); } pane(GLASS, k * 14.4, 45.7, [k, 0], 4, 5, 15); for (const v of [39.6, 51.8]) spike(k * 14.4, v, 0, 22, 0.85); }
    // The round end, and the two towers beside it.
    { const half = (r, y0, y1, tip) => { const ring = (q, y) => Array.from({ length: 9 }, (_, i) => { const t = (i / 8) * PI; return C(q * cos(t), 55 + q * sin(t), y); }).concat([C(-q, 52, y), C(q, 52, y)]); s.skin(STONE, [ring(r, y0), ring(r, y1)]); s.skin(TILE, [ring(r + 0.25, y1), ring(0.3, tip)]); }; half(6, 0, 15, 22); for (let i = 0; i < 5; i++) { const t = ((i + 0.5) / 5) * PI; pane(GLASS, 5.85 * cos(t), 55 + 5.85 * sin(t), [cos(t), sin(t)], 1.7, 4, 13); spike(6.3 * cos((i / 5) * PI), 55 + 6.3 * sin((i / 5) * PI), 0, 18, 0.55); } }
    for (const k of [-1, 1]) { block(STONE, C, k * 8.6 - 1.9, k * 8.6 + 1.9, 51.4, 55.2, 0, 25); for (const [nu, nv] of [[0, 1], [k, 0]]) pane(DARK, k * 8.6 + nu * 1.9, 53.3 + nv * 1.9, [nu, nv], 1.2, 18.5, 24); for (const a of [-1, 1]) for (const b of [-1, 1]) spike(k * 8.6 + a * 1.8, 53.3 + b * 1.8, 24, 28.5, 0.4); turned(TRIM, C, k * 8.6, 53.3, [[25, 2.3], [35, 0.08]], 8, { turn: PI / 8 }); }
    // The front: a high gable between the towers, full of narrow windows, over three carved doors.
    const F = 0.8; s.tri(STONE, C(-6.2, F, 17), C(6.2, F, 17), C(0, F, 27.5)); s.tri(STONE, C(6.2, F + 0.9, 17), C(-6.2, F + 0.9, 17), C(0, F + 0.9, 27.5)); for (const k of [-1, 1]) { s.bar(TRIM, C(k * 6.2, F + 0.4, 17), C(0, F + 0.4, 27.6), 0.7); for (const t of [0.25, 0.5, 0.75]) spike(k * 6.2 * (1 - t), F + 0.4, 17 + 10.5 * t, 19.6 + 10.5 * t, 0.3); } spike(0, F + 0.4, 27, 30, 0.45); cross(0, F + 0.4, 29.8, 1.8);
    const disc = (m, r, y, out) => { for (let i = 0; i < 20; i++) { const p = (k) => C(r * cos((k / 20) * 2 * PI), F - out, y + r * sin((k / 20) * 2 * PI)); s.tri(m, C(0, F - out, y), p(i), p(i + 1)); } }; disc(TRIM, 2.9, 13, 0.1); disc(GLASS, 2.4, 13, 0.18); for (let i = 0; i < 6; i++) s.bar(TRIM, C(-2.4 * cos((i / 6) * PI), F - 0.22, 13 - 2.4 * sin((i / 6) * PI)), C(2.4 * cos((i / 6) * PI), F - 0.22, 13 + 2.4 * sin((i / 6) * PI)), 0.18);
    for (let i = -3; i <= 3; i++) pane(DARK, i * 1.3, F, [0, -1], 0.7, 17.6, 21.6 - abs(i) * 1.1); pane(TRIM, 0, F, [0, -1], 5.6, 0, 9.4, 0.1); pane("stone #938d82", 0, F, [0, -1], 4.2, 0, 7.8, 0.2); pane(DOOR, 0, F, [0, -1], 2.8, 0, 6, 0.3);
    for (const [u0, u1] of [[-10.9, -5.9], [5.9, 10.9]]) { const u = (u0 + u1) / 2, v = 2.9, a = 2.5, b = 2.9; block(STONE, C, u0, u1, 0, 5.8, 0, 30); for (const y of [9.6, 16.6, 23, 29.6]) block(TRIM, C, u0 - 0.25, u1 + 0.25, -0.25, 6.05, y, y + 0.45); pane(TRIM, u, 0, [0, -1], 3.3, 0, 7.2, 0.1); pane(DOOR, u, 0, [0, -1], 2, 0, 5.2, 0.2);
      for (const [nu, nv] of [[0, -1], [1, 0], [-1, 0], [0, 1]]) { const e = [u + nu * a, v + nv * b]; for (const [y0, y1] of [[10.8, 15.6], [17.8, 22.2], [24.2, 29]]) for (const q of y0 > 24 ? [-0.95, 0.95] : [0]) pane(DARK, e[0] - nv * q, e[1] + nu * q, [nu, nv], y0 > 24 ? 1.1 : 1.3, y0, y1); }
      for (const p of [-1, 1]) for (const q of [-1, 1]) spike(u + p * a, v + q * b, 0, 35.5, 0.62); turned(TRIM, C, u, v, [[30, 2.7], [32.5, 2.4], [TOP - 3, 0.12]], 8, { turn: PI / 8 }); for (let i = 0; i < 4; i++) { const t = (i / 2) * PI; pane(DARK, u + 2.25 * cos(t), v + 2.25 * sin(t), [cos(t), sin(t)], 0.9, 30.4, 33.4); } cross(u, v, TOP - 3.1, 3.1); }
  },

  // A pavilion with yellow tiles on a stone platform, where the corner of the city wall stood.
  jiefang() {
    const ring = (k, y) => [[-15.9, 18.5], [-12, -31.2], [25.5, -28.7], [20.4, 21.1]].map(([e, n]) => at(4.5 + (e - 4.5) * k, -5 + (n + 5) * k, y)).slice(), STONE = "ashlar #8f8b82", PALE = "stone #d2cec3", TILE = "slate #c8952f", RIB = "paint #d9aa45", RED = "paint #9a3428", BEAM = "paint #3f6b66", C = frame(4.6, -4.8, 3);
    s.skin(STONE, [ring(1, 0), ring(0.94, 9.4)]); s.skin(PALE, [ring(0.96, 9.4), ring(0.96, 10)]); const q = ring(0.945, 10); q.forEach((a, i) => { const b = q[(i + 1) % 4], n = Math.round(hypot(b[0] - a[0], b[2] - a[2]) / 2.2), p = (t, y) => [mix(a[0], b[0], t), y, mix(a[2], b[2], t)]; s.bar(PALE, p(0, 11), p(1, 11), 0.18); for (let k = 0; k < n; k++) { s.bar(PALE, p(k / n, 10), p(k / n, 11.35), 0.28); s.quad(PALE, p(k / n, 10.1), p((k + 1) / n, 10.1), p((k + 1) / n, 10.8), p(k / n, 10.8)); } });
    block(PALE, C, -13.6, 13.6, -13.6, 13.6, 10, 10.6);
    // The gallery around the hall.
    const outer = 12.6, n = 8; columns(RED, C, Array.from({ length: n * 4 }, (_, i) => { const t = -outer + ((i % n) * 2 * outer) / n; return [[t, -outer], [outer, t], [-t, outer], [-outer, -t]][Math.floor(i / n)]; }), 10.6, 14.6, 0.24); for (const k of [-1, 1]) { s.bar(BEAM, C(-outer, k * outer, 14.6), C(outer, k * outer, 14.6), 0.5); s.bar(BEAM, C(k * outer, -outer, 14.6), C(k * outer, outer, 14.6), 0.5); }
    hips(TILE, C, 0, 0, 14, 14, 9, 9, 14.6, 16.8, { lift: 0.7, rib: RIB });
    for (const [w, y0, y1] of [[8.6, 10.6, 21], [7.2, 21, 27]]) { block(RED, C, -w, w, -w, w, y0, y1); block(BEAM, C, -w - 0.12, w + 0.12, -w - 0.12, w + 0.12, y1 - 1.6, y1 - 0.5); for (const [face, long] of [[-1, true], [1, true], [-1, false], [1, false]]) for (let i = 0; i < 5; i++) { const c = -w + ((i + 0.5) * 2 * w) / 5, h = w / 5 - 0.35, p = (d, y) => (long ? C(-face * (c + d), face * (w + 0.08), y) : C(face * (w + 0.08), face * (c + d), y)), lo = y0 < 12 ? 17 : y0 + 0.9; s.quad(GLASS, p(-h, lo), p(h, lo), p(h, y1 - 1.9), p(-h, y1 - 1.9)); if (y0 < 12) s.quad(DARK, p(-h, 10.8), p(h, 10.8), p(h, 14.2), p(-h, 14.2)); } }
    hips(TILE, C, 0, 0, 11.4, 11.4, 7.1, 7.1, 20.6, 23, { lift: 1, rib: RIB }); hips(TILE, C, 0, 0, 10.2, 10.2, 0.5, 0.5, 26.6, 37.6, { lift: 1.2, rib: RIB }); turned("gold #d3a03a", C, 0, 0, [[37.4, 0.8], [38, 1], [38.5, 0.5], [39.1, 0.75], [40, 0.05]], 10);
  },

  // A glass tower that narrows in soft steps, like a ridge of hills. It is young, so this is only a plain shape.
  ifc() {
    const P = [[-32.1, 15.3], [-27.6, -9.3], [-23.1, -29.5], [-17, -35.5], [9.7, -32.6], [31.1, -24.1], [36.6, -19.1], [35.9, 3.2], [28.3, 27.1], [19.6, 32.3], [-3, 29.8], [-27.4, 21.2]], ring = (k, y) => P.map(([e, n]) => at(1.8 + (e - 1.8) * k, -1.5 + (n + 1.5) * k, y));
    const steps = [[0, 1], [60, 0.97], [150, 0.9], [240, 0.82], [320, 0.73], [380, 0.65], [428, 0.57]], K = (y) => { for (let i = 1; i < steps.length; i++) if (y <= steps[i][0]) return mix(steps[i - 1][1], steps[i][1], (y - steps[i - 1][0]) / (steps[i][0] - steps[i - 1][0])); return 0.57; };
    const rows = Array.from({ length: 31 }, (_, i) => (i / 30) * 420); s.skin("glass #7f99a8", rows.map((y) => ring(K(y), y))); P.forEach((_, i) => { for (let k = 0; k < 14; k++) { const [a, b] = [k, k + 1].map((v) => (v / 14) * 428), p = (y) => ring(K(y) + 0.006, y)[i]; s.bar("metal #c6ced3", p(a), p(b), 0.9); } }); s.skin("glass #93aab6", [ring(K(420), 420), ring(K(428), 428)], { cap: false }); for (let i = 0; i < 12; i++) { const r = ring(K(428), 428), q = ring(K(420), 420), j = (i + 1) % 12; s.quad("glass #93aab6", q[j], q[i], r[i], r[j]); } for (const y of [88, 176, 264, 352]) s.skin("metal #aab4ba", [ring(K(y) + 0.004, y), ring(K(y) + 0.004, y + 3)], { cap: false });
  },
};
/** A hall under gray tiles, with red columns along both long sides. */
function hall([, deg, w, d, h]) {
  const C = frame(0, 0, deg), eave = h * 0.52, TILE = "slate #5f6263", RIB = "paint #4f5253", RED = "paint #8f3b2e", WALL = "paint #a04a38", BASE = "stone #b9b4a8", a = w - 0.5, b = d - min(1.3, d * 0.3), n = max(3, 2 * Math.round(w / 3.4) + 1);
  block(BASE, C, -w, w, -d, d, -2, 0.5); block(WALL, C, -a, a, -b, b, 0.5, eave + 0.6);
  for (const k of [-1, 1]) { columns(RED, C, Array.from({ length: n + 1 }, (_, i) => [-a + (i * 2 * a) / n, k * (d - 0.4)]), 0.5, eave, 0.2); s.bar("paint #3f6b66", C(-a, k * (d - 0.4), eave - 0.1), C(a, k * (d - 0.4), eave - 0.1), 0.35);
    for (let i = 0; i < n; i++) { const q = -a + ((i + 0.5) * 2 * a) / n, g = a / n - 0.25, p = (x, y) => C(q - k * x, k * (b + 0.06), y); s.quad(i % 2 ? DARK : DOOR, p(g, 0.7), p(-g, 0.7), p(-g, eave - 0.5), p(g, eave - 0.5)); } }
  const t = min(d * 0.45, 2.4), r = eave + (h - eave) * 0.34; hips(TILE, C, 0, 0, w + 0.8, d + 0.9, w - t * 0.7, d - t, eave, r, { lift: 0.55, rib: RIB }); gable(TILE, C, 0, 0, w - t * 0.7, d - t, r, h - 0.5, { wall: WALL, ridge: RIB });
}
/** A low railing around a floor. */
function rail2(C, m, a, b, y) { const p = [[-a, -b], [a, -b], [a, b], [-a, b]]; p.forEach((q, i) => s.bar(m, C(...q, y + 1), C(...p[(i + 1) % 4], y + 1), 0.18)); }
if (HALLS[which]) hall(HALLS[which]); else draw[which]();
writeFileSync(file, glb(s));
let n = 0, high = 0; for (const p of s.sets.values()) { n += p.length / 9; for (let i = 1; i < p.length; i += 3) high = max(high, p[i]); }
console.log(`${which}: ${n} triangles, ${high.toFixed(1)} m tall, at ${SPOTS[which] ?? HALLS[which][0]}`);
