// One coordinate system: metres, x east, y up, z south, origin at the reference point. Same maths as tools/geo.py.
export const LON0 = 46.2430, LAT0 = 41.3169, TILE = 200, BLOCK = 3200;
const A = 6378137, E2 = 0.00669437999014, EP2 = E2 / (1 - E2), D = Math.PI / 180, E4 = E2 * E2, E6 = E4 * E2;
const M = p => A * ((1 - E2/4 - 3*E4/64 - 5*E6/256) * p - (3*E2/8 + 3*E4/32 + 45*E6/1024) * Math.sin(2*p) + (15*E4/256 + 45*E6/1024) * Math.sin(4*p) - (35*E6/3072) * Math.sin(6*p));
const M0 = M(LAT0 * D);
export function ll(lon, lat) {
  const p = lat * D, s = Math.sin(p), c = Math.cos(p), t = (s/c) ** 2, C = EP2*c*c, N = A / Math.sqrt(1 - E2*s*s), a = (lon - LON0) * D * c;
  return [N * (a + (1-t+C) * a**3/6 + (5-18*t+t*t+72*C-58*EP2) * a**5/120), -(M(p) - M0 + N*(s/c) * (a*a/2 + (5-t+9*C+4*C*C) * a**4/24))];
}
export function inv(x, z) {
  let lon = LON0 + x / (111320 * Math.cos(LAT0*D)), lat = LAT0 - z / 111050;
  for (let i = 0; i < 6; i++) { const [px, pz] = ll(lon, lat); lon += (x - px) / (111320 * Math.cos(lat*D)); lat -= (z - pz) / 111050; }
  return [lon, lat];
}
export async function get(u, n = 4) {            // a file; asked for again when the connection stumbles
  for (let i = 1; ; i++) try { const r = await fetch(u); if (r.ok || r.status === 404) return r; throw new Error(u+' '+r.status); } catch (e) { if (i >= n) throw e; await new Promise(k => setTimeout(k, 500*i*i)); }
}
export const ss = (a, b, x) => { x = (x-a)/(b-a); x = x < 0 ? 0 : x > 1 ? 1 : x; return x*x*(3-2*x); };
export const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
export function rnd(a, b = 0, c = 0) { let h = Math.imul(a|0, 374761393) ^ Math.imul(b|0, 668265263) ^ Math.imul(c|0, 2147483647 ^ 0x5bd1e995); h = Math.imul(h ^ h>>>15, 2246822519); h = Math.imul(h ^ h>>>13, 3266489917); return ((h ^ h>>>16) >>> 0) / 4294967296; }
