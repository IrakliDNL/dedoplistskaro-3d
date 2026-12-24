// The hand-built places. One file per topic: meta (where it is, what it clears away) and build(k) (the model), or a list `places` of such pairs.
import { ll } from '../geo.js';
const FILES = ['church', 'town', 'square', 'station', 'villages', 'ozaani', 'memorials', 'museum', 'castle', 'elia', 'gorges', 'volcano', 'river', 'airfield', 'factory'];
const got = await Promise.allSettled(FILES.map(f => import(`./${f}.js`))), D = Math.PI/180;
export const PLACES = [], TROUBLE = [];
const poly = (s, x, z) => { let c = false; for (let i = 0, j = s.length-1; i < s.length; j = i++) { const [a, b] = s[i], [d, e] = s[j]; if ((b > z) !== (e > z) && x < (d-a)*(z-b)/(e-b)+a) c = !c; } return c; };
export const inShape = (s, x, z) => typeof s[0] === 'number' ? (x-s[0])**2+(z-s[1])**2 < s[2]*s[2] : poly(s, x, z);   // circle [x, z, r] or outline [[x, z], ...]
got.forEach((g, i) => {
  if (g.status === 'rejected') { if (!/fetch|404|Failed to load|Cannot find|Importing a module/i.test(String(g.reason)) || /SyntaxError/.test(String(g.reason))) TROUBLE.push(FILES[i]+': '+(g.reason?.stack || g.reason)); return; }
  (g.value.places || [g.value]).forEach((p, j) => { const m = p.meta, [x, z] = ll(m.lon, m.lat), t = (m.turn || 0)*D; PLACES.push({ r: 60, near: 420, far: 6000, gone: [], clear: [], ...m, key: FILES[i]+(g.value.places ? ':'+j : ''), x, z, c: Math.cos(t), s: Math.sin(t), i: PLACES.length, build: p.build, terrain: p.terrain, mounds: p.mounds }); });
});
export const local = (p, x, z) => { const a = x-p.x, b = z-p.z; return [a*p.c-b*p.s, a*p.s+b*p.c]; };                        // map metres -> the place's own (turned) metres
export const cleared = (p, x, z) => { const [a, b] = local(p, x, z); return p.clear.some(s => inShape(s, a, b)); };
export const replaced = (p, x, z) => { const [a, b] = local(p, x, z); return p.gone.some(s => inShape(s, a, b)); };
export const lawned = (p, x, z) => { const [a, b] = local(p, x, z); return p.lawn.some(s => inShape(s, a, b)); };           // grass may grow here although the place is cleared
