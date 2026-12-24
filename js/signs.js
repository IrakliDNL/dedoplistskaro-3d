// Writing on signs: all signs of one place share one picture, drawn here from real names.
import * as T from 'three';
import { signMat } from './mat.js';
const FONT = 'Geo, "Sylfaen", sans-serif', col = c => c || 'rgba(0,0,0,0)';
// the blue board before the junction at Gamarjveba, as in the photo: two directions with road numbers
function board(g, text, x, y, w, h) {
  const [r1, a1, b1, d1, r2, a2, b2, d2] = text.split('|'), T = (t, u, v, f, al = 'center') => { g.font = `700 ${f*h}px ${FONT}`; g.textAlign = al; g.fillText(t, x+u*w, y+v*h); }, sh = (t, u, v) => { g.lineWidth = h*.012; g.strokeRect(x+(u-.075)*w, y+(v-.062)*h, .15*w, .124*h); T(t, u, v+.006, .105); }, ar = (u, v, a) => { g.save(); g.translate(x+u*w, y+v*h); g.rotate(a); const q = h*.085; g.beginPath(); g.moveTo(0, -q*1.3); g.lineTo(q, 0); g.lineTo(q*.36, 0); g.lineTo(q*.36, q*1.2); g.lineTo(-q*.36, q*1.2); g.lineTo(-q*.36, 0); g.lineTo(-q, 0); g.closePath(); g.fill(); g.restore(); };
  g.fillStyle = '#1f56a8'; g.fillRect(x, y, w, h); g.strokeStyle = g.fillStyle = '#ffffff'; g.textBaseline = 'middle'; g.lineWidth = h*.018; g.strokeRect(x+h*.03, y+h*.03, w-h*.06, h*.94); g.beginPath(); g.moveTo(x+h*.03, y+h*.5); g.lineTo(x+w-h*.03, y+h*.5); g.stroke();
  sh(r1, .125, .17); T(a1, .53, .17, .135); T(b1, .53, .35, .125); T(d1, .91, .24, .15); ar(.125, .35, -Math.PI/2); T(a2, .27, .64, .135); T(b2, .27, .83, .125); T(d2, .57, .74, .15); sh(r2, .80, .62); ar(.80, .82, 0);
}
// round signs with a red ring: 50, no overtaking
function ring(g, t, x, y, w, h) {
  const X = x+w/2, Y = y+h/2, r = h*.49; g.fillStyle = '#c8202b'; g.beginPath(); g.arc(X, Y, r, 0, 7); g.fill(); g.fillStyle = '#f6f6f2'; g.beginPath(); g.arc(X, Y, r*.80, 0, 7); g.fill(); if (t !== 'no') { g.fillStyle = '#15171a'; g.font = `700 ${r*1.0}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, X, Y+r*.05); return; }
  for (const [u, c] of [[-.36, '#c8202b'], [.36, '#15171a']]) { g.fillStyle = c; g.fillRect(X+(u-.27)*r, Y-.06*r, .54*r, .2*r); g.fillRect(X+(u-.16)*r, Y-.2*r, .32*r, .16*r); g.beginPath(); g.arc(X+(u-.16)*r, Y+.16*r, .07*r, 0, 7); g.arc(X+(u+.16)*r, Y+.16*r, .07*r, 0, 7); g.fill(); }
}
export function signMesh(list, x0, z0) {
  const W = 1024, S = list.map(s => { const k = Math.min(1000/s.w, 300/s.h, 200); return { s, w: Math.ceil(s.w*k), h: Math.ceil(s.h*k), k }; }).sort((a, b) => b.h-a.h); let x = 2, y = 2, row = 0; for (const e of S) { if (x+e.w+2 > W) { x = 2; y += row+3; row = 0; } e.x = x; e.y = y; x += e.w+3; row = Math.max(row, e.h); } const H = 2**Math.ceil(Math.log2(Math.max(y+row+2, 64))), c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  const P = [], N = [], U = [], I = [], quad = (s, w, h, x, y) => {
    const o = P.length/3; for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { P.push(s.p[0]+s.r[0]*s.w/2*i+s.u[0]*s.h/2*j+s.n[0]*.015, s.p[1]+s.r[1]*s.w/2*i+s.u[1]*s.h/2*j+s.n[1]*.015, s.p[2]+s.r[2]*s.w/2*i+s.u[2]*s.h/2*j+s.n[2]*.015); N.push(...s.n); U.push((x+(i+1)/2*w)/W, 1-(y+(1-j)/2*h)/H); } I.push(o, o+1, o+2, o, o+2, o+3);
  };
  for (const { s, w, h, x, y } of S) {
    if (s.board || s.round) { (s.board ? board : ring)(g, s.text, x, y, w, h); quad(s, w, h, x, y); continue; }
    if (s.bg) { g.fillStyle = s.bg; g.fillRect(x, y, w, h); if (s.frame) { g.strokeStyle = s.frame; g.lineWidth = Math.max(2, h*.04); g.strokeRect(x+h*.04, y+h*.04, w-h*.08, h-h*.08); } } g.fillStyle = col(s.fg); g.textAlign = 'center'; g.textBaseline = 'middle'; const L = s.text.split('\n'), lh = h/L.length*(s.bg ? .86 : 1); L.forEach((t, i) => { let f = lh*.74; g.font = `${s.bold === false ? 400 : 700} ${f}px ${FONT}`; const m = g.measureText(t).width; if (m > w*.94) { f *= w*.94/m; g.font = `${s.bold === false ? 400 : 700} ${f}px ${FONT}`; } g.fillText(t, x+w/2, y+h/2+(i-(L.length-1)/2)*lh+f*.04); });
    quad(s, w, h, x, y);
  }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; const m = signMat(t), q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(P, 3)); q.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); q.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); q.setIndex(I); const o = new T.Mesh(q, m); o.position.set(x0, 0, z0); o.updateMatrix(); o.matrixAutoUpdate = false; o.receiveShadow = true; o.renderOrder = 1; o.end = () => { q.dispose(); m.dispose(); t.dispose(); }; return o;
}
