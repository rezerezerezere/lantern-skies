// The lantern plane, drawn from behind and slightly above: cream fuselage,
// teal wings, a paper-lantern tail light and a blurred propeller disc.

export function drawAircraft(ctx, cx, cy, scale, roll, pitch, throttle, time) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(roll);
  ctx.scale(scale, scale * (1 - Math.abs(pitch) * 0.18));

  const wingY = 6 + pitch * 26;

  // Tailplane first, so the fuselage overlaps its root.
  ctx.fillStyle = "#14655f";
  ctx.beginPath();
  ctx.moveTo(-58, 34);
  ctx.lineTo(58, 34);
  ctx.lineTo(44, 46);
  ctx.lineTo(-44, 46);
  ctx.closePath();
  ctx.fill();

  // Vertical fin with the lantern roundel.
  ctx.fillStyle = "#0f4f4a";
  ctx.beginPath();
  ctx.moveTo(-7, 42);
  ctx.lineTo(0, -6);
  ctx.lineTo(9, 42);
  ctx.closePath();
  ctx.fill();
  const glow = ctx.createRadialGradient(0, 22, 1, 0, 22, 17);
  glow.addColorStop(0, "rgba(255,214,140,0.95)");
  glow.addColorStop(1, "rgba(255,150,60,0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 22, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ffb84d";
  ctx.beginPath();
  ctx.arc(0, 22, 5.5, 0, Math.PI * 2);
  ctx.fill();

  // Main wings, swept a little, with cream tips and navigation lights.
  for (const side of [-1, 1]) {
    const tipX = side * 168;
    const tipY = wingY - 14;
    const grad = ctx.createLinearGradient(0, wingY, tipX, tipY);
    grad.addColorStop(0, "#1b7a6e");
    grad.addColorStop(0.78, "#14655f");
    grad.addColorStop(1, "#f3e3bd");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(side * 14, wingY - 12);
    ctx.lineTo(tipX, tipY - 4);
    ctx.lineTo(tipX - side * 10, tipY + 9);
    ctx.lineTo(side * 16, wingY + 13);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "rgba(8,40,38,0.55)";
    ctx.lineWidth = 1.6;
    ctx.stroke();
    // Aileron hinge line.
    ctx.strokeStyle = "rgba(240,230,200,0.35)";
    ctx.beginPath();
    ctx.moveTo(side * 92, wingY - 4);
    ctx.lineTo(side * 158, tipY + 4);
    ctx.stroke();
    // Navigation light: red to port, green to starboard.
    ctx.fillStyle = side < 0 ? "#ff5a4d" : "#53e08a";
    ctx.beginPath();
    ctx.arc(tipX - side * 4, tipY + 2, 3.4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Fuselage: a tapered cream body running away from the camera.
  const body = ctx.createLinearGradient(-26, 0, 26, 0);
  body.addColorStop(0, "#c9b489");
  body.addColorStop(0.5, "#f7ead0");
  body.addColorStop(1, "#b39b6d");
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(0, -64);
  ctx.bezierCurveTo(24, -52, 27, -8, 20, 30);
  ctx.bezierCurveTo(16, 50, 8, 58, 0, 58);
  ctx.bezierCurveTo(-8, 58, -16, 50, -20, 30);
  ctx.bezierCurveTo(-27, -8, -24, -52, 0, -64);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "rgba(90,70,40,0.5)";
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Teal cheatline along the body.
  ctx.fillStyle = "#14655f";
  ctx.beginPath();
  ctx.moveTo(-21, 8);
  ctx.quadraticCurveTo(0, 16, 21, 8);
  ctx.lineTo(19, 20);
  ctx.quadraticCurveTo(0, 27, -19, 20);
  ctx.closePath();
  ctx.fill();

  // Cockpit canopy with a warm instrument glow inside.
  const canopy = ctx.createLinearGradient(0, -58, 0, -6);
  canopy.addColorStop(0, "#bfe6ef");
  canopy.addColorStop(0.55, "#5d93a8");
  canopy.addColorStop(1, "#2c5568");
  ctx.fillStyle = canopy;
  ctx.beginPath();
  ctx.moveTo(0, -58);
  ctx.bezierCurveTo(15, -50, 17, -24, 13, -8);
  ctx.quadraticCurveTo(0, -2, -13, -8);
  ctx.bezierCurveTo(-17, -24, -15, -50, 0, -58);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "rgba(255,190,90,0.85)";
  ctx.beginPath();
  ctx.ellipse(0, -16, 8, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.75)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-7, -50);
  ctx.quadraticCurveTo(-11, -30, -8, -14);
  ctx.stroke();

  // Propeller disc at the nose, spinning faster with throttle.
  const spin = 0.25 + throttle * 0.75;
  ctx.save();
  ctx.translate(0, -66);
  ctx.scale(1, 0.32);
  ctx.fillStyle = `rgba(230,235,240,${0.1 + spin * 0.13})`;
  ctx.beginPath();
  ctx.arc(0, 0, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = `rgba(60,60,70,${0.25 + spin * 0.3})`;
  ctx.lineWidth = 3;
  for (let i = 0; i < 3; i++) {
    const a = time * (6 + throttle * 26) + (i * Math.PI * 2) / 3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a) * 45, Math.sin(a) * 45);
    ctx.stroke();
  }
  ctx.restore();
  ctx.fillStyle = "#8a6d3f";
  ctx.beginPath();
  ctx.arc(0, -66, 5, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}
