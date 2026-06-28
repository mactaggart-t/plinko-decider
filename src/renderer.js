import { PEG_RADIUS, BALL_RADIUS } from './physics.js';

export function drawFrame(ctx, W, H, pegs, buckets, balls, isDark = true) {
  ctx.clearRect(0, 0, W, H);
  drawPegs(ctx, pegs, isDark);
  drawBuckets(ctx, buckets, H, isDark);
  drawBalls(ctx, balls, isDark);
}

function drawPegs(ctx, pegs, isDark) {
  pegs.forEach(p => {
    ctx.beginPath();
    ctx.arc(p.x, p.y, PEG_RADIUS, 0, Math.PI * 2);
    ctx.fillStyle = isDark ? 'rgba(255,255,255,0.28)' : 'rgba(0,0,0,0.22)';
    ctx.fill();
  });
}

function drawBuckets(ctx, buckets, H, isDark) {
  buckets.forEach(b => {
    ctx.beginPath();
    ctx.moveTo(b.x, b.y);
    ctx.lineTo(b.x, H);
    ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.15)' : 'rgba(0,0,0,0.15)';
    ctx.lineWidth = 1;
    ctx.stroke();

    if (b.fillAnim > 0) {
      const fillH = b.h * Math.min(b.fillAnim, 1);
      ctx.fillStyle = b.color + '33';
      ctx.fillRect(b.x + 1, H - fillH, b.w - 2, fillH);
    }

    ctx.save();
    ctx.font = '10px Inter, system-ui';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const maxW = b.w - 6;

    ctx.fillStyle = b.filled ? b.color : (isDark ? 'rgba(255,255,255,0.35)' : 'rgba(0,0,0,0.4)');
    ctx.fillText(truncate(ctx, b.label, maxW), b.x + b.w / 2, H - 55);

    if (b.filled) {
      ctx.font = 'bold 11px Inter, system-ui';
      ctx.fillStyle = b.color;
      ctx.fillText(truncate(ctx, b.person, maxW), b.x + b.w / 2, H - 38);
    }

    ctx.restore();
  });
}

function drawBalls(ctx, balls, isDark) {
  balls.forEach(ball => {
    ball.trail.forEach((pt, i) => {
      const alpha = (i / ball.trail.length) * 0.3;
      const size = BALL_RADIUS * (i / ball.trail.length) * 0.75;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, Math.max(size, 0.5), 0, Math.PI * 2);
      const hex = Math.floor(alpha * 255).toString(16).padStart(2, '0');
      ctx.fillStyle = ball.color + hex;
      ctx.fill();
    });

    ctx.beginPath();
    ctx.arc(ball.x, ball.y, BALL_RADIUS, 0, Math.PI * 2);
    ctx.fillStyle = ball.color;
    ctx.fill();
    ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.3)' : 'rgba(0,0,0,0.15)';
    ctx.lineWidth = 1;
    ctx.stroke();

    const initials = ball.person.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
    ctx.font = `bold ${Math.round(BALL_RADIUS * 0.55)}px Inter, system-ui`;
    ctx.fillStyle = 'rgba(0,0,0,0.7)';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(initials, ball.x, ball.y);
  });
}

function truncate(ctx, text, maxW) {
  if (ctx.measureText(text).width <= maxW) return text;
  let t = text;
  while (t.length > 1 && ctx.measureText(t + '…').width > maxW) t = t.slice(0, -1);
  return t + '…';
}
