"use strict";
const define = d => Registry.define(d);

/* ---------- solids ---------- */
define({ name: "wall", phase: "solid", color: ["#6b6f78","#646871"], heat: 0, hardness: 1, tags: ["acidproof"], info: "Indestructible and insulating." });
define({ name: "stone", phase: "solid", color: ["#85837e","#77756f","#8f8d87"], heat: 0.25, hardness: 0.75, above: [950, "lava"] });
define({ name: "wood", phase: "solid", color: ["#8a5a32","#7b4f2b","#93633a"], heat: 0.12, hardness: 0.4, tags: ["organic"], burn: { at: 280, chance: 0.025, time: 260, heat: 650, into: "ash" } });
define({ name: "metal", phase: "solid", color: ["#a9b3c1","#9ea8b6"], density: 7800, heat: 1, hardness: 0.85, conducts: true, above: [1450, "molten_metal"], info: "Carries heat and electricity." });
define({ name: "glass", phase: "solid", color: ["#a8d8dc","#b6e2e6"], heat: 0.2, hardness: 0.3, tags: ["acidproof"], above: [1600, "molten_glass"] });
define({ name: "ice", phase: "solid", color: ["#a6d4f5","#b7defa"], temp: -20, heat: 0.4, hardness: 0.3, above: [1, "water"] });
define({ name: "plant", phase: "solid", color: ["#3f9b45","#358a3c","#4cac50"], heat: 0.15, hardness: 0.15, tags: ["organic"],
  burn: { at: 220, chance: 0.1, time: 60, heat: 550 }, react: [{ with: "water", other: "plant", chance: 0.04 }], info: "Drinks water and grows." });
define({ name: "flower", phase: "solid", color: ["#ff7eb6","#ffd166","#c792ff"], hardness: 0.1, tags: ["organic"], hidden: true, burn: { at: 200, chance: 0.2, time: 30 } });
define({ name: "concrete", phase: "solid", color: ["#9e9e9b","#92928f","#a8a8a5"], heat: 0.2, hardness: 0.92, above: [1400,"lava"] });
define({ name: "dry_ice", phase: "solid", color: ["#e3effa","#d2e3f5"], temp: -78, heat: 0.45, hardness: 0.35, above: [-50, "smoke"], info: "Sublimates straight into gas instead of melting." });
define({ name: "sponge", phase: "solid", color: ["#e8c848","#d9b838"], hardness: 0.25, tags: ["organic"], burn: { at: 240, chance: 0.1, time: 80, into: "ash" }, react: [{ with: "#water", other: "empty", chance: 0.25 }, { with: "oil", other: "empty", chance: 0.2 }], info: "Absorbs water and oil." });
define({ name: "web", phase: "solid", color: ["#e8edf2","#d5dce3"], hardness: 0.05, tags: ["organic"], burn: { at: 150, chance: 0.4, time: 10 }, info: "Sticky spider silk that traps bugs and burns easily." });
define({ name: "gold", phase: "solid", color: ["#ffd84d", "#f5b82e", "#d99216", "#fff099"], density: 7800, heat: 1, hardness: 0.85, conducts: true, above: [1060, "molten_gold"], info: "Shiny!" });


/* ---------- powders ---------- */
define({ name: "sand", phase: "powder", color: ["#dcc27a","#d1b56b","#e5cd8a"], density: 1600, above: [1700, "molten_glass"],
  react: [{ with: "water", self: "mud", other: "empty", chance: 0.006 }] });
define({ name: "salt", phase: "powder", color: ["#eeeeee","#dcdfe3"], density: 1300, react: [{ with: "water", self: "empty", other: "salt_water", chance: 0.08 }, { with: "ice", other: "salt_water", chance: 0.02 }] });
define({ name: "gunpowder", phase: "powder", color: ["#4a4a4a","#3b3b3b","#585450"], density: 1700, explode: { at: 220, radius: 5 } });
define({ name: "coal", phase: "powder", color: ["#26262a","#1f1f23","#302f33"], density: 1400, slide: 0.35, tags: ["organic"], burn: { at: 400, chance: 0.012, time: 700, heat: 900, into: "ash" } });
define({ name: "sawdust", phase: "powder", color: ["#caa46d","#bd955f"], density: 400, slide: 0.6, tags: ["organic"], burn: { at: 250, chance: 0.15, time: 50, into: "ash" }, info: "Light enough to float." });
define({ name: "snow", phase: "powder", color: ["#f4f8ff","#e6eefb"], density: 500, temp: -10, slide: 0.4, above: [1, "water"] });
define({ name: "ash", phase: "powder", color: ["#9b9894","#8c8985"], density: 700 });
define({ name: "thermite", phase: "powder", color: ["#b0705a","#9d614d"], density: 3500, burn: { at: 700, chance: 0.2, time: 180, heat: 2600, into: "molten_metal" }, info: "Burns hot enough to melt metal and stone." });
define({ name: "seed", phase: "powder", color: ["#b9c45a","#a8b44c"], density: 1100, tags: ["organic"], burn: { at: 220, chance: 0.2, time: 20 }, info: "Plant it on wet mud.",
  update(c) {
    if (c.is(0, 1, "mud") && c.chance(0.02)) { c.become("sprout"); c.mem = 8 + c.rand(14); return true; }
  } });
define({ name: "sprout", phase: "solid", color: "#6fbf4a", hidden: true, tags: ["organic"], burn: { at: 220, chance: 0.2, time: 30 },
  update(c) {
    if (!c.mem || !c.chance(0.08)) return;
    const dx = c.chance(0.2) ? c.rand(3) - 1 : 0;
    if (!c.is(dx, -1, "empty")) return;
    if (c.mem === 1) { for (const [a, b] of [[0,-1],[-1,-1],[1,-1],[0,-2]]) if (c.is(a, b, "empty")) c.set(a, b, "flower"); }
    else { const j = c.set(dx, -1, "sprout"); c.sim.mem[j] = c.mem - 1; }
    c.mem = 0;
  } });
define({ name: "cement", phase: "powder", color: ["#b5b5b0","#a8a8a3","#c2c2bd"], density: 1500, heat: 0.3, hardness: 0.25, above: [1450,"lava"],
   react: [{ with: "water", self: "wet_cement", other: "empty", chance: 0.08 }] });
define({ name: "sodium", phase: "powder", color: ["#d8dce3","#c5cad3"], density: 970, conducts: true, explode: { at: 98, radius: 4 }, react: [{ with: "#water", self: "fire", other: "hydrogen", chance: 0.35 }], info: "Floats on water and explodes violently on contact." });


/* ---------- liquids ---------- */
define({ name: "water", phase: "liquid", color: ["#2f7fe0","#2a76d4","#378ae8"], density: 1000, heat: 0.5, flow: 6, tags: ["water","acidproof"], above: [100, "steam"], below: [0, "ice"], conducts: true });
define({ name: "salt_water", phase: "liquid", color: ["#3f93c9","#3887bd"], density: 1030, heat: 0.5, flow: 6, tags: ["water"], above: [103, "steam"], below: [-18, "ice"], conducts: true,
  react: [{ with: "empty", self: "salt", chance: 0.5, minTemp: 99 }] });
define({ name: "oil", phase: "liquid", color: ["#6d4c1f","#60421a"], density: 800, flow: 3, tags: ["organic"], burn: { at: 240, chance: 0.12, time: 90, heat: 700 } });
define({ name: "mud", phase: "liquid", color: ["#6e5138","#624731"], density: 1500, flow: 1, slide: 0.3, above: [120, "sand"], info: "Water mixed with sand." });
define({ name: "lava", phase: "liquid", color: ["#ff5a14","#ff7a1a","#e8430c"], density: 3100, temp: 1400, heat: 0.18, flow: 2, glow: true, below: [750, "stone"] });
define({ name: "molten_glass", phase: "liquid", color: ["#ffb45e","#ffa24a"], density: 2400, temp: 1850, flow: 1, glow: true, category: "Liquids", below: [1100, "glass"] });
define({ name: "molten_metal", phase: "liquid", color: ["#ffd27a","#ffc45c"], density: 7000, temp: 1900, heat: 0.6, flow: 4, glow: true, conducts: true, below: [1300, "metal"] });
define({ name: "mercury", phase: "liquid", color: ["#c9ccd6","#b9bdc9"], density: 13500, heat: 0.9, flow: 5, conducts: true });
define({ name: "acid", phase: "liquid", color: ["#a4f53a","#93e62e"], density: 1100, flow: 4, glow: true,
  react: [{ with: "water", self: "water", chance: 0.02 }, { with: "*", except: ["#acidproof","fire","smoke","toxic_gas"], self: "toxic_gas", other: "empty", chance: 0.04 }],
  info: "Eats nearly everything except glass and wall." });
define({ name: "liquid_nitrogen", phase: "liquid", color: ["#cfeaff","#dcf1ff"], density: 810, temp: -196, heat: 0.5, flow: 7, above: [-150, "empty"] });
define({ name: "wet_cement", phase: "liquid", color: ["#787a77","#6f716e","#828481"], density: 2100, heat: 0.35, flow: 2, above: [95,"concrete"], below: [-5,"ice"], conducts: true });

/* ---------- gases and energy ---------- */
define({ name: "steam", phase: "gas", color: ["#c3cfdc","#b3c0d0"], density: 0.6, temp: 130, heat: 0.2, below: [60, "water"] });
define({ name: "smoke", phase: "gas", color: ["#55565c","#4a4b51"], density: 0.9, life: [90, 260] });
define({ name: "methane", phase: "gas", color: ["#6f8f7a","#647f6d"], density: 0.5, burn: { at: 200, chance: 0.7, time: 8, heat: 800 } });
define({ name: "hydrogen", phase: "gas", color: ["#8d7fb0","#7f72a0"], density: 0.1, explode: { at: 400, radius: 3 } });
define({ name: "toxic_gas", phase: "gas", color: ["#7a8f2a","#6b7f22"], density: 2.5, life: [200, 500], react: [{ with: "#organic", other: "ash", chance: 0.02 }] });
define({ name: "fire", phase: "gas", color: ["#ffdc55","#ff9a1f","#ff5d14"], density: 0.2, temp: 700, heat: 0.4, life: [12, 40], dies: "empty", glow: true, category: "Energy", tags: ["acidproof"],
  react: [{ with: "#water", self: "steam" }],
  update(c) {
    const dx = c.rand(3) - 1, dy = c.rand(3) - 1, o = c.get(dx, dy);
    if (o && (o.explode || (o.burn && c.chance((o.burn.chance || 0.05) * 3)))) c.sim.ignite(c.index(dx, dy));
    if (c.chance(0.008)) c.become("smoke");
  } });
define({ name: "molten_gold", phase: "liquid", color: ["#ffae22", "#ff8811", "#ffd24d"], density: 7000, temp: 1510, heat: 0.6, flow: 4, glow: true, conducts: true, below: [910, "gold"] });


/* ---------- explosives and machines ---------- */
define({ name: "tnt", label: "TNT", phase: "solid", category: "Machines", color: ["#c8352b","#b52d24"], hardness: 0.3, explode: { at: 300, radius: 14 }, info: "Set off by fire, heat or a spark." });
define({ name: "nitro", phase: "liquid", category: "Machines", color: ["#7ccf9a","#6cbf8a"], density: 1600, explode: { at: 120, radius: 9 } });
define({ name: "fuse", phase: "solid", category: "Machines", color: ["#b58a6a","#a37a5c"], hardness: 0.2, burn: { at: 200, chance: 0.5, time: 14 } });
define({ name: "battery", phase: "solid", category: "Machines", color: ["#e0b400","#c79f00"], hardness: 0.9, info: "Pulses electricity into touching conductors.",
  update(c) {
    if (c.sim.frame % 14) return;
    for (const [a, b] of [[1,0],[-1,0],[0,1],[0,-1]]) { const o = c.get(a, b); if (o && o.conducts) c.sim.zap(c.index(a, b)); }
  } });
define({ name: "heater", phase: "solid", category: "Machines", color: "#d9663f", heat: 1, hardness: 1, fixedTemp: 800, tags: ["acidproof"] });
define({ name: "cooler", phase: "solid", category: "Machines", color: "#4fb6d9", heat: 1, hardness: 1, fixedTemp: -120, tags: ["acidproof"] });
define({ name: "clone", phase: "solid", category: "Machines", color: ["#c9a227","#8f6f12"], hardness: 1, tags: ["acidproof"], info: "Copies the first thing that touches it, forever.",
  update(c) {
    const dx = c.rand(3) - 1, dy = c.rand(3) - 1, o = c.get(dx, dy);
    if (!o) return;
    if (!c.mem) { if (o.id && o.name !== "clone") c.mem = o.id; }
    else if (!o.id && c.chance(0.2)) c.set(dx, dy, Registry.list[c.mem].name);
  } });
define({ name: "void", phase: "solid", category: "Machines", color: "#2a0f3d", hardness: 1, tags: ["acidproof"], info: "Swallows whatever touches it.",
  react: [{ with: "*", except: ["wall","clone"], other: "empty" }] });
define({ name: "virus", phase: "liquid", category: "Machines", color: ["#e23fd0","#c931ba"], density: 1050, flow: 2, burn: { at: 150, chance: 0.2, time: 20 }, info: "Spreads through matter, then dies out. Fire kills it.",

  update(c) {
    if (!c.mem) c.mem = 400;
    const dx = c.rand(3) - 1, dy = c.rand(3) - 1, o = c.get(dx, dy);
    if (o && o.id && o.hardness < 1 && o.name !== "virus" && o.name !== "fire" && c.mem > 20 && c.chance(0.08)) {
      const j = c.set(dx, dy, "virus"); c.sim.mem[j] = c.mem - 20;
    }
    if (c.chance(0.25) && --c.mem <= 1) { c.become("ash"); return true; }
  } });
define({ name: "fan", phase: "solid", category: "Machines", color: ["#6f8699","#5c7285"], hardness: 0.95, info: "Blows strong wind into adjacent open space.",
  update(c) {
    const cx = c.i % c.sim.w, cy = c.i / c.sim.w | 0;
    for (const [dx, dy] of [[1,0],[-1,0],[0,-1],[0,1]]) {
      if (c.is(dx, dy, "empty")) { c.sim.addWind(cx + dx * 2, cy + dy * 2, dx * 2.5, dy * 2.5); c.sim.addPressure(cx + dx * 2, cy + dy * 2, 1.5); }
    }
  } });


/* ---------- creatures ---------- */
define({ name: "ant", phase: "powder", category: "Creatures", color: ["#d93829","#b82a1d"], density: 1200, tags: ["organic"], burn: { at: 180, chance: 0.3, time: 15, into: "ash" }, info: "Wanders around and burrows tunnels through soft powders.",
  update(c) {
    if (c.is(1,0,"web") || c.is(-1,0,"web") || c.is(0,1,"web") || c.is(0,-1,"web")) return true;
    if (c.is(0, 1, "empty")) return;
    if (!c.mem) c.mem = c.chance(0.5) ? 1 : 2;
    if (c.chance(0.06)) c.mem = c.mem === 1 ? 2 : 1;
    const dx = c.mem === 1 ? 1 : -1;
    const dy = c.chance(0.25) ? (c.chance(0.5) ? -1 : 1) : 0;
    const o = c.get(dx, dy);
    if (o && (!o.id || o.name === "sand" || o.name === "mud" || o.name === "sawdust")) {
      const mat = o.id ? o.name : "empty";
      const j = c.set(dx, dy, "ant"); c.sim.mem[j] = c.mem; c.become(mat); return true;
    } else if (c.is(dx, -1, "empty")) {
      const j = c.set(dx, -1, "ant"); c.sim.mem[j] = c.mem; c.become("empty"); return true;
    } else c.mem = c.mem === 1 ? 2 : 1;
  } });
define({ name: "fish", phase: "powder", category: "Creatures", color: ["#ff8c42","#ff6b35","#ffa95e"], density: 1010, tags: ["organic"], burn: { at: 180, chance: 0.3, time: 15, into: "ash" }, info: "Swims in water and flops around on land.",
  update(c) {
    if (!c.mem) c.mem = c.chance(0.5) ? 1 : 2;
    if (c.chance(0.05)) c.mem = c.mem === 1 ? 2 : 1;
    const dx = c.mem === 1 ? 1 : -1;
    const dy = c.chance(0.3) ? (c.chance(0.5) ? -1 : 1) : 0;
    const o = c.get(dx, dy);
    if (o && (o.name === "water" || o.name === "salt_water")) {
      const w = o.name; const j = c.set(dx, dy, "fish"); c.sim.mem[j] = c.mem; c.become(w); return true;
    }
    if (!c.is(0, 1, "empty") && c.chance(0.15) && c.is(dx, -1, "empty")) {
      const j = c.set(dx, -1, "fish"); c.sim.mem[j] = c.mem; c.become("empty"); return true;
    }
    if (o && o.id && o.name !== "water" && o.name !== "salt_water") c.mem = c.mem === 1 ? 2 : 1;
  } });
define({ name: "firefly", phase: "gas", category: "Creatures", color: ["#d4ff33","#b8f218","#eeff70"], density: 1, glow: true, tags: ["organic"], burn: { at: 160, chance: 0.4, time: 10, into: "ash" }, info: "Hovers through the air with a bright glow.",
  update(c) {
    if (c.is(1,0,"web") || c.is(-1,0,"web") || c.is(0,1,"web") || c.is(0,-1,"web")) return true;
    if (!c.mem) c.mem = 1 + c.rand(4);
    if (c.chance(0.12)) c.mem = 1 + c.rand(4);
    const dirs = [[1,0],[-1,0],[0,-1],[0,1]];
    const [dx, dy] = dirs[c.mem - 1];
    if (c.is(dx, dy, "empty")) {
      const j = c.set(dx, dy, "firefly"); c.sim.mem[j] = c.mem; c.become("empty"); return true;
    } else c.mem = 1 + c.rand(4);
  } });

define({ name: "termite", phase: "powder", category: "Creatures", color: ["#d6b483","#c49f6c"], density: 1200, tags: ["organic"], burn: { at: 180, chance: 0.3, time: 15, into: "ash" }, info: "Chews through wood, plants, and sawdust.",
  update(c) {
    if (c.is(1,0,"web") || c.is(-1,0,"web") || c.is(0,1,"web") || c.is(0,-1,"web")) return true;
    if (c.is(0, 1, "empty")) return;
    if (!c.mem) c.mem = c.chance(0.5) ? 1 : 2;
    if (c.chance(0.06)) c.mem = c.mem === 1 ? 2 : 1;
    const dx = c.mem === 1 ? 1 : -1;
    const o = c.get(dx, 0);
    if (!o) return;
    if (!o.id || o.name === "wood" || o.name === "plant" || o.name === "sawdust") {
      const j = c.set(dx, 0, "termite"); c.sim.mem[j] = c.mem; c.become("empty"); return true;
    } else if (c.is(dx, -1, "empty") || c.is(dx, -1, "wood") || c.is(dx, -1, "plant")) {
      const j = c.set(dx, -1, "termite"); c.sim.mem[j] = c.mem; c.become("empty"); return true;
    } else c.mem = c.mem === 1 ? 2 : 1;
  } });

define({ name: "worm", phase: "powder", category: "Creatures", color: ["#e0828b","#cf6f78"], density: 1300, tags: ["organic"], burn: { at: 180, chance: 0.3, time: 15, into: "ash" }, info: "Burrows underground and turns sand into mud.",
  update(c) {
    if (c.is(0, 1, "empty")) return;
    if (!c.mem) c.mem = c.chance(0.5) ? 1 : 2;
    if (c.chance(0.05)) c.mem = c.mem === 1 ? 2 : 1;
    const dx = c.mem === 1 ? 1 : -1;
    const dy = c.chance(0.3) ? (c.chance(0.5) ? -1 : 1) : 0;
    const o = c.get(dx, dy);
    if (o && (!o.id || o.name === "sand" || o.name === "mud" || o.name === "ash")) {
      let mat = o.id ? o.name : "empty";
      if ((mat === "sand" || mat === "ash") && c.chance(0.35)) mat = "mud";
      const j = c.set(dx, dy, "worm"); c.sim.mem[j] = c.mem; c.become(mat); return true;
    } else c.mem = c.mem === 1 ? 2 : 1;
  } });
define({ name: "frog", phase: "powder", category: "Creatures", color: ["#4eb849","#3fa33b","#63cc5e"], density: 990, tags: ["organic"], burn: { at: 180, chance: 0.3, time: 15, into: "ash" }, info: "Hops around, floats on water, and eats bugs.",
  react: [{ with: "ant", other: "empty", chance: 0.8 }, { with: "termite", other: "empty", chance: 0.8 }, { with: "worm", other: "empty", chance: 0.8 }, { with: "firefly", other: "empty", chance: 0.8 }],
  update(c) {
    if (!c.mem) c.mem = c.chance(0.5) ? 1 : 2;
    if (c.chance(0.1)) c.mem = c.mem === 1 ? 2 : 1;
    const dx = c.mem === 1 ? 1 : -1;
    if (!c.is(0, 1, "empty") && c.chance(0.08) && c.is(dx, -2, "empty")) {
      const j = c.set(dx, -2, "frog"); c.sim.mem[j] = c.mem; c.become("empty"); return true;
    }
  } });
define({ name: "spider", phase: "powder", category: "Creatures", color: ["#585063","#6d637a","#453e4f"], density: 1150, tags: ["organic"], burn: { at: 180, chance: 0.3, time: 15, into: "ash" }, info: "Climbs walls, spins sticky webs, and hunts bugs.",
  react: [{ with: "ant", other: "empty", chance: 0.9 }, { with: "termite", other: "empty", chance: 0.9 }, { with: "firefly", other: "empty", chance: 0.9 }],
  update(c) {
    if (!c.mem) c.mem = 1 + c.rand(4);
    if (c.chance(0.1)) c.mem = 1 + c.rand(4);
    const dirs = [[1,0],[-1,0],[0,-1],[0,1]];
    const [dx, dy] = dirs[c.mem - 1];
    const nearWall = !c.is(1,0,"empty") || !c.is(-1,0,"empty") || !c.is(0,1,"empty") || !c.is(0,-1,"empty");
    if (!nearWall && c.is(0, 1, "empty")) return;
    if (c.is(dx, dy, "empty") || c.is(dx, dy, "web")) {
      const trail = nearWall && c.chance(0.18) ? "web" : "empty";
      const j = c.set(dx, dy, "spider"); c.sim.mem[j] = c.mem; c.become(trail); return true;
    } else c.mem = 1 + c.rand(4);
  } });
