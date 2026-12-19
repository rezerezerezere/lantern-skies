// Lantern Skies: fly the dusk valley, thread the lantern rings, and land
// on the lit runway before the fuel runs out.
//
// Controls: arrow keys or A/D and W/S steer, Shift and Ctrl work the
// throttle, the mouse banks the plane toward the pointer, Space boosts,
// P pauses, M mutes, R restarts.

import { drawAircraft } from "./aircraft.js";
import { CockpitAudio } from "./audio.js";
import {
  drawCentreMessage,
  drawCompass,
  drawInstrumentPanel,
  drawMissionCard,
  drawTape,
} from "./hud.js";
import { drawScene } from "./render.js";
import {
  RUNWAY_LENGTH,
  RUNWAY_Z,
  buildClouds,
  buildLanterns,
  buildRings,
  buildTrees,
} from "./world.js";

const canvas = document.getElementById("sky");
const ctx = canvas.getContext("2d");
const audio = new CockpitAudio();
const keys = new Set();
const mouse = { x: 0.5, y: 0.5, active: false };

function freshState() {
  return {
    mode: "title", // title | flying | paused | landed | crashed | outOfFuel
    x: 0,
    z: 0,
    alt: 165,
    speed: 96,
    heading: 8,
    pitch: 0,
    roll: 0,
    throttle: 0.62,
    fuel: 100,
    score: 0,
    rings: buildRings(),
    trees: buildTrees(),
    clouds: buildClouds(),
    lanterns: buildLanterns(),
    ringsTaken: 0,
    flash: "",
    flashUntil: 0,
    startedAt: 0,
    elapsed: 0,
    horizon: 0,
    nextRing: null,
    landed: false,
    runwayDistance: RUNWAY_Z,
  };
}

let state = freshState();

function resize() {
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(window.innerWidth * ratio);
  canvas.height = Math.round(window.innerHeight * ratio);
}
window.addEventListener("resize", resize);
resize();

function startFlight() {
  const keep = state.mode;
  state = freshState();
  state.mode = "flying";
  state.startedAt = performance.now();
  audio.ensureStarted();
  return keep;
}

window.addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();
  keys.add(key);
  if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(key)) {
    event.preventDefault();
  }
  audio.ensureStarted();
  if (key === "enter" && state.mode !== "flying") startFlight();
  if (key === "r") startFlight();
  if (key === "p" && (state.mode === "flying" || state.mode === "paused")) {
    state.mode = state.mode === "flying" ? "paused" : "flying";
  }
  if (key === "m") audio.toggleMute();
});
window.addEventListener("keyup", (event) => keys.delete(event.key.toLowerCase()));
window.addEventListener("pointermove", (event) => {
  mouse.x = event.clientX / window.innerWidth;
  mouse.y = event.clientY / window.innerHeight;
  mouse.active = true;
});
window.addEventListener("pointerdown", () => {
  audio.ensureStarted();
  if (state.mode !== "flying" && state.mode !== "paused") startFlight();
});

function steer(dt) {
  let rollTarget = 0;
  let pitchTarget = 0;
  if (keys.has("arrowleft") || keys.has("a")) rollTarget -= 0.72;
  if (keys.has("arrowright") || keys.has("d")) rollTarget += 0.72;
  if (keys.has("arrowup") || keys.has("w")) pitchTarget += 0.5;
  if (keys.has("arrowdown") || keys.has("s")) pitchTarget -= 0.5;
  if (mouse.active && rollTarget === 0 && pitchTarget === 0) {
    rollTarget = (mouse.x - 0.5) * 1.5;
    pitchTarget = (0.52 - mouse.y) * 1.1;
  }
  const ease = Math.min(1, dt * 3.2);
  state.roll += (rollTarget - state.roll) * ease;
  state.pitch += (pitchTarget - state.pitch) * ease;

  if (keys.has("shift")) state.throttle = Math.min(1, state.throttle + dt * 0.55);
  if (keys.has("control")) state.throttle = Math.max(0, state.throttle - dt * 0.55);
}

function update(dt, now) {
  if (state.mode !== "flying") return;
  steer(dt);

  const boost = keys.has(" ") && state.fuel > 1 ? 1.35 : 1;
  const targetSpeed = (52 + state.throttle * 128) * boost - state.pitch * 34;
  state.speed += (targetSpeed - state.speed) * Math.min(1, dt * 0.8);
  state.speed = Math.max(34, Math.min(210, state.speed));

  const metresPerSecond = state.speed * 0.514;
  state.z += metresPerSecond * dt;
  state.x += state.roll * state.speed * 0.42 * dt;
  state.x = Math.max(-330, Math.min(330, state.x));
  state.alt += (state.pitch * 46 - (state.speed < 58 ? 9 : 0)) * dt;
  state.alt = Math.min(520, state.alt);
  state.heading = (8 + state.roll * 26 + 360) % 360;
  state.fuel -= dt * (0.32 + state.throttle * 0.75) * (boost > 1 ? 1.8 : 1);
  state.elapsed = (now - state.startedAt) / 1000;
  state.runwayDistance = RUNWAY_Z - state.z;

  for (const cloud of state.clouds) {
    cloud.x += cloud.drift * dt;
    if (cloud.x > 620) cloud.x = -620;
  }

  // Rings: judged as the plane crosses each hoop's plane.
  state.nextRing = null;
  for (const ring of state.rings) {
    if (!ring.taken && !ring.missed && !state.nextRing) state.nextRing = ring;
    if (ring.taken || ring.missed) continue;
    if (state.z >= ring.z) {
      const dx = state.x - ring.x;
      const dy = state.alt - ring.y;
      const distance = Math.hypot(dx, dy);
      if (distance <= ring.radius) {
        ring.taken = true;
        state.ringsTaken += 1;
        const perfect = distance <= ring.radius * 0.38;
        const points = perfect ? 250 : 150;
        state.score += points;
        state.flash = perfect ? `Perfect ring  +${points}` : `Ring  +${points}`;
        audio.chime(perfect);
      } else {
        ring.missed = true;
        state.flash = "Ring missed";
      }
      state.flashUntil = now + 1600;
    }
  }

  // Landing: gentle descent onto the strip, lined up and slow enough.
  const overRunway =
    state.z >= RUNWAY_Z && state.z <= RUNWAY_Z + RUNWAY_LENGTH && Math.abs(state.x) < 26;
  if (state.alt <= 2) {
    if (overRunway && state.speed < 118 && state.pitch > -0.34) {
      state.mode = "landed";
      state.landed = true;
      state.alt = 0;
      const smoothness = Math.round(Math.max(0, 118 - state.speed) * 4);
      state.score += 600 + smoothness + Math.round(state.fuel) * 3;
      audio.thump();
    } else if (state.z < RUNWAY_Z + RUNWAY_LENGTH) {
      state.mode = "crashed";
      state.alt = 0;
      audio.thump();
    }
  }
  if (state.fuel <= 0 && state.mode === "flying") {
    state.fuel = 0;
    state.mode = "outOfFuel";
  }
  if (state.z > RUNWAY_Z + RUNWAY_LENGTH + 500 && state.mode === "flying") {
    state.mode = "crashed";
    state.flash = "You overshot the valley";
  }
  audio.update(state.throttle, state.speed);
}

function draw(now) {
  const w = canvas.width;
  const h = canvas.height;
  const time = now / 1000;
  state.horizon = h * 0.47 + state.pitch * h * 0.16;

  drawScene(ctx, w, h, state, time);

  const planeScale = Math.min(w, h) / 620;
  const bob = Math.sin(time * 2.1) * 3;
  drawAircraft(
    ctx,
    w / 2,
    h * 0.62 + bob - state.pitch * h * 0.05,
    planeScale,
    state.roll * 0.85,
    state.pitch,
    state.throttle,
    time,
  );

  drawMissionCard(ctx, {
    ringsTaken: state.ringsTaken,
    ringsTotal: state.rings.length,
    score: state.score,
    runwayDistance: state.runwayDistance,
    landed: state.landed,
  });
  drawCompass(ctx, w, state.heading);
  drawTape(ctx, 22, h * 0.34, "SPEED", state.speed, "knots", 20);
  drawTape(ctx, w - 108, h * 0.34, "ALTITUDE", state.alt, "metres", 50);
  drawInstrumentPanel(ctx, w, h, state);

  if (state.flash && now < state.flashUntil) {
    ctx.fillStyle = "rgba(255,233,196,0.96)";
    ctx.font = "700 30px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText(state.flash, w / 2, h * 0.3);
  }

  if (state.mode === "title") {
    drawCentreMessage(ctx, w, h, "Lantern Skies", [
      "Thread the twelve lantern rings down the dusk valley,",
      "then land on the lit runway before the fuel runs out.",
      "",
      "Arrows or mouse steer · Shift / Ctrl throttle · Space boost",
      "Press Enter or click to take off",
    ]);
  } else if (state.mode === "paused") {
    drawCentreMessage(ctx, w, h, "Paused", ["Press P to keep flying", "R restarts the flight"]);
  } else if (state.mode === "landed") {
    drawCentreMessage(ctx, w, h, "Touchdown", [
      `Rings ${state.ringsTaken} of ${state.rings.length} · Score ${state.score}`,
      `Flight time ${state.elapsed.toFixed(1)} seconds · Fuel left ${Math.round(state.fuel)}%`,
      "Press R to fly the valley again",
    ]);
  } else if (state.mode === "crashed") {
    drawCentreMessage(ctx, w, h, "Down in the valley", [
      `Rings ${state.ringsTaken} of ${state.rings.length} · Score ${state.score}`,
      "Come in slower, flatter, and lined up with the lights.",
      "Press R to try again",
    ]);
  } else if (state.mode === "outOfFuel") {
    drawCentreMessage(ctx, w, h, "Out of fuel", [
      `Rings ${state.ringsTaken} of ${state.rings.length} · Score ${state.score}`,
      "Ease the throttle back between rings.",
      "Press R to try again",
    ]);
  }
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt, now);
  draw(now);
  requestAnimationFrame(frame);
}

// Screenshot poses: ?shot=cover|rings|landing|dusk freezes a composed frame
// of the real game so the maker can capture it in a browser.
function poseForScreenshot(name) {
  state.mode = "flying";
  if (name === "cover") {
    state.z = 1180;
    state.x = 20;
    state.alt = 185;
    state.fuel = 72;
    state.roll = -0.16;
    state.pitch = 0.08;
    state.speed = 118;
    state.throttle = 0.68;
    state.rings.slice(0, 3).forEach((ring) => { ring.taken = true; });
    state.ringsTaken = 3;
    state.score = 550;
  } else if (name === "rings") {
    state.z = 1960;
    state.x = 55;
    state.alt = 160;
    state.fuel = 64;
    state.roll = 0.34;
    state.pitch = 0.14;
    state.speed = 132;
    state.throttle = 0.78;
    state.rings.slice(0, 5).forEach((ring) => { ring.taken = true; });
    state.ringsTaken = 5;
    state.score = 1000;
    state.flash = "Perfect ring  +250";
    state.flashUntil = performance.now() + 60000;
  } else if (name === "landing") {
    state.z = RUNWAY_Z - 420;
    state.x = 4;
    state.alt = 48;
    state.fuel = 38;
    state.roll = 0.04;
    state.pitch = -0.12;
    state.speed = 86;
    state.throttle = 0.34;
    state.rings.slice(0, 10).forEach((ring) => { ring.taken = true; });
    state.rings[10].missed = true;
    state.rings[11].missed = true;
    state.ringsTaken = 10;
    state.score = 2100;
  } else if (name === "dusk") {
    state.z = 2620;
    state.x = -40;
    state.alt = 150;
    state.fuel = 55;
    state.roll = -0.42;
    state.pitch = 0.2;
    state.speed = 146;
    state.throttle = 0.86;
    state.rings.slice(0, 7).forEach((ring) => { ring.taken = true; });
    state.ringsTaken = 7;
    state.score = 1400;
  }
  state.runwayDistance = RUNWAY_Z - state.z;
  state.nextRing = state.rings.find((ring) => !ring.taken && !ring.missed) || null;
  state.heading = (8 + state.roll * 26 + 360) % 360;
}

const shot = new URLSearchParams(window.location.search).get("shot");
if (shot) {
  poseForScreenshot(shot);
  draw(performance.now());
} else {
  requestAnimationFrame(frame);
}
