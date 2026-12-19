// Chase-view rendering of the dusk valley: layered mountains, patchwork
// fields, the river with its lanterns, target rings and the runway.

import { RUNWAY_LENGTH, RUNWAY_Z, riverCentreX } from "./world.js";

const FOCAL = 760;

export function project(state, w, h, x, y, z) {
  const dz = z - state.z;
  if (dz < 6) return null;
  const scale = FOCAL / dz;
  return {
    x: w / 2 + (x - state.x) * scale - state.roll * 90,
    y: state.horizon - (y - state.alt) * scale,
    scale,
    dz,
  };
}

function drawSky(ctx, w, h, horizon) {
  const sky = ctx.createLinearGradient(0, 0, 0, horizon + 40);
  sky.addColorStop(0, "#232c5c");
  sky.addColorStop(0.42, "#5b4a86");
  sky.addColorStop(0.72, "#c96f5a");
  sky.addColorStop(1, "#f7b267");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, horizon + 42);

  // Low sun with a soft halo, slightly left of the course.
  const sunX = w * 0.36;
  const sunY = horizon - h * 0.13;
  const halo = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 190);
  halo.addColorStop(0, "rgba(255,226,160,0.95)");
  halo.addColorStop(0.25, "rgba(255,180,100,0.45)");
  halo.addColorStop(1, "rgba(255,150,80,0)");
  ctx.fillStyle = halo;
  ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
  ctx.fillStyle = "#ffe3a3";
  ctx.beginPath();
  ctx.arc(sunX, sunY, 34, 0, Math.PI * 2);
  ctx.fill();

  // Early stars in the upper sky.
  ctx.fillStyle = "rgba(255,244,214,0.8)";
  for (let i = 0; i < 70; i++) {
    const x = (i * 173) % w;
    const y = (i * 97) % Math.max(60, horizon * 0.45);
    ctx.fillRect(x, y, i % 5 === 0 ? 2.4 : 1.4, i % 5 === 0 ? 2.4 : 1.4);
  }
}

function mountainLayer(ctx, w, horizon, base, amp, colour, offset, seedStep) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.moveTo(0, horizon + 42);
  for (let x = 0; x <= w; x += 24) {
    const t = (x + offset) / seedStep;
    const y =
      horizon -
      base -
      Math.abs(Math.sin(t * 1.7)) * amp -
      Math.sin(t * 4.3) * amp * 0.22;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(w, horizon + 42);
  ctx.closePath();
  ctx.fill();
}

function drawMountains(ctx, w, h, state) {
  const horizon = state.horizon;
  mountainLayer(ctx, w, horizon, h * 0.1, h * 0.17, "#4a4478", state.x * 1.4 + state.z * 0.05, 210);
  mountainLayer(ctx, w, horizon, h * 0.045, h * 0.13, "#37396b", state.x * 2.6 + state.z * 0.1, 160);
  mountainLayer(ctx, w, horizon, h * 0.005, h * 0.085, "#2b4a52", state.x * 4.5 + state.z * 0.18, 118);
}

function groundPoint(state, w, x, z) {
  return project(state, w, 0, x, 0, z);
}

function drawGround(ctx, w, h, state) {
  const horizon = state.horizon;
  const base = ctx.createLinearGradient(0, horizon, 0, h);
  base.addColorStop(0, "#7d8f57");
  base.addColorStop(0.35, "#5d7a45");
  base.addColorStop(1, "#33502f");
  ctx.fillStyle = base;
  ctx.fillRect(0, horizon, w, h - horizon);

  // Patchwork fields: bands of ground scrolling under the plane, split into
  // plots whose colours alternate like a quilt.
  const bandDepth = 90;
  const firstBand = Math.floor(state.z / bandDepth);
  const palette = ["#6d8a4c", "#86a356", "#a8a15e", "#55763f", "#7c9455", "#96854f"];
  for (let b = 26; b >= 0; b--) {
    const band = firstBand + b;
    const zNear = band * bandDepth;
    const zFar = zNear + bandDepth;
    const near = groundPoint(state, w, 0, Math.max(zNear, state.z + 8));
    const far = groundPoint(state, w, 0, zFar);
    if (!near || !far) continue;
    for (let plot = -4; plot < 4; plot++) {
      const x0 = plot * 150;
      const x1 = x0 + 150;
      const a = groundPoint(state, w, x0, Math.max(zNear, state.z + 8));
      const c = groundPoint(state, w, x1, Math.max(zNear, state.z + 8));
      const d = groundPoint(state, w, x1, zFar);
      const e = groundPoint(state, w, x0, zFar);
      if (!a || !c || !d || !e) continue;
      ctx.fillStyle = palette[Math.abs(band * 3 + plot * 7) % palette.length];
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(c.x, c.y);
      ctx.lineTo(d.x, d.y);
      ctx.lineTo(e.x, e.y);
      ctx.closePath();
      ctx.fill();
    }
  }
}

function drawRiver(ctx, w, state) {
  // The river winds down the valley floor, catching the sunset.
  for (let z = state.z + 1400; z > state.z + 30; z -= 70) {
    const a = project(state, w, 0, riverCentreX(z) - 34, 0, z);
    const b = project(state, w, 0, riverCentreX(z) + 34, 0, z);
    const c = project(state, w, 0, riverCentreX(z - 70) + 34, 0, z - 70);
    const d = project(state, w, 0, riverCentreX(z - 70) - 34, 0, z - 70);
    if (!a || !b || !c || !d) continue;
    const grad = ctx.createLinearGradient(0, a.y, 0, d.y);
    grad.addColorStop(0, "#e8a06a");
    grad.addColorStop(1, "#3f7d96");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.lineTo(c.x, c.y);
    ctx.lineTo(d.x, d.y);
    ctx.closePath();
    ctx.fill();
  }
}

function drawRunway(ctx, w, state) {
  if (state.z > RUNWAY_Z + RUNWAY_LENGTH) return;
  const half = 23;
  const corners = [
    project(state, w, 0, -half, 0, RUNWAY_Z),
    project(state, w, 0, half, 0, RUNWAY_Z),
    project(state, w, 0, half, 0, RUNWAY_Z + RUNWAY_LENGTH),
    project(state, w, 0, -half, 0, RUNWAY_Z + RUNWAY_LENGTH),
  ];
  if (corners.some((p) => !p)) {
    // Close enough that the threshold is behind us: draw the strip from
    // the bottom of the screen instead.
    if (state.z > RUNWAY_Z - 60) {
      ctx.fillStyle = "#3c414d";
      ctx.beginPath();
      ctx.moveTo(w / 2 - 300, state.horizon + 320);
      ctx.lineTo(w / 2 + 300, state.horizon + 320);
      ctx.lineTo(w / 2 + 60, state.horizon + 26);
      ctx.lineTo(w / 2 - 60, state.horizon + 26);
      ctx.closePath();
      ctx.fill();
    }
    return;
  }
  ctx.fillStyle = "#3c414d";
  ctx.beginPath();
  ctx.moveTo(corners[0].x, corners[0].y);
  ctx.lineTo(corners[1].x, corners[1].y);
  ctx.lineTo(corners[2].x, corners[2].y);
  ctx.lineTo(corners[3].x, corners[3].y);
  ctx.closePath();
  ctx.fill();

  // Threshold bars, centreline dashes and edge lights.
  ctx.fillStyle = "#f5efdd";
  for (let i = -3; i <= 3; i++) {
    const p = project(state, w, 0, i * 6, 0, RUNWAY_Z + 14);
    if (p) ctx.fillRect(p.x - 2.2 * p.scale, p.y - 1.5 * p.scale, 4.4 * p.scale, 3 * p.scale);
  }
  for (let z = RUNWAY_Z + 50; z < RUNWAY_Z + RUNWAY_LENGTH - 30; z += 62) {
    const p = project(state, w, 0, 0, 0, z);
    if (!p) continue;
    ctx.fillRect(p.x - 1.1 * p.scale, p.y - 9 * p.scale, 2.2 * p.scale, 18 * p.scale);
  }
  for (let z = RUNWAY_Z; z <= RUNWAY_Z + RUNWAY_LENGTH; z += 52) {
    for (const side of [-1, 1]) {
      const p = project(state, w, 0, side * (half + 4), 1, z);
      if (!p) continue;
      const r = Math.max(1.6, 2.4 * p.scale);
      const glow = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 4);
      glow.addColorStop(0, "rgba(255,220,150,0.95)");
      glow.addColorStop(1, "rgba(255,180,80,0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r * 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawTrees(ctx, w, state) {
  for (const tree of state.trees) {
    const dz = tree.z - state.z;
    if (dz < 12 || dz > 1500) continue;
    const p = project(state, w, 0, tree.x, 0, tree.z);
    if (!p) continue;
    const size = tree.size * p.scale;
    if (size < 1.2) continue;
    ctx.fillStyle = tree.hue > 0.72 ? "#7a5a34" : "#2e5d3a";
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - size * 2.1);
    ctx.lineTo(p.x + size * 0.62, p.y);
    ctx.lineTo(p.x - size * 0.62, p.y);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "rgba(255,190,110,0.35)";
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - size * 2.1);
    ctx.lineTo(p.x + size * 0.62, p.y);
    ctx.lineTo(p.x, p.y);
    ctx.closePath();
    ctx.fill();
  }
}

function drawLanterns(ctx, w, state, time) {
  for (const lantern of state.lanterns) {
    const dz = lantern.z - state.z;
    if (dz < 10 || dz > 1300) continue;
    const bob = Math.sin(time * 1.6 + lantern.z) * 1.6;
    const p = project(state, w, 0, lantern.x, lantern.y + bob, lantern.z);
    if (!p) continue;
    const r = Math.max(1.8, 3.2 * p.scale);
    const glow = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 5);
    glow.addColorStop(0, "rgba(255,214,140,0.9)");
    glow.addColorStop(1, "rgba(255,160,70,0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r * 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffd98c";
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, r * 0.72, r, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawClouds(ctx, w, state) {
  for (const cloud of state.clouds) {
    const dz = cloud.z - state.z;
    if (dz < 30 || dz > 2600) continue;
    const p = project(state, w, 0, cloud.x, cloud.y, cloud.z);
    if (!p) continue;
    const size = cloud.size * p.scale;
    ctx.fillStyle = "rgba(255,214,190,0.5)";
    for (const [ox, oy, s] of [[0, 0, 1], [-0.55, 0.14, 0.68], [0.55, 0.12, 0.74], [0.1, -0.2, 0.6]]) {
      ctx.beginPath();
      ctx.ellipse(p.x + ox * size, p.y + oy * size * 0.4, size * 0.55 * s, size * 0.2 * s, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "rgba(120,90,140,0.28)";
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + size * 0.13, size * 0.62, size * 0.16, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawRings(ctx, w, state, time) {
  // Far rings first so nearer ones overlap them.
  const sorted = [...state.rings].sort((a, b) => b.z - a.z);
  for (const ring of sorted) {
    const dz = ring.z - state.z;
    if (dz < -30 || dz > 2200) continue;
    const p = project(state, w, 0, ring.x, ring.y, ring.z);
    if (!p) continue;
    const r = ring.radius * p.scale;
    const isNext = ring === state.nextRing;
    const pulse = isNext ? 1 + Math.sin(time * 4) * 0.045 : 1;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.scale(pulse, pulse);
    if (ring.taken) {
      ctx.strokeStyle = "rgba(120,230,160,0.35)";
    } else if (ring.missed) {
      ctx.strokeStyle = "rgba(160,160,175,0.3)";
    } else if (isNext) {
      ctx.strokeStyle = "#ffd166";
    } else {
      ctx.strokeStyle = "rgba(255,170,90,0.75)";
    }
    ctx.lineWidth = Math.max(2, r * 0.11);
    ctx.shadowColor = isNext ? "rgba(255,190,80,0.9)" : "transparent";
    ctx.shadowBlur = isNext ? 22 : 0;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.shadowBlur = 0;
    // Lantern beads around the hoop.
    const beads = 12;
    for (let i = 0; i < beads; i++) {
      const a = (i / beads) * Math.PI * 2 + time * (isNext ? 0.7 : 0.15);
      ctx.fillStyle = ring.taken ? "#8fe6ae" : "#ffe1a0";
      ctx.beginPath();
      ctx.arc(Math.cos(a) * r, Math.sin(a) * r, Math.max(1.4, r * 0.055), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    if (isNext && dz > 60) {
      ctx.fillStyle = "rgba(255,233,196,0.95)";
      ctx.font = "700 15px Georgia, serif";
      ctx.textAlign = "center";
      ctx.fillText(`${Math.round(dz)} m`, p.x, p.y - r - 12);
    }
  }
}

export function drawScene(ctx, w, h, state, time) {
  drawSky(ctx, w, h, state.horizon);
  drawMountains(ctx, w, h, state);
  drawGround(ctx, w, h, state);
  drawRiver(ctx, w, state);
  drawRunway(ctx, w, state);
  drawTrees(ctx, w, state);
  drawLanterns(ctx, w, state, time);
  drawClouds(ctx, w, state);
  drawRings(ctx, w, state, time);

  // Gentle vignette to seat the cockpit view.
  const vignette = ctx.createRadialGradient(w / 2, h / 2, h * 0.42, w / 2, h / 2, h * 0.95);
  vignette.addColorStop(0, "rgba(10,12,30,0)");
  vignette.addColorStop(1, "rgba(10,12,30,0.38)");
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, w, h);
}
