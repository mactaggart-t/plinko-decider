import { useEffect, useRef, useState, useCallback } from 'react';
import * as Progress from '@radix-ui/react-progress';
import { ArrowLeft, Sun, Moon } from 'lucide-react';
import {
  buildPegs, buildBuckets,
  createBall, stepBall, SPEED_PRESETS, shuffle, buildLandingMap,
} from './physics.js';
import { drawFrame } from './renderer.js';
import ResultsModal from './ResultsModal.jsx';
import styles from './PlinkoScreen.module.css';

const TOPBAR_HEIGHT = 130;

export default function PlinkoScreen({ people, categories, speed = 'fast', onBack, isDark, onToggleTheme }) {
  const canvasRef = useRef(null);
  const canvasWrapRef = useRef(null);
  const stateRef = useRef(null);
  const rafRef = useRef(null);
  const isDarkRef = useRef(isDark);
  const [progressLabel, setProgressLabel] = useState('Waiting…');
  const [progressPct, setProgressPct] = useState(0);
  const [currentDrop, setCurrentDrop] = useState('');
  const [showResults, setShowResults] = useState(false);
  const [assignments, setAssignments] = useState({});

  useEffect(() => { isDarkRef.current = isDark; }, [isDark]);

  const preset = SPEED_PRESETS[speed] ?? SPEED_PRESETS.fast;

  const initGame = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const W = canvas.parentElement.clientWidth;
    const H = preset.canvasH;
    canvas.width = W;
    canvas.height = H;

    const pegs = buildPegs(W, H, preset.pegRows);
    const buckets = buildBuckets(W, H, categories);
    const landingMap = buildLandingMap(pegs, buckets, preset.gravity, W);

    stateRef.current = {
      W, H, pegs, buckets, landingMap,
      balls: [],
      allDone: false,
      assignments: {},
      gravity: preset.gravity,
    };

    setAssignments({});
    setProgressLabel(`0 of ${people.length} assigned`);
    setProgressPct(0);
    setCurrentDrop('');
    setShowResults(false);
  }, [people, categories, preset]);

  const dropAllBalls = useCallback(() => {
    const s = stateRef.current;
    if (!s) return;
    // Prefer buckets with a natural settling launch position; fall back to
    // forced landings only if there aren't enough to cover everyone.
    const reachableIdx = shuffle([...s.landingMap.keys()]);
    const unreachableIdx = shuffle(
      s.buckets.map((_, i) => i).filter(i => !s.landingMap.has(i))
    );
    const targets = [...reachableIdx, ...unreachableIdx].slice(0, people.length);

    people.forEach((person, i) => {
      const bi = targets[i];
      const candidates = s.landingMap.get(bi);
      if (candidates && candidates.length) {
        const startX = candidates[Math.floor(Math.random() * candidates.length)];
        s.balls.push(createBall(person, i, startX));
      } else {
        const bkt = s.buckets[bi];
        s.balls.push(createBall(person, i, bkt.x + bkt.w / 2, bi));
      }
    });
    setCurrentDrop(`${people.length} ball${people.length !== 1 ? 's' : ''} falling…`);
  }, [people]);

  const loop = useCallback(() => {
    const s = stateRef.current;
    const canvas = canvasRef.current;
    if (!s || !canvas) return;

    const ctx = canvas.getContext('2d');

    s.buckets.forEach(b => {
      if (b.fillAnim > 0 && b.fillAnim < 1) b.fillAnim += 0.04;
    });

    let justFinished = false;
    s.balls = s.balls.map(ball => {
      if (ball.done) return ball;
      const updated = stepBall(ball, s.pegs, s.buckets, s.W, s.gravity);
      if (updated.done && !ball.done) {
        const bi = updated.landedBucketIndex;
        s.buckets[bi].filled = true;
        s.buckets[bi].fillAnim = 0.01;
        s.buckets[bi].person = ball.person;
        s.assignments[ball.person] = s.buckets[bi].label;
        justFinished = true;
      }
      return updated;
    });

    if (justFinished) {
      const done = s.balls.filter(b => b.done).length;
      setProgressPct((done / people.length) * 100);
      setProgressLabel(`${done} of ${people.length} assigned`);

      if (done === people.length && !s.allDone) {
        s.allDone = true;
        setCurrentDrop('All assigned!');
        setProgressLabel(`All ${people.length} assigned!`);
        setAssignments({ ...s.assignments });
        setTimeout(() => setShowResults(true), 1200);
      } else if (!s.allDone) {
        const inFlight = s.balls.filter(b => !b.done).length;
        setCurrentDrop(`${inFlight} ball${inFlight !== 1 ? 's' : ''} falling…`);
      }
    }

    drawFrame(ctx, s.W, s.H, s.pegs, s.buckets, s.balls, isDarkRef.current);

    // Scroll to follow the leading (furthest-down) active ball
    const active = s.balls.filter(b => !b.done);
    if (active.length > 0 && canvasWrapRef.current) {
      const leadY = Math.max(...active.map(b => b.y));
      const wrap = canvasWrapRef.current;
      const target = Math.max(0, leadY - wrap.clientHeight * 0.55);
      wrap.scrollTop += (target - wrap.scrollTop) * 0.08;
    }

    rafRef.current = requestAnimationFrame(loop);
  }, [people.length]);

  useEffect(() => {
    initGame();
  }, [initGame]);

  useEffect(() => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(loop);
    const timer = setTimeout(dropAllBalls, 400);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      clearTimeout(timer);
    };
  }, [loop, dropAllBalls]);

  const handleReplay = () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    setShowResults(false);
    setTimeout(() => {
      initGame();
      rafRef.current = requestAnimationFrame(loop);
      setTimeout(dropAllBalls, 400);
    }, 100);
  };

  return (
    <div className={styles.screen}>
      <div className={styles.topbar}>
        <button className={styles.backBtn} onClick={onBack}>
          <ArrowLeft size={14} /> Back
        </button>
        <h2 className={styles.title}>Plinko Randomizer</h2>
        <button className={styles.backBtn} onClick={onToggleTheme} title="Toggle theme">
          {isDark ? <Sun size={14} /> : <Moon size={14} />}
        </button>
      </div>

      <div className={styles.progressWrap}>
        <div className={styles.progressLabel}>{progressLabel}</div>
        <Progress.Root className={styles.progressTrack} value={progressPct}>
          <Progress.Indicator
            className={styles.progressFill}
            style={{ transform: `translateX(-${100 - progressPct}%)` }}
          />
        </Progress.Root>
      </div>

      <div className={styles.currentDrop}>{currentDrop}</div>

      <div className={styles.canvasWrap} ref={canvasWrapRef}>
        <canvas ref={canvasRef} className={styles.canvas} />
      </div>

      <ResultsModal
        open={showResults}
        people={people}
        assignments={assignments}
        onReplay={handleReplay}
        onNewGame={onBack}
      />
    </div>
  );
}
