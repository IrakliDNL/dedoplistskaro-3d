// What 30 m satellite heights cannot show: gullies running down steep open slopes, rock ledges, and real mapped cliff lines made sharp.
// Where and how steep is real; the single gullies and ledges are estimated.
import { ss, rnd } from './geo.js';
const N = 131;
export function prepare(b, cliffs, rel) {         // slope at the 25 m points of a block, how much gullies belong there (map section 19), cliff pieces near it
  const h = b.dem.h, gx = b.gx = new Float32Array(N*N), gz = b.gz = new Float32Array(N*N), K = b.op = new Float32Array(N*N), x0 = b.x0, z0 = b.z0; let any = 0;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const k = j*N+i, a = i ? k-1 : k, c = i < N-1 ? k+1 : k, d = j ? k-N : k, e = j < N-1 ? k+N : k; gx[k] = (h[c]-h[a])/((c-a)*25); gz[k] = (h[e]-h[d])/((e-d)/N*25); K[k] = rel ? rel[k]/255 : 0; if (K[k] > .05) any = 1; }
  b.rough = any; b.cl = []; for (const c of cliffs || []) for (let i = 0; i+3 < c.length; i += 2) { const [xa, za, xb, zb] = [c[i], c[i+1], c[i+2], c[i+3]]; if (Math.min(xa, xb) > x0+3245 || Math.max(xa, xb) < x0-45 || Math.min(za, zb) > z0+3245 || Math.max(za, zb) < z0-45) continue; const dx = xb-xa, dz = zb-za, l = Math.hypot(dx, dz); if (l > .5) b.cl.push(xa, za, dx/l, dz/l, l, 0); }
  if (b.cl.length) { b.cc = new Uint8Array(16384); for (let s = 0; s < b.cl.length; s += 6) for (let t = 0; t <= b.cl[s+4]+12; t += 12) { const x = b.cl[s]+b.cl[s+2]*Math.min(t, b.cl[s+4]), z = b.cl[s+1]+b.cl[s+3]*Math.min(t, b.cl[s+4]); for (let q = -2; q <= 2; q++) for (let p = -2; p <= 2; p++) { const i = ((x-x0)/25|0)+p, j = ((z-z0)/25|0)+q; if (i >= 0 && j >= 0 && i < 128 && j < 128) b.cc[j*128+i] = 1; } } }
}
function ribs(x, z, cx, cz, S, lam, sd) {         // smooth stripes along the slope that branch and end, -1..1
  const i0 = Math.floor(x/S), j0 = Math.floor(z/S); let co = 1e-6, si = 0;
  for (let j = j0-1; j <= j0+1; j++) for (let i = i0-1; i <= i0+1; i++) { const dx = x-(i+rnd(i, j, sd))*S, dz = z-(j+rnd(i, j, sd+1))*S, d = 1-(dx*dx+dz*dz)/(S*S*1.56); if (d <= 0) continue; const p = (dx*cx+dz*cz)*6.2832/lam, w = d*d; co += w*Math.cos(p); si += w*Math.sin(p); } return co/Math.hypot(co, si);
}
export const R = { sl: 0, a: 0, t: 0 };           // at the last point asked for: steepness, strength of the gullies, 0 bottom .. 1 crest
export function carve(b, x, z, h) {               // new height
  const u = (x-b.x0)/25+1, v = (z-b.z0)/25+1, i = u|0, j = v|0, f = u-i, g = v-j, k = j*N+i, A = (1-f)*(1-g), B = f*(1-g), C = (1-f)*g, D = f*g, K = b.op, op = K[k]*A+K[k+1]*B+K[k+N]*C+K[k+N+1]*D, X = b.gx, Z = b.gz, gx = X[k]*A+X[k+1]*B+X[k+N]*C+X[k+N+1]*D, gz = Z[k]*A+Z[k+1]*B+Z[k+N]*C+Z[k+N+1]*D, s = Math.sqrt(gx*gx+gz*gz); R.sl = s; R.a = 0; if (op < .04 || s < .12) return h;
  const a = op*ss(.12, .42, s), cx = -gz/s, cz = gx/s, r1 = ribs(x, z, cx, cz, 66, 31, 11), r2 = ribs(x, z, cx, cz, 29, 13.5, 23); const t1 = 1-Math.acos(r1 < -1 ? -1 : r1 > 1 ? 1 : r1)/Math.PI, t2 = 1-Math.acos(r2 < -1 ? -1 : r2 > 1 ? 1 : r2)/Math.PI; R.a = a; R.t = t1*.7+t2*.3; h += a*(11*(t1-.5)+4.2*(t2-.5));   // sharp crests, V-shaped gullies
  const y = h+x*.11+z*.07, q = y/6.4, e = q-Math.floor(q), q2 = y/23, e2 = q2-Math.floor(q2), l = op*ss(.30, .80, s); return h+l*(6.4*.5*(ss(.30, .95, e)-e)+23*.42*(ss(.45, .92, e2)-e2));   // thin and thick beds
}
export function sharpen(b, x, z, out) {           // near a mapped cliff line the same drop happens within a few metres
  out[0] = x; out[1] = z; if (!b.cc[((z-b.z0)/25|0)*128+((x-b.x0)/25|0)]) return; const c = b.cl; let m = 32, sd = 0, nx = 0, nz = 0; for (let s = 0; s < c.length; s += 6) { const px = x-c[s], pz = z-c[s+1]; let t = px*c[s+2]+pz*c[s+3]; t = t < 0 ? 0 : t > c[s+4] ? c[s+4] : t; const qx = px-c[s+2]*t, qz = pz-c[s+3]*t, d = Math.sqrt(qx*qx+qz*qz); if (d < m) { m = d; sd = c[s+2]*pz-c[s+3]*px > 0 ? 1 : -1; nx = -c[s+3]*sd; nz = c[s+2]*sd; } }
  if (m >= 32) return; const w = 32*Math.pow(m/32, .36), e = (w-m)*ss(32, 24, m); out[0] = x+nx*e; out[1] = z+nz*e;
}
