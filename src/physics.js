export const BALL_COLORS = [
  '#7c6cfc', '#fc6c8f', '#6cf0fc', '#fcb96c',
  '#6cfc9a', '#f06cfc', '#fce06c', '#6c9afc',
  '#fc9a6c', '#9afcf0', '#fc6cce', '#b4fc6c',
];

export const PEG_RADIUS = 6;
export const BALL_RADIUS = 24;
export const BOUNCE = 0.60;
export const FRICTION = 0.993;
export const TRAIL_LENGTH = 10;

export const SPEED_PRESETS = {
  fast:   { gravity: 0.07,    pegRows: 11, canvasH: 700  },
  normal: { gravity: 0.035,   pegRows: 18, canvasH: 1400 },
  slow:   { gravity: 0.0175,  pegRows: 26, canvasH: 2800 },
};

export function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function buildPegs(W, H, pegRows) {
  const minSpacing = (BALL_RADIUS + PEG_RADIUS) * 2.4;
  const maxRows = Math.min(pegRows, Math.floor(W / minSpacing) - 1);
  const spacingX = Math.max(minSpacing, W / (maxRows + 2));

  const pegStartY = 60;
  const pegEndY = H - 90;
  const spacingY = (pegEndY - pegStartY) / Math.max(maxRows - 1, 1);
  const pegs = [];

  for (let r = 0; r < maxRows; r++) {
    const numPegs = r + 2;
    const rowWidth = (numPegs - 1) * spacingX;
    const startX = (W - rowWidth) / 2;
    for (let i = 0; i < numPegs; i++) {
      pegs.push({ x: startX + i * spacingX, y: pegStartY + r * spacingY });
    }
  }
  return pegs;
}

export function buildBuckets(W, H, categories) {
  const bw = W / categories.length;
  return categories.map((cat, i) => ({
    x: i * bw,
    w: bw,
    y: H - 80,
    h: 80,
    label: cat,
    person: null,
    color: BALL_COLORS[i % BALL_COLORS.length],
    filled: false,
    fillAnim: 0,
  }));
}

const PEG_JITTER = 0.9;

// Deterministic per-peg horizontal nudge. Breaks the balance-on-peg symmetry
// so balls never stall, and is identical in the pre-sim and the live drop —
// which guarantees a ball lands in its pre-computed bucket.
function pegJitter(peg) {
  const s = Math.sin(peg.x * 12.9898 + peg.y * 78.233) * 43758.5453;
  return (s - Math.floor(s) - 0.5) * 2 * PEG_JITTER;
}

function bucketAt(x, buckets) {
  for (let i = 0; i < buckets.length; i++) {
    if (x < buckets[i].x + buckets[i].w) return i;
  }
  return buckets.length - 1;
}

// Deterministic simulation — no random kicks — to find which bucket a given startX lands in.
function simulateLanding(startX, pegs, buckets, gravity, canvasW) {
  let x = startX, y = 10, vx = 0, vy = 0.5;
  const bucketTopY = buckets[0].y;

  for (let step = 0; step < 15000; step++) {
    const aboveBuckets = y + BALL_RADIUS <= bucketTopY;
    vy += gravity;
    vx *= aboveBuckets ? FRICTION : 0.84;
    if (aboveBuckets && vy < gravity * 2) vy = gravity * 2;
    x += vx;
    y += vy;

    if (x - BALL_RADIUS < 0) { x = BALL_RADIUS; vx = Math.max(Math.abs(vx) * BOUNCE, 1.2); }
    if (x + BALL_RADIUS > canvasW) { x = canvasW - BALL_RADIUS; vx = -Math.max(Math.abs(vx) * BOUNCE, 1.2); }

    if (aboveBuckets) {
      for (const peg of pegs) {
        const dx = x - peg.x, dy = y - peg.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const minDist = BALL_RADIUS + PEG_RADIUS;
        if (dist < minDist && dist > 0.01) {
          const nx = dx / dist, ny = dy / dist;
          const dot = vx * nx + vy * ny;
          vx -= 2 * dot * nx * BOUNCE;
          vy -= 2 * dot * ny * BOUNCE;
          x += nx * (minDist - dist);
          y += ny * (minDist - dist);
          vx += pegJitter(peg);
        }
      }
    }

    if (y + BALL_RADIUS > bucketTopY) {
      const bi = bucketAt(x, buckets);
      const bkt = buckets[bi];
      if (x - BALL_RADIUS < bkt.x) { x = bkt.x + BALL_RADIUS; vx = Math.max(Math.abs(vx) * BOUNCE * 0.5, 0.5); }
      if (x + BALL_RADIUS > bkt.x + bkt.w) { x = bkt.x + bkt.w - BALL_RADIUS; vx = -Math.max(Math.abs(vx) * BOUNCE * 0.5, 0.5); }
      const floorY = bkt.y + bkt.h - BALL_RADIUS;
      if (y >= floorY) {
        y = floorY;
        vy = -Math.abs(vy) * 0.28;
        vx *= 0.65;
        if (Math.abs(vy) < 1.2 && Math.abs(vx) < 0.8) return bi;
      }
    }
  }
  // Never settled within the step budget — not a usable launch position.
  return -1;
}

// Scan all valid starting x positions and record which bucket each one lands in.
export function buildLandingMap(pegs, buckets, gravity, canvasW) {
  const map = new Map();
  for (let sx = BALL_RADIUS; sx <= canvasW - BALL_RADIUS; sx += 2) {
    const bi = simulateLanding(sx, pegs, buckets, gravity, canvasW);
    if (bi < 0) continue;
    if (!map.has(bi)) map.set(bi, []);
    map.get(bi).push(sx);
  }
  return map;
}

// startX is pre-calculated from buildLandingMap so real physics lands it home.
// forcedBucketIndex is a fallback (>= 0) only for buckets with no natural launch
// position — used when nearly every category must be filled.
export function createBall(person, index, startX, forcedBucketIndex = -1) {
  return {
    x: startX,
    y: 10,
    vx: 0,
    vy: 0.5,
    color: BALL_COLORS[index % BALL_COLORS.length],
    person,
    forcedBucketIndex,
    landedBucketIndex: -1,
    done: false,
    trail: [],
  };
}

function nearestEmptyBucket(x, buckets) {
  const cur = bucketAt(x, buckets);
  if (!buckets[cur].filled) return cur;
  for (let d = 1; d < buckets.length; d++) {
    const l = cur - d, r = cur + d;
    if (l >= 0 && !buckets[l].filled) return l;
    if (r < buckets.length && !buckets[r].filled) return r;
  }
  return cur;
}

export function stepBall(ball, pegs, buckets, canvasW, gravity) {
  if (ball.done) return ball;

  const trail = [...ball.trail, { x: ball.x, y: ball.y }];
  if (trail.length > TRAIL_LENGTH) trail.shift();

  let { x, y, vx, vy } = ball;
  const bucketTopY = buckets[0].y;
  const aboveBuckets = y + BALL_RADIUS <= bucketTopY;

  vy += gravity;
  vx *= aboveBuckets ? FRICTION : 0.84;
  if (aboveBuckets && vy < gravity * 2) vy = gravity * 2;
  x += vx;
  y += vy;

  if (x - BALL_RADIUS < 0) { x = BALL_RADIUS; vx = Math.max(Math.abs(vx) * BOUNCE, 1.2); }
  if (x + BALL_RADIUS > canvasW) { x = canvasW - BALL_RADIUS; vx = -Math.max(Math.abs(vx) * BOUNCE, 1.2); }

  if (aboveBuckets) {
    for (const peg of pegs) {
      const dx = x - peg.x;
      const dy = y - peg.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const minDist = BALL_RADIUS + PEG_RADIUS;
      if (dist < minDist && dist > 0.01) {
        const nx = dx / dist;
        const ny = dy / dist;
        const dot = vx * nx + vy * ny;
        vx -= 2 * dot * nx * BOUNCE;
        vy -= 2 * dot * ny * BOUNCE;
        x += nx * (minDist - dist);
        y += ny * (minDist - dist);
        vx += pegJitter(peg);
      }
    }
  }

  let done = false;
  let landedBucketIndex = ball.landedBucketIndex;

  if (y + BALL_RADIUS > bucketTopY) {
    const bi = ball.forcedBucketIndex >= 0 ? ball.forcedBucketIndex : bucketAt(x, buckets);
    const bkt = buckets[bi];

    if (bkt.filled && ball.forcedBucketIndex < 0) {
      // Safety net: shouldn't happen often — push to nearest empty bucket
      y = bucketTopY - BALL_RADIUS;
      vy = -Math.max(Math.abs(vy) * 0.5, gravity * 10);
      const emptyBi = nearestEmptyBucket(x, buckets);
      const targetCX = buckets[emptyBi].x + buckets[emptyBi].w / 2;
      const dir = targetCX > x ? 1 : -1;
      vx = dir * Math.max(Math.abs(vx) + 1, bkt.w * 0.08);
    } else {
      if (x - BALL_RADIUS < bkt.x) { x = bkt.x + BALL_RADIUS; vx = Math.max(Math.abs(vx) * BOUNCE * 0.5, 0.5); }
      if (x + BALL_RADIUS > bkt.x + bkt.w) { x = bkt.x + bkt.w - BALL_RADIUS; vx = -Math.max(Math.abs(vx) * BOUNCE * 0.5, 0.5); }

      const floorY = bkt.y + bkt.h - BALL_RADIUS;
      if (y >= floorY) {
        y = floorY;
        vy = -Math.abs(vy) * 0.28;
        vx *= 0.65;
        if (Math.abs(vy) < 1.2 && Math.abs(vx) < 0.8) {
          done = true;
          landedBucketIndex = bi;
          vx = 0;
          vy = 0;
        }
      }
    }
  }

  return { ...ball, x, y, vx, vy, trail, done, landedBucketIndex };
}
