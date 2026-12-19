// Flight instruments: compass strip, speed and altitude tapes, the lit
// gauge cluster under the aircraft, and the mission card.

const INK = "#ffe9c4";
const PANEL = "rgba(16,24,44,0.72)";
const ACCENT = "#ffb84d";

function panel(ctx, x, y, w, h, r = 12) {
  ctx.fillStyle = PANEL;
  ctx.strokeStyle = "rgba(255,214,140,0.45)";
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
  ctx.stroke();
}

export function drawCompass(ctx, w, heading) {
  const cx = w / 2;
  panel(ctx, cx - 190, 16, 380, 44, 10);
  ctx.save();
  ctx.beginPath();
  ctx.rect(cx - 182, 20, 364, 36);
  ctx.clip();
  ctx.fillStyle = INK;
  ctx.font = "600 17px Georgia, serif";
  ctx.textAlign = "center";
  const points = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
  const first = Math.floor((heading - 90) / 15) * 15;
  for (let value = first; value <= heading + 90; value += 15) {
    const wrapped = ((value % 360) + 360) % 360;
    const x = cx + (value - heading) * 2.1;
    const major = wrapped % 45 === 0;
    ctx.fillRect(x - 1, 22, 2, major ? 12 : 7);
    if (major) ctx.fillText(points[Math.round(wrapped / 45) % 8], x, 52);
  }
  ctx.restore();
  ctx.fillStyle = ACCENT;
  ctx.beginPath();
  ctx.moveTo(cx - 8, 16);
  ctx.lineTo(cx + 8, 16);
  ctx.lineTo(cx, 28);
  ctx.closePath();
  ctx.fill();
  ctx.font = "700 15px Georgia, serif";
  ctx.fillText(`${String(Math.round(heading)).padStart(3, "0")}°`, cx, 76);
}

export function drawTape(ctx, x, y, label, value, unit, step) {
  panel(ctx, x, y, 86, 210, 10);
  ctx.fillStyle = ACCENT;
  ctx.font = "700 13px Georgia, serif";
  ctx.textAlign = "center";
  ctx.fillText(label, x + 43, y + 22);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x + 6, y + 30, 74, 150);
  ctx.clip();
  ctx.fillStyle = INK;
  ctx.font = "15px Georgia, serif";
  const base = Math.round(value / step) * step;
  for (let i = -3; i <= 3; i++) {
    const v = base + i * step;
    const yy = y + 105 - (v - value) * (150 / (step * 6));
    ctx.fillText(String(Math.max(0, v)), x + 43, yy + 5);
    ctx.fillRect(x + 12, yy - 1, 10, 2);
    ctx.fillRect(x + 64, yy - 1, 10, 2);
  }
  ctx.restore();
  ctx.fillStyle = "rgba(255,184,77,0.9)";
  ctx.beginPath();
  ctx.roundRect(x + 10, y + 92, 66, 27, 6);
  ctx.fill();
  ctx.fillStyle = "#23180a";
  ctx.font = "700 18px Georgia, serif";
  ctx.fillText(String(Math.round(value)), x + 43, y + 111);
  ctx.fillStyle = INK;
  ctx.font = "12px Georgia, serif";
  ctx.fillText(unit, x + 43, y + 196);
}

function gauge(ctx, cx, cy, r, label, fraction, text) {
  ctx.fillStyle = "#101a30";
  ctx.strokeStyle = "rgba(255,214,140,0.7)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI * 0.75 + (i / 10) * Math.PI * 1.5;
    ctx.strokeStyle = i > 8 ? "#ff7a5c" : INK;
    ctx.lineWidth = i % 5 === 0 ? 2.4 : 1.2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * (r - 7), cy + Math.sin(a) * (r - 7));
    ctx.lineTo(cx + Math.cos(a) * (r - 2), cy + Math.sin(a) * (r - 2));
    ctx.stroke();
  }
  const needle = Math.PI * 0.75 + Math.min(1, Math.max(0, fraction)) * Math.PI * 1.5;
  ctx.strokeStyle = ACCENT;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(needle) * (r - 9), cy + Math.sin(needle) * (r - 9));
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(cx, cy, 3.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.font = "700 11px Georgia, serif";
  ctx.textAlign = "center";
  ctx.fillText(label, cx, cy + r - 20);
  ctx.font = "700 13px Georgia, serif";
  ctx.fillText(text, cx, cy + 15);
}

function attitude(ctx, cx, cy, r, roll, pitch) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.clip();
  ctx.translate(cx, cy);
  ctx.rotate(-roll);
  const horizon = pitch * r * 0.9;
  ctx.fillStyle = "#7fb6c9";
  ctx.fillRect(-r * 1.6, -r * 1.6, r * 3.2, r * 1.6 + horizon);
  ctx.fillStyle = "#8a6a42";
  ctx.fillRect(-r * 1.6, horizon, r * 3.2, r * 1.6);
  ctx.strokeStyle = "#fff3d6";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-r * 1.6, horizon);
  ctx.lineTo(r * 1.6, horizon);
  ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = "rgba(255,214,140,0.7)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = ACCENT;
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(cx - r * 0.62, cy);
  ctx.lineTo(cx - r * 0.2, cy);
  ctx.lineTo(cx, cy + 7);
  ctx.lineTo(cx + r * 0.2, cy);
  ctx.lineTo(cx + r * 0.62, cy);
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.font = "700 11px Georgia, serif";
  ctx.textAlign = "center";
  ctx.fillText("ATTITUDE", cx, cy + r - 14);
}

export function drawInstrumentPanel(ctx, w, h, plane) {
  const pw = 560;
  const x = w / 2 - pw / 2;
  const y = h - 128;
  panel(ctx, x, y, pw, 112, 16);
  gauge(ctx, x + 66, y + 56, 44, "SPEED", plane.speed / 190, `${Math.round(plane.speed)} kt`);
  attitude(ctx, x + 168, y + 56, 44, plane.roll, plane.pitch);
  gauge(ctx, x + 270, y + 56, 44, "ALTITUDE", plane.alt / 520, `${Math.round(plane.alt)} m`);
  gauge(ctx, x + 372, y + 56, 44, "THROTTLE", plane.throttle, `${Math.round(plane.throttle * 100)}%`);
  gauge(ctx, x + 474, y + 56, 44, "FUEL", plane.fuel / 100, `${Math.round(plane.fuel)}%`);
}

export function drawMissionCard(ctx, state) {
  panel(ctx, 22, 22, 252, 128, 14);
  ctx.textAlign = "left";
  ctx.fillStyle = ACCENT;
  ctx.font = "700 19px Georgia, serif";
  ctx.fillText("LANTERN SKIES", 40, 52);
  ctx.fillStyle = INK;
  ctx.font = "15px Georgia, serif";
  ctx.fillText(`Rings  ${state.ringsTaken} / ${state.ringsTotal}`, 40, 80);
  ctx.fillText(`Score  ${state.score}`, 40, 104);
  const remain = Math.max(0, Math.round(state.runwayDistance));
  ctx.fillText(
    state.landed ? "Touchdown complete" : `Runway  ${remain} m ahead`,
    40,
    128,
  );
}

export function drawCentreMessage(ctx, w, h, title, lines) {
  panel(ctx, w / 2 - 320, h / 2 - 150, 640, 250, 20);
  ctx.textAlign = "center";
  ctx.fillStyle = ACCENT;
  ctx.font = "700 46px Georgia, serif";
  ctx.fillText(title, w / 2, h / 2 - 82);
  ctx.fillStyle = INK;
  ctx.font = "19px Georgia, serif";
  lines.forEach((line, i) => ctx.fillText(line, w / 2, h / 2 - 34 + i * 30));
}
