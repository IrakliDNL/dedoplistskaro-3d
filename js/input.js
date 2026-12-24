// Keyboard, mouse and touch turned into a few simple numbers. Uses key positions, so a Georgian keyboard layout works too.
import { clamp } from './geo.js';
export class Input {
  constructor(el, onKey) {
    this.el = el; this.k = new Set(); this.look = { x: 0, y: 0 }; this.idle = 9; this.stick = { x: 0, y: 0 }; this.hold = new Set(); this.on = false; this.auto = null; this.touch = matchMedia('(pointer:coarse)').matches; const P = this.p = new Map();
    addEventListener('keydown', e => { if (/INPUT|TEXTAREA/.test(e.target.tagName) || e.metaKey || e.ctrlKey || e.altKey) return; if (this.on && /^(Arrow|Space|Slash)/.test(e.code)) e.preventDefault(); if (e.repeat) return; this.k.add(e.code); onKey(e.code, e); }); addEventListener('keyup', e => this.k.delete(e.code)); addEventListener('blur', () => { this.k.clear(); this.hold.clear(); });
    el.addEventListener('pointerdown', e => { if (!this.on) return; this.touch = e.pointerType === 'touch'; const left = this.touch && e.clientX < innerWidth*.45 && e.clientY > innerHeight*.35; P.set(e.pointerId, { x: e.clientX, y: e.clientY, ox: e.clientX, oy: e.clientY, left }); try { el.setPointerCapture(e.pointerId); } catch {} if (left) this.show?.(e.clientX, e.clientY, 0, 0); if (!this.touch && document.pointerLockElement !== el) try { el.requestPointerLock()?.catch?.(() => {}); } catch {} });
    el.addEventListener('pointermove', e => { const q = P.get(e.pointerId), lock = document.pointerLockElement === el; if (!this.on) return; if (lock) return this.turn(e.movementX, e.movementY, .0021); if (!q) return; if (q.left) { const R = 58, dx = e.clientX-q.ox, dy = e.clientY-q.oy, l = Math.hypot(dx, dy), k = l > R ? R/l : 1; this.stick.x = dx*k/R; this.stick.y = -dy*k/R; this.show?.(q.ox, q.oy, dx*k, dy*k); } else { this.turn(e.clientX-q.x, e.clientY-q.y, this.touch ? .0052 : .0032); q.x = e.clientX; q.y = e.clientY; } });
    const up = e => { const q = P.get(e.pointerId); P.delete(e.pointerId); if (q && q.left) { this.stick.x = this.stick.y = 0; this.show?.(null); } }; el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('contextmenu', e => e.preventDefault());
  }
  turn(dx, dy, s) { if (Math.abs(dx) > 400 || Math.abs(dy) > 400) return; this.look.x -= dx*s; this.look.y = clamp(this.look.y-dy*s, -1.45, 1.45); this.idle = 0; }
  has(...c) { return c.some(x => this.k.has(x) || this.hold.has(x)); }
  read() {
    if (this.auto) return this.auto; const s = this.stick, dz = v => Math.abs(v) < .14 ? 0 : (v-Math.sign(v)*.14)/.86, f = (this.has('KeyW', 'ArrowUp') ? 1 : 0)-(this.has('KeyS', 'ArrowDown') ? 1 : 0)+dz(s.y), x = clamp((this.has('KeyD', 'ArrowRight') ? 1 : 0)-(this.has('KeyA', 'ArrowLeft') ? 1 : 0)+dz(s.x)*(.35+.65*Math.abs(s.x)), -1, 1);
    return { go: clamp(f*1.25, 0, 1), stop: this.has('Space') ? 1 : clamp(-f, 0, 1), back: f < -.2, steer: x, sprint: this.has('ShiftLeft', 'ShiftRight') || s.y > .94, up: (this.has('Space', 'KeyE') ? 1 : 0)-(this.has('KeyC', 'KeyQ') ? 1 : 0), f: clamp(f, -1, 1), x };
  }
}
