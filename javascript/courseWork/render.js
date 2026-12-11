function setupCanvas() {
  const ratio = window.devicePixelRatio || 1;
  canvas.width = W * ratio;
  canvas.height = H * ratio;
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
}

function draw() {
  drawBackground();
  drawBaskets();
  drawNet();
  drawPlayer(left);
  drawPlayer(right);
  drawAim(left, canPlay() && (left.charging || angleHeld(left)));
  drawAim(right, canPlay() && (right.charging || angleHeld(right)));
  if (ball.active || game.running) drawBall(ball);
  drawHUD();
}

function drawBackground() {
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND);
  sky.addColorStop(0, '#d9eff9'); sky.addColorStop(1, '#f8fcfe');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, GROUND);

  ellipse(790, 118, 78, 78, 'rgba(255,214,120,.25)');
  ellipse(790, 118, 50, 50, 'rgba(255,214,120,.35)');

  const floor = ctx.createLinearGradient(0, GROUND, 0, H);
  floor.addColorStop(0, '#f0d7a4'); floor.addColorStop(1, '#ddb97c');
  ctx.fillStyle = floor;
  ctx.fillRect(0, GROUND, W, H - GROUND);

  line(COURT_L, GROUND + 3, COURT_R, GROUND + 3, 'rgba(255,255,255,.9)', 4);
  line(NET_X, GROUND + 5, NET_X, H, 'rgba(255,255,255,.5)', 2);
}

function drawBaskets() {
  drawBasket(BASKETS.left);
  drawBasket(BASKETS.right);
}

function drawBasket(b) {
  const hw = b.width / 2;
  const poleX = b.x > NET_X ? b.x + hw + 12 : b.x - hw - 12;
  line(poleX, b.y + 4, poleX, GROUND, '#64748b', 5);
  line(b.x - hw + 8, b.y + 6, b.x - hw + 16, b.y + 30, 'rgba(255,255,255,.75)', 1.5);
  line(b.x, b.y + 6, b.x, b.y + 30, 'rgba(255,255,255,.75)', 1.5);
  line(b.x + hw - 8, b.y + 6, b.x + hw - 16, b.y + 30, 'rgba(255,255,255,.75)', 1.5);
  line(b.x - hw + 10, b.y + 22, b.x + hw - 10, b.y + 22, 'rgba(255,255,255,.75)', 1.5);
  ellipse(b.x, b.y, hw, 7, '#f97316', 5);
}

function drawNet() {
  rect(NET_X - 3, NET_TOP - 14, 6, GROUND - NET_TOP + 14, '#475569');
  rect(NET_X - 8, NET_TOP, 16, GROUND - NET_TOP, 'rgba(241,245,249,.92)');
  for (let y = NET_TOP + 12; y < GROUND; y += 14) line(NET_X - 8, y, NET_X + 8, y, 'rgba(100,116,139,.35)', 1);
  line(NET_X - 8, NET_TOP, NET_X - 8, GROUND, 'rgba(100,116,139,.35)', 1);
  line(NET_X + 8, NET_TOP, NET_X + 8, GROUND, 'rgba(100,116,139,.35)', 1);
  rect(NET_X - 13, NET_TOP - 6, 26, 10, '#ffffff', 2);
  ellipse(NET_X, GROUND + 3, 22, 6, '#334155');
}

function drawCannon(x) {
  rect(x - 22, GROUND - 26, 44, 22, '#475569', 5);
  ellipse(x, GROUND - 12, 12, 12, '#334155');
  line(x - 14, GROUND - 24, x - 36, GROUND - 57, '#334155', 13);
  ellipse(x - 38, GROUND - 59, 9, 9, '#1e293b');
}

function drawPlayer(p) {
  const x = p.x;
  const dir = p.side === 'left' ? 1 : -1;
  const swing = Math.sin(p.walk) * 9;
  const bob = Math.abs(Math.sin(p.walk)) * 2;
  const ext = p.hitTimer > 0 ? Math.sin((1 - p.hitTimer / 0.2) * Math.PI) * 12 : 0;

  ellipse(x, GROUND + 4, 24, 6, 'rgba(15,23,42,.13)');

  ctx.save();
  ctx.translate(0, -bob);
  line(x - 7, GROUND - 28, x - 9 + swing, GROUND, '#1e293b', 7);
  line(x + 7, GROUND - 28, x + 9 - swing, GROUND, '#1e293b', 7);
  rect(x - 14, GROUND - 44, 28, 18, '#1e293b', 5);
  rect(x - 16, GROUND - 76, 32, 36, p.color, 8);
  line(x + dir * 10, GROUND - 68, x + dir * (HAND_X + ext), GROUND - HAND_H - ext * 0.5, '#f6c89f', 6);
  ellipse(x, GROUND - 88, 11, 11, '#f6c89f');
  ctx.fillStyle = '#334155';
  ctx.beginPath();
  ctx.arc(x, GROUND - 88, 11, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  if (p.hitTimer > 0) {
    const r = 13 + (1 - p.hitTimer / 0.2) * 9;
    ctx.save();
    ctx.globalAlpha = p.hitTimer / 0.2;
    ellipse(x + dir * (HAND_X + ext), GROUND - HAND_H - ext * 0.5 - bob, r, r, p.color, 2);
    ctx.restore();
  }
}

function drawAim(p, show) {
  if (!show) return;

  const dir = p.side === 'left' ? 1 : -1;
  const a = p.angle * Math.PI / 180;
  const sx = p.x + dir * HAND_X;
  const sy = GROUND - HAND_H;
  const len = 85 + p.power * 85;
  const ex = sx + dir * Math.cos(a) * len;
  const ey = sy - Math.sin(a) * len;
  const ang = Math.atan2(ey - sy, ex - sx);

  ctx.save();
  ctx.setLineDash([6, 5]);
  line(sx, sy, ex, ey, p.color, 2);
  ctx.restore();
  line(ex, ey, ex - 9 * Math.cos(ang - 0.45), ey - 9 * Math.sin(ang - 0.45), p.color, 2);
  line(ex, ey, ex - 9 * Math.cos(ang + 0.45), ey - 9 * Math.sin(ang + 0.45), p.color, 2);
}

function drawBall(b) {
  const scale = clamp(1 - (GROUND - b.y) / 600, 0.25, 1);
  ellipse(b.x, GROUND + 4, 16 * scale, 5 * scale, 'rgba(15,23,42,.15)');

  const squash = clamp(Math.hypot(b.vx, b.vy) / MAX_SPEED, 0, 1);

  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.rotate(Math.atan2(b.vy, b.vx));
  ctx.scale(1 + squash * 0.15, 1 - squash * 0.1);

  ctx.save();
  ctx.shadowColor = 'rgba(15,23,42,.18)';
  ctx.shadowBlur = 8;
  ctx.beginPath();
  ctx.arc(0, 0, BALL_R, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.restore();

  ellipse(0, 0, BALL_R, BALL_R, '#94a3b8', 1.2);
  ctx.strokeStyle = '#3b82f6';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.arc(-BALL_R * 0.5, 0, BALL_R * 1.1, -1.1, 1.1);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(BALL_R * 0.5, 0, BALL_R * 1.1, Math.PI - 1.1, Math.PI + 1.1);
  ctx.stroke();

  ctx.restore();
}

function drawPowerBar(p) {
  if (!p.charging) return;

  const bw = 88, bh = 10;
  const bx = p.x - bw / 2;
  const by = GROUND - 136;
  rect(bx, by, bw, bh, 'rgba(15,23,42,.22)', 5);

  if (p.power > 0.02) {
    const color = p.power < 0.45 ? '#22c55e' : p.power < 0.75 ? '#f59e0b' : '#ef4444';
    rect(bx + 2, by + 2, (bw - 4) * p.power, bh - 4, color, 3);
  }
  text(Math.round(p.power * 100) + '% · ' + Math.round(p.angle) + '°', p.x, by - 10, 12, '#0f172a');
}

function drawHUD() {
  if (!game.running) return;

  drawPowerBar(left);
  drawPowerBar(right);

  rect(W / 2 - 150, 16, 300, 64, 'rgba(255,255,255,.9)', 18);
  text(game.names.left.toUpperCase(), W / 2 - 80, 34, 11, '#64748b', 700);
  text(game.names.right.toUpperCase(), W / 2 + 80, 34, 11, '#64748b', 700);
  text(game.score.left, W / 2 - 45, 60, 30, '#0f172a', 800);
  text(':', W / 2, 60, 30, '#0f172a', 800);
  text(game.score.right, W / 2 + 45, 60, 30, '#0f172a', 800);

  const server = ball.x < NET_X ? left : right;
  if (ball.active && ball.serve > 0 && !server.charging) {
    text('ПОДАЧА', ball.x, ball.y - 30, 12, 'rgba(15,23,42,.6)', 700);
  }

  const hitter = canHit(left) ? left : (canHit(right) ? right : null);
  if (hitter) {
    ctx.save();
    ctx.strokeStyle = hitter.color;
    ctx.globalAlpha = 0.6;
    ctx.setLineDash([3, 4]);
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, BALL_R + 9, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  drawMessage(game.msg, game.msgSub, game.msgTime);
}

function drawMessage(title, sub, timer) {
  if (timer <= 0) return;

  const oneLine = !sub;
  const width = oneLine ? 420 : 460;
  const height = oneLine ? 38 : 92;
  const x = W / 2 - width / 2;
  const y = oneLine ? 96 : 120;

  ctx.save();
  ctx.globalAlpha = Math.min(1, timer / 0.35);
  rect(x, y, width, height, 'rgba(15,23,42,.86)', 18);
  text(title, W / 2, y + (oneLine ? 19 : 34), oneLine ? 16 : 30, '#ffffff', 700);
  if (sub) text(sub, W / 2, y + 66, 16, 'rgba(255,255,255,.7)', 500);
  ctx.restore();
}

function line(x1, y1, x2, y2, color, width = 2) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function rect(x, y, w, h, color, r = 0) {
  ctx.fillStyle = color;
  if (r) {
    rounded(x, y, w, h, r);
    ctx.fill();
  } else {
    ctx.fillRect(x, y, w, h);
  }
}

function rounded(x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function ellipse(x, y, rx, ry, color, width = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  if (width) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  } else {
    ctx.fillStyle = color;
    ctx.fill();
  }
}

function text(str, x, y, size, color, weight = 600) {
  ctx.fillStyle = color;
  ctx.font = weight + ' ' + size + 'px "JetBrains Mono", "Courier New", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}
