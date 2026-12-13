"use strict";
const AMBIENT = 22, SPARK = 6;
const PHASES = ["solid", "powder", "liquid", "gas"];
const KEYS = ["name","label","category","phase","color","density","temp","heat","above","below","burn","explode","life","dies",
  "react","conducts","hardness","flow","slide","glow","tags","info","hidden","fixedTemp","update","source"];
const REACT_KEYS = ["with","self","other","chance","heat","minTemp","maxTemp","except"];

const Registry = {
  list: [], byName: Object.create(null),

  /** Add (or replace) an element. Throws a readable Error if the definition is wrong.
      Names used by "above", "react" and so on may be defined later; compile() checks them. */
  define(src) {
    if (!src || typeof src !== "object" || Array.isArray(src)) throw new Error("A definition must be an object { ... }");
    const fail = m => { throw new Error(`${src.name || "element"}: ${m}`); };
    for (const k in src) if (!KEYS.includes(k)) fail(`unknown field "${k}"`);
    if (!/^[a-z][a-z0-9_]*$/.test(src.name || "")) fail('"name" must be lowercase letters, digits or _');
    if (!PHASES.includes(src.phase)) fail(`"phase" must be one of ${PHASES.join(", ")}`);
    const colors = [].concat(src.color);
    if (!colors.every(c => /^#[0-9a-f]{6}$/i.test(c))) fail('"color" must be "#rrggbb" or a list of them');
    const num = (v, k) => { if (v !== undefined && !Number.isFinite(v)) fail(`"${k}" must be a number`); };
    ["density","temp","heat","hardness","flow","slide","fixedTemp"].forEach(k => num(src[k], k));
    for (const k of ["above","below"]) if (src[k] && !(Array.isArray(src[k]) && Number.isFinite(src[k][0]) && typeof src[k][1] === "string"))
      fail(`"${k}" must look like [100, "steam"]`);
    if (src.life && !(Array.isArray(src.life) && src.life.every(Number.isFinite) && src.life.length === 2)) fail('"life" must look like [20, 60]');
    if (src.burn && !Number.isFinite(src.burn.at)) fail('"burn" needs a number "at"');
    if (src.explode && !(Number.isFinite(src.explode.at) && src.explode.radius > 0 && src.explode.radius <= 30)) fail('"explode" needs "at" and a "radius" from 1 to 30');
    if (src.react && !Array.isArray(src.react)) fail('"react" must be a list');
    for (const r of src.react || []) {
      for (const k in r) if (!REACT_KEYS.includes(k)) fail(`unknown reaction field "${k}"`);
      if (typeof r.with !== "string") fail('each reaction needs "with"');
    }
    const def = {
      label: src.name.replace(/_/g, " ").replace(/^./, c => c.toUpperCase()),
      category: { solid: "Solids", powder: "Powders", liquid: "Liquids", gas: "Gases" }[src.phase],
      density: { solid: 3000, powder: 1500, liquid: 1000, gas: 1 }[src.phase],
      heat: 0.3, hardness: src.phase === "solid" ? 0.5 : 0.1, flow: 4, slide: 1, tags: [], react: [],
      ...src, colors, source: src
    };
    const old = this.byName[def.name];
    def.id = old ? old.id : this.list.length;
    this.list[def.id] = def; this.byName[def.name] = def;
    return def;
  },

  references(def) {
    const out = [];
    if (def.above) out.push(def.above[1]);
    if (def.below) out.push(def.below[1]);
    if (def.dies) out.push(def.dies);
    if (def.burn && def.burn.into) out.push(def.burn.into);
    for (const r of def.react) out.push(r.with, r.self, r.other, ...[].concat(r.except || []));
    return out.filter(n => n && n !== "*" && n[0] !== "#");
  },

  /** Turns names into ids and builds the fast lookup tables. Call after define(). */
  compile() {
    const id = n => this.byName[n].id;
    for (const d of this.list) {
      for (const n of this.references(d)) if (!this.byName[n]) throw new Error(`${d.name}: no element called "${n}"`);
      d.aboveId = d.above ? id(d.above[1]) : -1;
      d.belowId = d.below ? id(d.below[1]) : -1;
      d.diesId = d.dies ? id(d.dies) : 0;
      d.burnId = d.burn && d.burn.into ? id(d.burn.into) : -1;
      const matches = (sel, o) => sel === "*" ? o.id !== 0 && o !== d : sel[0] === "#" ? o.tags.includes(sel.slice(1)) : o.name === sel;
      d.table = null;
      for (const r of d.react) for (const o of this.list) {
        if (!matches(r.with, o) || [].concat(r.except || []).some(s => matches(s, o))) continue;
        d.table = d.table || [];
        (d.table[o.id] = d.table[o.id] || []).push({ ...r, selfId: r.self ? id(r.self) : -1, otherId: r.other ? id(r.other) : -1 });
      }
    }
  }
};
Registry.define({ name: "empty", label: "Erase", phase: "gas", color: "#0b0c10", density: 1.2, heat: 0.12, category: "Tools", hardness: 0 });

class Sim {
  constructor(w, h, rng = Math.random) {
    this.w = w; this.h = h; this.rng = rng; const n = w * h;
    this.type = new Uint16Array(n); this.temp = new Float32Array(n).fill(AMBIENT);
    this.life = new Uint16Array(n); this.burn = new Uint16Array(n); this.charge = new Uint8Array(n);
    this.mem = new Uint16Array(n); this.shade = new Uint8Array(n); this.tint = new Uint32Array(n);
    this.vx = new Float32Array(n); this.vy = new Float32Array(n);
    this.stamp = new Uint32Array(n); this.frame = 0; this.blasts = [];
    this.cell = new Cell(this);
    this.aw = Math.ceil(w / 4); this.ah = Math.ceil(h / 4);
    const an = this.aw * this.ah;
    this.press = new Float32Array(an); this.pressNext = new Float32Array(an);
    this.windX = new Float32Array(an); this.windY = new Float32Array(an);
  }
  chance(p) { return this.rng() < p; }
  inside(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h; }

  /** Turn cell i into element id. keepTemp is used for melting and freezing. */
  become(i, id, keepTemp = false) {
    const d = Registry.list[id];
    this.type[i] = id; this.burn[i] = 0; this.charge[i] = 0; this.mem[i] = 0; this.vx[i] = this.vy[i] = 0;
    this.shade[i] = this.rng() * 16 | 0; this.tint[i] = 0;
    this.life[i] = d.life ? d.life[0] + this.rng() * (d.life[1] - d.life[0]) : 0;
    if (!keepTemp && d.temp !== undefined && d.temp > this.temp[i]) this.temp[i] = d.temp;
    this.stamp[i] = this.frame;
  }
  /** Place a fresh particle (painting, scenes). */
  spawn(x, y, name) {
    if (!this.inside(x, y)) return;
    const i = y * this.w + x, d = Registry.byName[name];
    this.temp[i] = d.temp === undefined ? AMBIENT : d.temp;
    this.become(i, d.id);
  }
  swap(i, j) {
    let t;
    t = this.type[i]; this.type[i] = this.type[j]; this.type[j] = t;
    t = this.temp[i]; this.temp[i] = this.temp[j]; this.temp[j] = t;
    t = this.life[i]; this.life[i] = this.life[j]; this.life[j] = t;
    t = this.burn[i]; this.burn[i] = this.burn[j]; this.burn[j] = t;
    t = this.charge[i]; this.charge[i] = this.charge[j]; this.charge[j] = t;
    t = this.mem[i]; this.mem[i] = this.mem[j]; this.mem[j] = t;
    t = this.shade[i]; this.shade[i] = this.shade[j]; this.shade[j] = t;
    t = this.tint[i]; this.tint[i] = this.tint[j]; this.tint[j] = t;
    t = this.vx[i]; this.vx[i] = this.vx[j]; this.vx[j] = t;
    t = this.vy[i]; this.vy[i] = this.vy[j]; this.vy[j] = t;
    this.stamp[i] = this.stamp[j] = this.frame;
  }
  clear() {
    for (const a of [this.type, this.life, this.burn, this.charge, this.mem, this.vx, this.vy, this.tint, this.press, this.windX, this.windY]) a.fill(0);
    this.temp.fill(AMBIENT); this.blasts.length = 0;
  }
  airAt(x, y) { return (y >> 2) * this.aw + (x >> 2); }
  addPressure(x, y, amt) { if (this.inside(x, y)) this.press[this.airAt(x, y)] += amt; }
  addWind(x, y, fx, fy) {
    if (!this.inside(x, y)) return;
    const a = this.airAt(x, y);
    this.windX[a] = Math.max(-8, Math.min(8, this.windX[a] + fx));
    this.windY[a] = Math.max(-8, Math.min(8, this.windY[a] + fy));
  }
  stepAir() {
    const { aw, ah, press, pressNext, windX, windY, type } = this, L = Registry.list;
    for (let ay = 0; ay < ah; ay++) for (let ax = 0; ax < aw; ax++) {
      const a = ay * aw + ax;
      const blocked = L[type[(ay * 4) * this.w + (ax * 4)]]?.phase === "solid";
      if (blocked) { pressNext[a] = press[a] * 0.4; windX[a] *= 0.3; windY[a] *= 0.3; continue; }
      const pL = ax > 0 ? press[a - 1] : 0, pR = ax + 1 < aw ? press[a + 1] : 0;
      const pU = ay > 0 ? press[a - aw] : 0, pD = ay + 1 < ah ? press[a + aw] : 0;
      windX[a] = (windX[a] + (pL - pR) * 0.32) * 0.85;
      windY[a] = (windY[a] + (pU - pD) * 0.32) * 0.85;
      const next = ((pL + pR + pU + pD) * 0.25) * 0.88;
      pressNext[a] = Math.abs(next) < 0.02 ? 0 : next;
    }
    this.press.set(pressNext);
  }


  step() {
    this.frame++;
    this.electricity();
    this.conduct();
    this.stepAir();
    const { w, h, type, stamp, frame } = this;
    for (let y = h - 1; y >= 0; y--) {
      const ltr = (frame + y) & 1;
      for (let k = 0; k < w; k++) {
        const x = ltr ? k : w - 1 - k, i = y * w + x;
        if (type[i] && stamp[i] !== frame) this.update(i, x, y);
      }
    }
    for (const b of this.blasts.splice(0, 30)) this.blast(...b);
  }

  conduct() {
    const { w, h, type, temp } = this, L = Registry.list;
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) {
      const a = L[type[i]];
      if (a.fixedTemp !== undefined) temp[i] = a.fixedTemp;
      if (x + 1 < w) { const f = (temp[i + 1] - temp[i]) * Math.min(a.heat, L[type[i + 1]].heat) * 0.24; temp[i] += f; temp[i + 1] -= f; }
      if (y + 1 < h) { const f = (temp[i + w] - temp[i]) * Math.min(a.heat, L[type[i + w]].heat) * 0.24; temp[i] += f; temp[i + w] -= f; }
      if (!type[i]) temp[i] += (AMBIENT - temp[i]) * 0.02;
    }
  }

  electricity() {
    const { w, h, charge, type } = this, L = Registry.list, heads = [];
    for (let i = 0; i < charge.length; i++) {
      if (!charge[i]) continue;
      if (charge[i] === SPARK) heads.push(i);
      charge[i]--;
    }
    for (const i of heads) {
      const x = i % w, y = i / w | 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        if ((!dx && !dy) || !this.inside(x + dx, y + dy)) continue;
        const j = i + dy * w + dx, d = L[type[j]];
        if (d.conducts) { if (!charge[j]) charge[j] = SPARK; }
        else if (d.explode) this.ignite(j);
        else if (d.burn && this.chance(0.3)) this.ignite(j);
      }
    }
  }
  zap(i) { if (Registry.list[this.type[i]].conducts) { if (!this.charge[i]) this.charge[i] = SPARK; } else this.ignite(i); }

  ignite(i) {
    const d = Registry.list[this.type[i]];
    if (d.explode) {
      const heat = Math.max(this.temp[i], 900);
      this.blasts.push([i % this.w, i / this.w | 0, d.explode.radius]);
      this.become(i, Registry.byName.fire.id); this.temp[i] = heat;
    } else if (d.burn && !this.burn[i]) {
      this.burn[i] = Math.max(1, (d.burn.time || 60) * (0.7 + this.rng() * 0.6));
    }
  }

  blast(cx, cy, r) {
    const { w, type, temp } = this, L = Registry.list, fire = Registry.byName.fire.id;
    const R = Math.ceil(r * 1.8);
    for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
      const x = cx + dx, y = cy + dy, dist = Math.hypot(dx, dy);
      if (dist > R || !this.inside(x, y)) continue;
      const i = y * w + x, d = L[type[i]];
      if (d.hardness >= 1) continue;
      if (dist <= r) {
        if (d.explode) { if (this.chance(0.25)) this.ignite(i); continue; }
        if (!type[i] ? this.chance(0.35) : this.chance((1 - d.hardness) * (1.25 - dist / r))) {
          this.become(i, fire); temp[i] = 900 + this.rng() * 600; continue;
        }
        temp[i] += 250 * (1 - dist / r);
      }
      if ((d.phase === "powder" || d.phase === "liquid") && type[i]) {
        const f = (1 - dist / R) * Math.min(6, 2 + r / 3) / (dist || 1);
        this.vx[i] += dx * f; this.vy[i] += dy * f - 1;
      }
    }
  }

  update(i, x, y) {
    const L = Registry.list, d = L[this.type[i]], T = this.temp[i];
    this.stamp[i] = this.frame;
    if (d.explode && T >= d.explode.at) return this.ignite(i);
    if (d.aboveId >= 0 && T > d.above[0]) return this.become(i, d.aboveId, true);
    if (d.belowId >= 0 && T < d.below[0]) return this.become(i, d.belowId, true);
    if (d.burn) {
      if (this.burn[i]) { if (this.burning(i, x, y, d)) return; }
   else if (T >= d.burn.at && this.hasOxygen(x, y)) this.ignite(i);
    }
    if (d.life) {
      if (this.life[i] === 0) return this.become(i, d.diesId);
      this.life[i]--;
    }
    if (d.table) {
      const side = this.rng() * 4 | 0;
      const nx = x + (side === 1 ? 1 : side === 3 ? -1 : 0), ny = y + (side === 0 ? -1 : side === 2 ? 1 : 0);
      if (this.inside(nx, ny)) {
        const j = ny * this.w + nx, rules = d.table[this.type[j]];
        if (rules) for (const r of rules) {
          if (r.minTemp !== undefined && T < r.minTemp) continue;
          if (r.maxTemp !== undefined && T > r.maxTemp) continue;
          if (!this.chance(r.chance === undefined ? 1 : r.chance)) continue;
          if (r.heat) { this.temp[i] += r.heat; this.temp[j] += r.heat; }
          if (r.otherId >= 0) this.become(j, r.otherId);
          if (r.selfId >= 0) return this.become(i, r.selfId);
          break;
        }
      }
    }
    if (d.update) {
      const c = this.cell.at(i, x, y);
      if (d.update(c) === true || this.type[i] !== d.id) return;
    }
    if (d.phase === "gas") this.moveGas(i, x, y, d);
    else if (d.phase !== "solid") this.moveFalling(i, x, y, d);
  }
  hasOxygen(x, y) {
    const fire = Registry.byName.fire?.id;
    for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) {
      if ((!ox && !oy) || !this.inside(x + ox, y + oy)) continue;
      const t = this.type[(y + oy) * this.w + (x + ox)];
      if (!t || t === fire) return true;
    }
    return false;
  }

  burning(i, x, y, d) {
    const L = Registry.list, b = d.burn, fire = Registry.byName.fire.id, water = Registry.byName.water;
    if (water) for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
      if (!this.inside(x + dx, y + dy)) continue;
      const j = (y + dy) * this.w + (x + dx);
      if (L[this.type[j]].tags.includes("water")) {
        const q = [i];
        for (let h = 0; h < q.length && q.length < 150; h++) {
          const cur = q[h], cx = cur % this.w, cy = cur / this.w | 0;
          for (let oy = -2; oy <= 2; oy++) for (let ox = -2; ox <= 2; ox++) {
            if (!this.inside(cx + ox, cy + oy)) continue;
            const k = (cy + oy) * this.w + (cx + ox);
            if (this.burn[k]) { this.burn[k] = 0; q.push(k); }
            if (this.temp[k] > 30) this.temp[k] = 25;
          }
        }
        if (this.chance(0.15) && Registry.byName.steam) this.become(j, Registry.byName.steam.id);
        return false;
      }
    }
    if (!this.hasOxygen(x, y)) { this.burn[i] = 0; return false; }
    this.temp[i] = Math.max(this.temp[i], b.heat || 600);
    const nx = x + (this.rng() * 3 | 0) - 1, ny = y + (this.rng() * 3 | 0) - 1;
    if (this.inside(nx, ny)) {
      const j = ny * this.w + nx, o = L[this.type[j]];
      if (!this.type[j]) { if (this.chance(0.3)) { this.become(j, fire); this.temp[j] = b.heat || 600; } }
      else if (o.burn && this.chance(o.burn.chance || 0.05) && this.hasOxygen(nx, ny)) this.ignite(j);
      else if (o.explode) this.ignite(j);
    }
    if (--this.burn[i] === 0) {
      this.become(i, d.burnId >= 0 ? d.burnId : fire);
      return true;
    }
    return false;
  }

  /** Can a particle of type d move into cell j, travelling vertically by dy? */
  canEnter(d, j, dy) {
    const t = this.type[j];
    if (d.phase === "gas") {
      const o = Registry.list[t];
      if (o.phase !== "gas" || t === d.id) return false;
      return !t || (dy < 0 ? d.density < o.density : dy > 0 ? d.density > o.density : this.chance(0.3));
    }
    if (!t) return true;
    const o = Registry.list[t];
    if (o.phase === "gas") return true;
    if (o.phase === "solid" || t === d.id) return false;
    if (dy > 0) {
      if (d.density <= o.density) return false;
      return o.phase === "liquid" ? this.chance(0.6) : d.phase === "liquid" && this.chance(0.15);
    }
    if (dy < 0) return d.density < o.density && o.phase === "liquid";
    return o.phase === "liquid" && d.phase === "liquid" && d.density > o.density && this.chance(0.15);
  }

  moveFalling(i, x, y, d) {
    const { w, h, vx, vy } = this;
    const a = this.airAt(x, y), wx = this.windX[a], wy = this.windY[a];
    const drag = d.phase === "powder" ? 1400 / Math.max(250, d.density) : 0.7;
    if (Math.abs(wx) > 0.05) vx[i] = Math.max(-6, Math.min(6, vx[i] + wx * 0.65 * drag));
    if (Math.abs(wy) > 0.05) vy[i] = Math.max(-6, Math.min(6, vy[i] + wy * 0.65 * drag));
    const below = y + 1 < h && this.canEnter(d, i + w, 1);
    if (below || vy[i] < 0) vy[i] = Math.min(vy[i] + 0.2, 5);
    else vy[i] = 0;
    if (below || vx[i] || vy[i]) {
      const dx = vx[i], dy = below && vy[i] < 1 && vy[i] >= 0 ? 1 : vy[i];
      const n = Math.max(1, Math.round(Math.max(Math.abs(dx), Math.abs(dy))));
      let cur = i, cx = x, cy = y;
      for (let s = 1; s <= n; s++) {
        const nx = x + Math.round(dx * s / n), ny = y + Math.round(dy * s / n);
        if (nx === cx && ny === cy) continue;
        if (!this.inside(nx, ny) || !this.canEnter(d, ny * w + nx, ny - cy)) { vx[cur] *= 0.3; vy[cur] = 0; break; }
        const j = ny * w + nx; this.swap(cur, j); cur = j; cx = nx; cy = ny;
      }
      vx[cur] *= 0.92;
      if (Math.abs(vx[cur]) < 0.3) vx[cur] = 0;
      if (cur !== i) return;
    }
    const dir = this.chance(0.5) ? 1 : -1;
    if (y + 1 < h && this.chance(d.slide)) for (const s of [dir, -dir]) {
      if (x + s >= 0 && x + s < w && this.canEnter(d, i + w + s, 1)) return this.swap(i, i + w + s);
    }
    if (d.phase !== "liquid") return;
    for (const s of [dir, -dir]) {
      let best = -1;
      for (let k = 1; k <= d.flow; k++) {
        const nx = x + s * k;
        if (nx < 0 || nx >= w || !this.canEnter(d, i + s * k, 0)) break;
        best = i + s * k;
        if (y + 1 < h && !this.type[best + w]) break;
      }
      if (best >= 0) return this.swap(i, best);
    }
  }

  moveGas(i, x, y, d) {
    const a = this.airAt(x, y), wx = this.windX[a], wy = this.windY[a];
    const up = d.density < Registry.list[0].density ? -1 : 1;
    const r = this.rng();
    let dx = Math.abs(wx) > 0.25 && this.chance(Math.min(0.85, Math.abs(wx) * 0.3)) ? Math.sign(wx) : (this.rng() * 3 | 0) - 1;
    let dy = Math.abs(wy) > 0.25 && this.chance(Math.min(0.85, Math.abs(wy) * 0.3)) ? Math.sign(wy) : (r < 0.6 ? up : r < 0.9 ? 0 : -up);
    if ((!dx && !dy) || !this.inside(x + dx, y + dy)) return;
    const j = i + dy * this.w + dx;
    if (this.canEnter(d, j, dy)) this.swap(i, j);
  }
}

/** The friendly handle passed to a custom update(c) function. Offsets are relative; y points down. */
class Cell {
  constructor(sim) { this.sim = sim; }
  at(i, x, y) { this.i = i; this.x = x; this.y = y; return this; }
  index(dx, dy) { const x = this.x + dx, y = this.y + dy; return this.sim.inside(x, y) ? y * this.sim.w + x : -1; }
  get(dx, dy) { const j = this.index(dx, dy); return j < 0 ? null : Registry.list[this.sim.type[j]]; }
  is(dx, dy, what) { const d = this.get(dx, dy); return !!d && (what[0] === "#" ? d.tags.includes(what.slice(1)) : d.name === what); }
  set(dx, dy, name) { const j = this.index(dx, dy); if (j >= 0) this.sim.become(j, Registry.byName[name].id); return j; }
  become(name) { this.sim.become(this.i, Registry.byName[name].id); }
  chance(p) { return this.sim.chance(p); }
  rand(n) { return this.sim.rng() * n | 0; }
  get temp() { return this.sim.temp[this.i]; }  set temp(v) { this.sim.temp[this.i] = v; }
  get mem() { return this.sim.mem[this.i]; }    set mem(v) { this.sim.mem[this.i] = v; }
}