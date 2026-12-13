"use strict";
Registry.compile();
const $ = id => document.getElementById(id);
const store = {
  get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } }
};

/* ---- your saved elements from the editor ---- */
const custom = new Map();
const builtIn = new Set(Registry.list.map(d => d.name));
function addCustom(src) {
  if (src && src.kind === "tool") {
    if (!/^[a-z][a-z0-9_]*$/.test(src.name || "")) throw new Error('"name" must be lowercase letters, digits or _');
    if (builtInTools.has(src.name) || Registry.byName[src.name]) throw new Error(`"${src.name}" is already in use. Pick another name.`);
    if (!/^#[0-9a-f]{6}$/i.test(src.color || "")) throw new Error('"color" must be "#rrggbb"');
    if (typeof src.code !== "string" || !src.code.trim()) throw new Error('"code" must be a non-empty JavaScript string.');
    let fn;
    try { fn = new Function("i", "dx", "dy", "x", "y", "sim", "Registry", src.code); }
    catch (e) { throw new Error("Tool code syntax error: " + e.message); }
    TOOLS[src.name] = {
      label: src.label || src.name.replace(/_/g, " ").replace(/^./, c => c.toUpperCase()),
      color: src.color,
      info: src.info || "Custom tool.",
      apply: (i, dx, dy) => fn(i, dx, dy, i % W, i / W | 0, sim, Registry)
    };
    custom.set(src.name, src);
    return;
  }
  if (builtIn.has(src.name)) throw new Error(`"${src.name}" is a built-in element. Pick another name.`);
  if ("update" in src || "source" in src) throw new Error('"update" code only works when added in the file itself.');
  const old = Registry.byName[src.name], oldSrc = old && old.source;
  const def = Registry.define({ category: "Yours", ...src });
  try { Registry.compile(); }
  catch (e) {
    if (oldSrc) Registry.define(oldSrc); else { Registry.list.pop(); delete Registry.byName[src.name]; }
    Registry.compile(); throw e;
  }
  custom.set(def.name, src);
}
{
  // retry so saved elements may refer to each other in any order
  let pending = store.get("powder.custom") || [], progress = true;
  while (pending.length && progress) {
    progress = false;
    pending = pending.filter(s => { try { addCustom(s); progress = true; return false; } catch { return true; } });
  }
  var broken = pending;
}
const persistCustom = () => store.set("powder.custom", [...custom.values(), ...broken]);

/* ---- grid sized to the stage ---- */
const stage = $("stage"), canvas = $("view"), ctx = canvas.getContext("2d");
const rect = stage.getBoundingClientRect();
const aspect = Math.min(2.2, Math.max(0.6, (rect.width || 800) / (rect.height || 500)));
const cells = rect.width < 600 ? 36000 : 60000;
const W = Math.round(Math.sqrt(cells * aspect)), H = Math.round(cells / W);
const sim = new Sim(W, H);
canvas.width = W * 3; canvas.height = H * 3;
const layer = () => { const c = document.createElement("canvas"); c.width = W; c.height = H; return [c, c.getContext("2d")]; };
const [base, bctx] = layer(), [glow, gctx] = layer();
const small = document.createElement("canvas"); small.width = Math.ceil(W / 4); small.height = Math.ceil(H / 4);
const sctx = small.getContext("2d");
const img = bctx.createImageData(W, H), gimg = gctx.createImageData(W, H);
const px = new Uint32Array(img.data.buffer), gpx = new Uint32Array(gimg.data.buffer);

function fit() {
  const r = stage.getBoundingClientRect(), s = Math.min(r.width / W, r.height / H);
  canvas.style.width = W * s + "px"; canvas.style.height = H * s + "px";
}
new ResizeObserver(fit).observe(stage); fit();

/* ---- rendering ---- */
const rgb = (r, g, b) => (255 << 24 | b << 16 | g << 8 | r) >>> 0;
const hex = c => [1, 3, 5].map(k => parseInt(c.slice(k, k + 2), 16));
const shades = new Map();
function palette(d) {
  let p = shades.get(d);
  if (!p) {
    p = Array.from({ length: 16 }, (_, k) => {
      const c = hex(d.colors[k % d.colors.length]), f = d.id ? 0.94 + ((k * 7) % 16) / 130 : 1;
      return c.map(v => Math.min(255, v * f | 0));
    });
    shades.set(d, p);
  }
  return p;
}
const STOPS = [[-200,[90,40,160]],[-20,[40,110,230]],[22,[22,26,36]],[100,[40,160,110]],[400,[235,200,50]],[900,[240,90,30]],[2000,[255,245,235]]];
function thermalColor(t) {
  let k = 1; while (k < STOPS.length - 1 && t > STOPS[k][0]) k++;
  const [a, ca] = STOPS[k - 1], [b, cb] = STOPS[k], f = Math.max(0, Math.min(1, (t - a) / (b - a)));
  return rgb(...ca.map((v, n) => v + (cb[n] - v) * f | 0));
}
let thermal = false;
function render() {
  const L = Registry.list, fire = Registry.byName.fire;
  for (let i = 0; i < px.length; i++) {
    gpx[i] = 0;
    if (thermal) { px[i] = thermalColor(sim.temp[i]); continue; }
    if (showPress) {
      const p = sim.press[sim.airAt(i % W, i / W | 0)];
      const f = Math.min(1, Math.abs(p) / 12);
      px[i] = p >= 0 ? rgb(22 + 230 * f | 0, 26 + 70 * f | 0, 36) : rgb(22, 26 + 120 * f | 0, 36 + 215 * f | 0);
      continue;
    }
    const d = L[sim.type[i]], tint = sim.tint[i];
    let [r, g, b] = tint ? [tint & 255, (tint >> 8) & 255, (tint >> 16) & 255] : palette(d)[sim.shade[i]];
    let lit = d.glow;
    if (d === fire) [r, g, b] = palette(d)[sim.life[i] > 24 ? 0 : sim.life[i] > 11 ? 1 : 2];
    else if (d.id && sim.temp[i] > 450 && !d.glow) {
      const f = Math.min(0.8, (sim.temp[i] - 450) / 1100);
      r += (255 - r) * f | 0; g += (110 - g) * f | 0; b += (30 - b) * f | 0; lit = f > 0.3;
    }
    if (sim.burn[i] && ((sim.frame + i) % 5) < 3) { r = 255; g = 110 + sim.shade[i] * 7; b = 30; lit = true; }
    if (sim.charge[i] > 2) { r = 255; g = 244; b = 130; lit = true; }
    px[i] = rgb(r, g, b);
    if (lit) gpx[i] = px[i];
  }
  bctx.putImageData(img, 0, 0); gctx.putImageData(gimg, 0, 0);
  ctx.globalCompositeOperation = "source-over"; ctx.imageSmoothingEnabled = false;
  ctx.drawImage(base, 0, 0, canvas.width, canvas.height);
  sctx.clearRect(0, 0, small.width, small.height); sctx.drawImage(glow, 0, 0, small.width, small.height);
  ctx.globalCompositeOperation = "lighter"; ctx.imageSmoothingEnabled = true;
  ctx.drawImage(small, 0, 0, canvas.width, canvas.height);
  ctx.globalCompositeOperation = "source-over";
  if (pointer.over) {
    drawCursor();
  }
}

/* ---- brush footprint: painting and the cursor both use this, so they always match ---- */
const inBrush = (x, y, r) => Math.abs(x) <= r && Math.abs(y) <= r && (square || x * x + y * y <= r * r + r * 0.5);
function drawCursor() {
  const r = +$("size").value, k = canvas.width / W;
  ctx.beginPath();
  for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) {
    const gx = pointer.x + x, gy = pointer.y + y;
    if (!inBrush(x, y, r) || !sim.inside(gx, gy)) continue;
    const x0 = gx * k, y0 = gy * k, x1 = x0 + k, y1 = y0 + k;
    // one-canvas-pixel strips just inside every edge that borders a cell outside the brush
    if (!inBrush(x - 1, y, r) || gx === 0) ctx.rect(x0, y0, 1, k);
    if (!inBrush(x + 1, y, r) || gx === W - 1) ctx.rect(x1 - 1, y0, 1, k);
    if (!inBrush(x, y - 1, r) || gy === 0) ctx.rect(x0, y0, k, 1);
    if (!inBrush(x, y + 1, r) || gy === H - 1) ctx.rect(x0, y1 - 1, k, 1);
  }
  ctx.fillStyle = "#ffffffb0"; ctx.fill();

  if (pointer.down && pointer.line) {
    ctx.save();
    ctx.strokeStyle = pointer.erase ? "#ff5a5ab0" : "#ffffffb0";
    ctx.lineWidth = Math.max(1.5, k * 0.6);
    ctx.setLineDash([k * 2, k * 1.5]);
    ctx.beginPath();
    ctx.moveTo((pointer.lx + 0.5) * k, (pointer.ly + 0.5) * k);
    ctx.lineTo((pointer.x + 0.5) * k, (pointer.y + 0.5) * k);
    ctx.stroke();
    ctx.restore();
  } else if (pointer.down && pointer.box) {
    ctx.save();
    const x0 = Math.min(pointer.lx, pointer.x) * k, y0 = Math.min(pointer.ly, pointer.y) * k;
    const w = (Math.abs(pointer.x - pointer.lx) + 1) * k, h = (Math.abs(pointer.y - pointer.ly) + 1) * k;
    ctx.strokeStyle = pointer.erase ? "#ff5a5ab0" : "#ffffffb0";
    ctx.lineWidth = Math.max(1.5, k * 0.6);
    ctx.setLineDash([k * 2, k * 1.5]);
    ctx.strokeRect(x0, y0, w, h);
    if (pointer.fill) { ctx.fillStyle = pointer.erase ? "#ff5a5a25" : "#ffffff25"; ctx.fillRect(x0, y0, w, h); }
    ctx.restore();
  }

}


/* ---- tools and painting ---- */
const TOOLS = {
  spark: { label: "Spark", color: "#fff27a", info: "Electrify conductors, light flammables.", apply: i => sim.zap(i) },
  heat:  { label: "Heat", color: "#ff6a3d", info: "Raise temperature.", apply: i => sim.temp[i] = Math.min(3000, sim.temp[i] + 40) },
  cool:  { label: "Cool", color: "#5ac8ff", info: "Lower temperature and extinguish fires.", apply: i => {
    sim.temp[i] = Math.max(-250, sim.temp[i] - 80);
    sim.burn[i] = 0;
    if (Registry.list[sim.type[i]].name === "fire") sim.become(i, Registry.byName.smoke.id);
  } },
  push:  { label: "Push", color: "#d0d4dc", info: "Drag to fling powders and liquids.", apply: (i, dx, dy) => {
    const p = Registry.list[sim.type[i]].phase;
    if (sim.type[i] && (p === "powder" || p === "liquid")) { sim.vx[i] = Math.max(-5, Math.min(5, dx)); sim.vy[i] = Math.max(-5, Math.min(5, dy - 0.5)); }
  } },
  paint: { label: "Paint", color: $("paintColor").value, info: "Dye existing particles any custom color.", apply: i => {
    if (!sim.type[i]) return;
    const [r, g, b] = hex($("paintColor").value);
    const f = 0.94 + ((sim.shade[i] * 7) % 16) / 130;
    sim.tint[i] = rgb(Math.min(255, r * f | 0), Math.min(255, g * f | 0), Math.min(255, b * f | 0));
  } },
  wind: { label: "Wind", color: "#9ee7ff", info: "Drag to blow gusts of wind and shockwaves.", apply: (i, dx, dy) => {
    const x = i % W, y = i / W | 0, scale = 1 / Math.max(1, +$("size").value * 0.5);
    sim.addWind(x, y, dx * 0.9 * scale, dy * 0.9 * scale);
    sim.addPressure(x, y, Math.hypot(dx, dy) * 0.35 * scale);
  } },
    unpaint: { label: "Unpaint", color: "#8d93a0", info: "Strip custom paint colors back to the element's natural color.", apply: i => { sim.tint[i] = 0; } }

};
const builtInTools = new Set(Object.keys(TOOLS));
$("paintColor").oninput = () => select("paint");
let selected = "sand", square = false, replace = false;
const pointer = { x: 0, y: 0, lx: 0, ly: 0, down: false, over: false, erase: false };
const undoStack = [], redoStack = [];
const MAX_UNDO = 15;
const FIELDS = ["type","temp","life","burn","charge","mem","shade","vx","vy","tint"];
const grabState = () => FIELDS.map(f => sim[f].slice());
const applyState = s => { FIELDS.forEach((f, k) => sim[f].set(s[k])); sim.blasts.length = 0; };
const snapshot = () => {
  undoStack.push(grabState());
  if (undoStack.length > MAX_UNDO) undoStack.shift();
  redoStack.length = 0;
};

function dab(cx, cy, dx, dy) {
  const r = +$("size").value, name = pointer.erase ? (selected === "paint" ? "unpaint" : "empty") : selected, tool = TOOLS[name];
  const d = Registry.byName[name];
  const loose = d && name !== "empty" && d.phase !== "solid" && r > 1;
  for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) {
    if (!inBrush(x, y, r)) continue;
    const gx = cx + x, gy = cy + y;
    if (!sim.inside(gx, gy)) continue;
    const i = gy * W + gx;
    if (tool) tool.apply(i, dx, dy);
    else if (name === "empty") sim.spawn(gx, gy, name);
    else if (replace || !sim.type[i]) { if (!loose || Math.random() < 0.25) sim.spawn(gx, gy, name); }
  }
}
function paint() {
  if (!pointer.down || pointer.line || pointer.box) return;
  const dx = pointer.x - pointer.lx, dy = pointer.y - pointer.ly;
  const n = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / Math.max(1, +$("size").value / 2)));
  for (let s = 1; s <= n; s++) dab(Math.round(pointer.lx + dx * s / n), Math.round(pointer.ly + dy * s / n), dx, dy);
  pointer.lx = pointer.x; pointer.ly = pointer.y;
}
function locate(e) {
  const r = canvas.getBoundingClientRect();
  pointer.x = Math.max(0, Math.min(W - 1, (e.clientX - r.left) / r.width * W | 0));
  pointer.y = Math.max(0, Math.min(H - 1, (e.clientY - r.top) / r.height * H | 0));
}
canvas.addEventListener("pointerdown", e => {
  e.preventDefault();
  if (e.button === 1) { // middle click: pick the element under the cursor
    locate(e);
    const d = Registry.list[sim.type[pointer.y * W + pointer.x]];
    if (d.id) select(d.name);
    return;
  }
  try { canvas.setPointerCapture(e.pointerId); } catch {}
  locate(e); snapshot();
  const modBox = e.altKey || e.ctrlKey || e.metaKey;
  const modLine = !modBox && e.shiftKey;
  const box = modBox || drawMode === 2 || drawMode === 3;
  const line = !box && (modLine || drawMode === 1);
  const fill = (modBox && e.shiftKey) || drawMode === 3;
  Object.assign(pointer, { down: true, over: true, erase: e.button === 2, line, box, fill, lx: pointer.x, ly: pointer.y });
  if (!line && !box) paint();
});
canvas.addEventListener("pointermove", e => { locate(e); pointer.over = true; });
for (const ev of ["pointerup","pointercancel"]) canvas.addEventListener(ev, () => {
  if (pointer.down && pointer.line) { pointer.line = false; paint(); }
  else if (pointer.down && pointer.box) {
    const x0 = Math.min(pointer.lx, pointer.x), x1 = Math.max(pointer.lx, pointer.x);
    const y0 = Math.min(pointer.ly, pointer.y), y1 = Math.max(pointer.ly, pointer.y);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      if (pointer.fill || x === x0 || x === x1 || y === y0 || y === y1) dab(x, y, 0, 0);
    }
  }
  pointer.down = false; pointer.line = false; pointer.box = false; pointer.fill = false;
});

canvas.addEventListener("pointerleave", () => { if (!pointer.down) pointer.over = false; });
canvas.addEventListener("mousedown", e => { if (e.button === 1) e.preventDefault(); }); // no autoscroll
canvas.addEventListener("contextmenu", e => e.preventDefault());
canvas.addEventListener("wheel", e => { e.preventDefault(); $("size").value = +$("size").value - Math.sign(e.deltaY); }, { passive: false });

/* ---- palette ---- */
function select(name) {
  selected = name;
  const t = TOOLS[name], d = t || Registry.byName[name];
  const facts = t || name === "empty" ? [] : [d.phase, d.conducts && "conducts", d.burn && "flammable", d.explode && "explosive"].filter(Boolean);
  $("info").replaceChildren(Object.assign(document.createElement("b"), { textContent: d.label }),
    document.createTextNode(" " + facts.join(" · ")), document.createElement("br"),
    document.createTextNode(d.info || (name === "empty" ? "Right-drag also erases." : "")));
  for (const b of $("palette").querySelectorAll(".el")) b.classList.toggle("on", b.dataset.name === name);
}
function buildPalette() {
  const q = $("search").value.trim().toLowerCase(), groups = new Map();
  const items = [
    { name: "empty", label: "Erase", category: "Tools", color: "#30333b" },
    ...Object.entries(TOOLS).map(([name, t]) => ({ name, category: "Tools", ...t })),
    ...Registry.list.slice(1).filter(d => !d.hidden).map(d => ({ name: d.name, label: d.label, category: d.category, color: d.colors[0] }))
  ];
  for (const it of items) if (it.label.toLowerCase().includes(q)) {
    if (!groups.has(it.category)) groups.set(it.category, []);
    groups.get(it.category).push(it);
  }
  const order = ["Yours","Tools","Powders","Liquids","Solids","Gases","Energy","Machines"];
  const rank = c => (order.indexOf(c) + 1) || 99;
  $("palette").replaceChildren(...[...groups].sort((a, b) => rank(a[0]) - rank(b[0])).map(([cat, list]) => {
    const sec = document.createElement("div"), h = document.createElement("h2"), g = document.createElement("div");
    h.textContent = cat; g.className = "grid"; sec.append(h, g);
    for (const it of list) {
      const b = document.createElement("button"), sw = document.createElement("i"), s = document.createElement("span");
      b.className = "el"; b.dataset.name = it.name; b.title = it.label; sw.style.background = it.color; s.textContent = it.label;
      b.append(sw, s); b.onclick = () => select(it.name); g.append(b);
    }
    return sec;
  }));
  select(selected);
}
$("search").oninput = buildPalette;

/* ---- toolbar ---- */
let paused = false, speed = 1;
const togglePause = () => { paused = !paused; $("pause").textContent = paused ? "Play" : "Pause"; $("pause").classList.toggle("on", paused); };
$("pause").onclick = togglePause;
$("step").onclick = () => { if (!paused) togglePause(); sim.step(); };
$("clear").onclick = () => { snapshot(); sim.clear(); };
$("undo").onclick = () => {
  const state = undoStack.pop();
  if (!state) return;
  redoStack.push(grabState());
  applyState(state);
};
$("redo").onclick = () => {
  const state = redoStack.pop();
  if (!state) return;
  undoStack.push(grabState());
  applyState(state);
};
$("shape").onclick = () => { square = !square; $("shape").textContent = square ? "Square" : "Circle"; };
$("replace").onclick = () => { replace = !replace; $("replace").textContent = "Replace: " + (replace ? "on" : "off"); $("replace").classList.toggle("on", replace); };
$("speed").onclick = () => { speed = speed === 1 ? 2 : speed === 2 ? 0.5 : 1; $("speed").textContent = `Speed ${speed}×`; };
$("thermal").onclick = () => { thermal = !thermal; $("thermal").classList.toggle("on", thermal); };
let showPress = false;
$("pressure").onclick = () => { showPress = !showPress; $("pressure").classList.toggle("on", showPress); };
const flash = (btn, text) => { const old = btn.dataset.label || (btn.dataset.label = btn.textContent); btn.textContent = text; setTimeout(() => btn.textContent = old, 1200); };
$("save").onclick = () => {
  const runs = [];
  for (let i = 0; i < sim.type.length; i++) {
    const n = Registry.list[sim.type[i]].name, t = Math.round(sim.temp[i] / 10) * 10, m = sim.mem[i] && n === "clone" ? Registry.list[sim.mem[i]].name : "";
    const last = runs[runs.length - 1];
    if (last && last[1] === n && last[2] === t && last[3] === m) last[0]++; else runs.push([1, n, t, m]);
  }
  flash($("save"), store.set("powder.scene", { w: W, h: H, runs }) ? "Saved" : "Can't save here");
};
$("load").onclick = () => {
  const s = store.get("powder.scene");
  if (!s) return flash($("load"), "Nothing saved");
  snapshot(); sim.clear();
  let p = 0;
  for (const [count, name, t, m] of s.runs) for (let k = 0; k < count; k++, p++) {
    const x = p % s.w, y = (p / s.w | 0) + (H - s.h), d = Registry.byName[name];
    if (!d || !sim.inside(x, y)) continue;
    const i = y * W + x;
    if (d.id) sim.spawn(x, y, name);
    sim.temp[i] = t;
    if (m && Registry.byName[m]) sim.mem[i] = Registry.byName[m].id;
  }
};
function packScene() {
  const runs = [];
  for (let i = 0; i < sim.type.length; i++) {
    const n = Registry.list[sim.type[i]].name, t = Math.round(sim.temp[i] / 10) * 10, m = sim.mem[i] && n === "clone" ? Registry.list[sim.mem[i]].name : "", c = sim.tint[i] || 0;
    const last = runs[runs.length - 1];
    if (last && last[1] === n && last[2] === t && last[3] === m && last[4] === c) last[0]++;
    else runs.push([1, n, t, m, c]);
  }
  return { w: W, h: H, runs };
}

function unpackScene(s) {
  if (!s || !Array.isArray(s.runs)) return false;
  snapshot(); sim.clear();
  let p = 0;
  for (const [count, name, t, m, c] of s.runs) for (let k = 0; k < count; k++, p++) {
    const x = p % s.w, y = (p / s.w | 0) + (H - s.h), d = Registry.byName[name];
    if (!d || !sim.inside(x, y)) continue;
    const i = y * W + x;
    if (d.id) sim.spawn(x, y, name);
    sim.temp[i] = t;
    if (m && Registry.byName[m]) sim.mem[i] = Registry.byName[m].id;
    if (c) sim.tint[i] = c >>> 0;
  }
  return true;
}

$("share").onclick = async () => {
  const code = "DUSTIFY1:" + btoa(JSON.stringify(packScene()));
  try {
    await navigator.clipboard.writeText(code);
    flash($("share"), "Copied!");
  } catch {
    prompt("Copy your Dustify build code:", code);
  }
};

$("importBtn").onclick = () => {
  const raw = prompt("Paste a DUSTIFY1: build code:");
  if (!raw) return;
  try {
    const clean = raw.trim().replace(/^DUSTIFY1:/, "");
    const ok = unpackScene(JSON.parse(atob(clean)));
    flash($("importBtn"), ok ? "Loaded!" : "Invalid code");
  } catch {
    flash($("importBtn"), "Invalid code");
  }
};

const PRESETS = {
  demo() {
    const box = (x0, y0, x1, y1, n, d = 1) => {
      for (let y = y0 * H | 0; y < y1 * H; y++) for (let x = x0 * W | 0; x < x1 * W; x++) if (Math.random() < d) sim.spawn(x, y, n);
    };
    box(0, .97, 1, 1, "stone");
    box(.04, .75, .06, .97, "glass"); box(.34, .75, .36, .97, "glass");
    box(.06, .87, .34, .97, "water"); box(.06, .83, .34, .87, "oil");
    box(.15, .12, .23, .28, "sand", .45);
    box(.44, .72, .46, .97, "wood"); box(.58, .72, .60, .97, "wood"); box(.42, .69, .62, .72, "wood");
    box(.47, .93, .57, .97, "coal");
    box(.72, .90, .82, .97, "tnt");
    box(.82, .955, .94, .97, "metal");
    box(.68, .45, .96, .47, "stone"); box(.68, .38, .70, .45, "stone"); box(.94, .38, .96, .45, "stone");
    box(.72, .38, .92, .45, "lava");
  },
  antfarm() {
    const box = (x0, y0, x1, y1, n, d = 1) => {
      for (let y = y0 * H | 0; y < y1 * H; y++) for (let x = x0 * W | 0; x < x1 * W; x++) if (Math.random() < d) sim.spawn(x, y, n);
    };
    box(.12, .18, .14, .96, "glass"); box(.86, .18, .88, .96, "glass"); box(.12, .96, .88, .99, "glass");
    box(.14, .42, .86, .96, "sand");
    box(.20, .38, .80, .42, "mud", .7);
    box(.25, .35, .75, .38, "seed", .12);
    box(.30, .45, .70, .55, "ant", .025);
    box(.30, .65, .70, .80, "worm", .015);
  },
  spidercave() {
    const box = (x0, y0, x1, y1, n, d = 1) => {
      for (let y = y0 * H | 0; y < y1 * H; y++) for (let x = x0 * W | 0; x < x1 * W; x++) if (Math.random() < d) sim.spawn(x, y, n);
    };
    box(0, 0, 1, .06, "stone"); box(0, .94, 1, 1, "stone");
    box(0, 0, .04, 1, "stone"); box(.96, 0, 1, 1, "stone");
    box(.18, .06, .22, .38, "stone"); box(.52, .06, .56, .32, "stone"); box(.78, .06, .82, .42, "stone");
    box(.35, .86, .68, .94, "water");
    box(.42, .88, .60, .92, "fish", .05);
    box(.15, .10, .85, .25, "spider", .015);
    box(.15, .35, .85, .75, "firefly", .018);
    box(.10, .88, .30, .94, "frog", .03);
  },
  volcano() {
    const box = (x0, y0, x1, y1, n, d = 1) => {
      for (let y = y0 * H | 0; y < y1 * H; y++) for (let x = x0 * W | 0; x < x1 * W; x++) if (Math.random() < d) sim.spawn(x, y, n);
    };
    box(0, .95, 1, 1, "stone");
    for (let k = 0; k < 14; k++) {
      const m = k * .018;
      box(.20 + m, .92 - k * .035, .38, .95 - k * .035, "stone");
      box(.54, .92 - k * .035, .72 - m, .95 - k * .035, "stone");
    }
    box(.38, .55, .54, .95, "lava");
    box(.40, .48, .52, .55, "gunpowder", .35);
    box(.04, .82, .22, .95, "water");
    box(.76, .75, .79, .95, "wood"); box(.88, .75, .91, .95, "wood"); box(.74, .71, .93, .75, "concrete");
  },
  bomblab() {
    const box = (x0, y0, x1, y1, n, d = 1) => {
      for (let y = y0 * H | 0; y < y1 * H; y++) for (let x = x0 * W | 0; x < x1 * W; x++) if (Math.random() < d) sim.spawn(x, y, n);
    };
    box(0, .96, 1, 1, "wall");
    box(.15, .65, .18, .96, "concrete"); box(.42, .65, .45, .96, "concrete"); box(.15, .61, .45, .65, "concrete");
    box(.22, .84, .38, .96, "tnt");
    box(.58, .72, .61, .96, "glass"); box(.82, .72, .85, .96, "glass"); box(.58, .93, .85, .96, "glass");
    box(.61, .78, .82, .93, "water");
    box(.64, .74, .79, .77, "sodium", .4);
    box(.05, .945, .22, .96, "fuse");
    box(.03, .92, .05, .96, "battery");
  }
};
const demo = () => { sim.clear(); PRESETS.demo(); };

$("preset").onchange = e => {
  const fn = PRESETS[e.target.value];
  if (!fn) return;
  snapshot(); sim.clear(); fn();
  e.target.value = "";
};

addEventListener("keydown", e => {
  if (e.target.matches("input,textarea,select") || e.ctrlKey || e.metaKey) return;
  const k = e.key.toLowerCase();
  if (e.code === "Space") { e.preventDefault(); togglePause(); }
  else if (e.key === ".") $("step").click();
  else if (e.key === "[") $("size").value = +$("size").value - 1;
  else if (e.key === "]") $("size").value = +$("size").value + 1;
  else if (k === "e") select("empty");
  else if (k === "z") $("undo")?.click();
  else if (k === "y") $("redo")?.click();
  else if (k === "c") $("clear")?.click();
  else if (k === "h") $("thermal")?.click();
  else if (k === "b") $("shape")?.click();
  else if (k === "m") $("mode")?.click();
  else if (k === "p") $("pressure")?.click();
  else if (e.key === "Escape") $("lab").hidden = true;
});
const MODES = ["Draw", "Line", "Box", "Fill"];
let drawMode = 0;
$("mode").onclick = () => {
  drawMode = (drawMode + 1) % MODES.length;
  $("mode").textContent = "Mode: " + MODES[drawMode];
  $("mode").classList.toggle("on", drawMode > 0);
};



/* ---- element editor ---- */
const TEMPLATES = {
  Powder: { name: "pink_sand", phase: "powder", color: ["#ff8fc7", "#f27bb8"], density: 1600 },
  Liquid: { name: "slime", phase: "liquid", color: ["#7bd36a", "#68c25a"], density: 1100, flow: 1, react: [{ with: "sand", other: "slime", chance: 0.01 }] },
  Gas: { name: "swamp_gas", phase: "gas", color: "#9aa86a", density: 0.7, burn: { at: 180, chance: 0.6, time: 10 } },
  Solid: { name: "wax", phase: "solid", color: "#efe3b8", above: [60, "oil"], burn: { at: 250, chance: 0.04, time: 200 } },
  Explosive: { name: "c4", label: "C4", phase: "solid", color: "#d8d2a8", explode: { at: 500, radius: 20 } }
};
const TOOL_TEMPLATES = {
  Vortex: { kind: "tool", name: "vortex", label: "Vortex", color: "#a67cff", info: "Pulls nearby powders and liquids toward the cursor.", code: "if (sim.type[i]) { sim.vx[i] += (pointer.x - x) * 0.15; sim.vy[i] += (pointer.y - y) * 0.15; }" },
  Midas: { kind: "tool", name: "midas", label: "Midas Touch", color: "#ffd54f", info: "Turns any solid or powder into gold.", code: "const p = Registry.list[sim.type[i]].phase; if (sim.type[i] && (p === 'solid' || p === 'powder')) sim.spawn(x, y, 'gold');" },
  Freeze: { kind: "tool", name: "deep_freeze", label: "Deep Freeze", color: "#7ce8ff", info: "Instantly freezes cells to -200°C.", code: "sim.temp[i] = -200; sim.burn[i] = 0;" },
  Shockwave: { kind: "tool", name: "shockwave", label: "Shockwave", color: "#ff7043", info: "Creates an air pressure blast without fire.", code: "sim.addPressure(x, y, 2.5);" }
};

let labMode = "element";
function setLabMode(mode) {
  labMode = mode;
  $("modeEl").classList.toggle("on", mode === "element");
  $("modeTool").classList.toggle("on", mode === "tool");
  $("labTitle").textContent = mode === "element" ? "New element" : "New tool";
  $("add").textContent = mode === "element" ? "Add element" : "Add tool";
  $("elHelp").hidden = $("elFields").hidden = mode !== "element";
  $("toolFields").hidden = mode !== "tool";
  const bank = mode === "element" ? TEMPLATES : TOOL_TEMPLATES;
  $("templates").replaceChildren(...Object.entries(bank).map(([label, t]) => {
    const b = document.createElement("button"); b.textContent = label;
    b.onclick = () => { $("json").value = pretty(t); msg(""); };
    return b;
  }));
  $("json").value = pretty(Object.values(bank)[0]);
  msg("");
}
$("modeEl").onclick = () => setLabMode("element");
$("modeTool").onclick = () => setLabMode("tool");
const pretty = o => "{\n" + Object.entries(o).map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(",\n") + "\n}";
const msg = (text, bad) => { $("msg").textContent = text; $("msg").style.color = bad ? "#ff8a80" : "#8fe0a0"; };
for (const [label, t] of Object.entries(TEMPLATES)) {
  const b = document.createElement("button"); b.textContent = label;
  b.onclick = () => { $("json").value = pretty(t); msg(""); }; $("templates").append(b);
}
$("json").value = pretty(TEMPLATES.Liquid);
const readJson = () => { try { return JSON.parse($("json").value); } catch (e) { throw new Error("Not valid JSON (check commas and quotes). " + e.message); } };
function listMine() {
  $("mine").replaceChildren(...[...custom].map(([name, src]) => {
    const row = document.createElement("div"); row.className = "row";
    const edit = document.createElement("button"); edit.textContent = "Edit " + name;
    edit.onclick = () => {
      setLabMode(src.kind === "tool" ? "tool" : "element");
      $("json").value = pretty(src);
      msg("");
    };
    const del = document.createElement("button"); del.textContent = "Delete";
    del.onclick = () => {
      if (src.kind === "tool") {
        delete TOOLS[name]; custom.delete(name);
        if (selected === name) select("sand");
        persistCustom(); buildPalette(); listMine();
        return msg(`Deleted tool ${name}.`);
      }
      const user = Registry.list.find(d => d.name !== name && !d.hidden && Registry.references(d).includes(name));
      if (user) return msg(`${user.name} still uses ${name}. Change that first.`, true);
      const d = Registry.byName[name];
      for (let i = 0; i < sim.type.length; i++) {
        if (sim.type[i] === d.id) sim.become(i, 0);
        if (sim.mem[i] === d.id && Registry.list[sim.type[i]].name === "clone") sim.mem[i] = 0;
      }
      d.hidden = true; d.react = []; d.above = d.below = d.dies = d.burn = undefined; custom.delete(name);
      Registry.compile(); undoStack.length = 0; redoStack.length = 0; if (selected === name) selected = "sand";
      persistCustom(); buildPalette(); listMine(); msg(`Deleted ${name}.`);
    };
    row.append(edit, del); return row;
  }));
}
$("add").onclick = () => {
  try {
    const src = readJson(); addCustom(src); shades.clear();
    const ok = persistCustom(); selected = src.name; $("search").value = ""; buildPalette(); listMine();
    msg(`Added ${src.name} and selected it.${ok ? "" : " This browser won't keep it after a reload."}`);
  } catch (e) { msg(e.message, true); }
};
$("copy").onclick = async () => {
  try {
    const src = readJson(), code = "define(" + pretty(src) + ");";
    try { await navigator.clipboard.writeText(code); msg("Copied. Paste it into the ELEMENTS block of the file."); }
    catch { $("json").value = code; $("json").select(); msg("Copy the selected text."); }
  } catch (e) { msg(e.message, true); }
};
$("exportPack").onclick = () => {
  if (!custom.size) return msg("No custom elements to export yet.", true);
  const data = JSON.stringify([...custom.values()], null, 2);
  const blob = new Blob([data], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = "dustify-pack.json"; a.click();
  URL.revokeObjectURL(url);
  msg(`Exported ${custom.size} custom element${custom.size === 1 ? "" : "s"} to dustify-pack.json.`);
};

$("importPack").onclick = () => { $("packFile").value = ""; $("packFile").click(); };
$("packFile").onchange = async e => {
  const file = e.target.files?.[0];
  if (!file) return;
  try {
    const raw = await file.text();
    const clean = raw.replace(/\\"|"(?:\\"|[^"])*"|(\/\/.*|\/\*[\s\S]*?\*\/)/g, (m, c) => c ? "" : m);
    const parsed = JSON.parse(clean);
    const items = Array.isArray(parsed) ? parsed : [parsed];
    if (!items.length) return msg("That JSON file has no elements.", true);
    let count = 0;
    for (const src of items) { addCustom(src); count++; }
    shades.clear(); persistCustom(); $("search").value = ""; buildPalette(); listMine();
    msg(`Imported ${count} element${count === 1 ? "" : "s"} from ${file.name}!`);
  } catch (err) {
    msg("Import failed: " + err.message, true);
  }
};

$("clearPack").onclick = () => {
  if (!custom.size) return msg("No custom elements or tools to delete.", true);
  if (!confirm(`Delete all ${custom.size} custom item(s)?`)) return;
  for (const name of [...custom.keys()]) {
    if (custom.get(name)?.kind === "tool") {
      delete TOOLS[name]; custom.delete(name);
      continue;
    }
    const d = Registry.byName[name];
    for (let i = 0; i < sim.type.length; i++) {
      if (sim.type[i] === d.id) sim.become(i, 0);
      if (sim.mem[i] === d.id && Registry.list[sim.type[i]].name === "clone") sim.mem[i] = 0;
    }
    d.hidden = true; d.react = []; d.above = d.below = d.dies = d.burn = undefined;
    custom.delete(name);
  }
  Registry.compile(); undoStack.length = 0; redoStack.length = 0; select("sand");
  persistCustom(); buildPalette(); listMine();
  msg("Deleted all custom elements and tools.");
};

$("labBtn").onclick = () => { $("lab").hidden = false; listMine(); };
$("labClose").onclick = () => { $("lab").hidden = true; };

/* ---- main loop ---- */
buildPalette(); demo();
$("info").append(document.createElement("br"), "Try: Spark the metal strip beside the TNT.");
let acc = 0, last = performance.now(), frames = 0, since = last;
function loop(now) {
  const dt = Math.min(100, now - last); last = now;
  TOOLS.paint.color = $("paintColor").value;
  const paintIcon = document.querySelector('#palette button[data-name="paint"] i')
      || [...document.querySelectorAll('#palette button')].find(b => b.textContent.trim() === "Paint")?.querySelector("i");
    if (paintIcon) paintIcon.style.background = TOOLS.paint.color;
  paint();
  if (!paused) {
    acc += dt * 0.06 * speed; // 60 ticks per second at 1x
    let n = 0;
    const start = performance.now();
    while (acc >= 1 && n < 4 && performance.now() - start < 24) { sim.step(); acc--; n++; }
    if (acc >= 1) acc = 0;
  }
  render();
  if (pointer.over) {
    const i = pointer.y * W + pointer.x, d = Registry.list[sim.type[i]];
    $("readout").textContent = `${d.id ? d.label : "Air"}  ${Math.round(sim.temp[i])}°C${sim.burn[i] ? "  burning" : ""}${sim.charge[i] ? "  charged" : ""}`;
  }
  frames++;
  if (now - since > 500) { $("fps").textContent = Math.round(frames * 1000 / (now - since)) + " fps"; frames = 0; since = now; }
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);