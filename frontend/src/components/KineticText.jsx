import { useEffect, useMemo, useRef, useState } from 'react';

function createRng(seed) {
  let a = seed >>> 0;
  return () => {
    a += 0x6d2b79f5;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

function easeOut(t) {
  return 1 - Math.pow(1 - t, 3);
}

function KineticText({
  text,
  duration = 900,
  delay = 0,
  spread = 38,
  replayOnHover = false,
  seed = 7719,
}) {
  const [playCount, setPlayCount] = useState(0);
  const charRefs = useRef([]);

  const words = useMemo(() => text.split(' '), [text]);

  const jitter = useMemo(() => {
    const rand = createRng(seed + text.length * 31);
    return Array.from({ length: text.length }, () => [
      rand() * 2 - 1,
      rand() * 2 - 1,
      rand(),
    ]);
  }, [text, seed]);

  useEffect(() => {
    const reduceMotion =
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reduceMotion) {
      charRefs.current.forEach((el) => {
        if (!el) return;
        el.style.transform = 'none';
        el.style.opacity = '1';
        el.style.textShadow = 'none';
        el.style.filter = 'none';
      });
      return;
    }

    let raf = 0;
    const startTime = performance.now() + delay;

    const tick = (now) => {
      const p = clamp((now - startTime) / duration, 0, 1);

      for (let i = 0; i < charRefs.current.length; i++) {
        const el = charRefs.current[i];
        const j = jitter[i];
        if (!el || !j) continue;

        const a = easeOut(clamp(p * 1.45 - j[2] * 0.45, 0, 1));
        const tx = (j[0] * spread * (1 - a)).toFixed(1);
        const ty = (j[1] * (spread * 0.55) * (1 - a)).toFixed(1);
        const sc = (1 + 0.24 * (1 - a)).toFixed(3);
        const sep = (1 - a) * 8;

        el.style.transform = `translate(${tx}px, ${ty}px) scale(${sc})`;
        el.style.opacity = Math.min(1, a * 1.6).toFixed(3);
        el.style.textShadow =
          sep > 0.35
            ? `${(-sep).toFixed(1)}px 0 rgba(239, 68, 68, 0.75), ${sep.toFixed(1)}px 0 rgba(14, 165, 233, 0.75), 0 ${(sep * 0.55).toFixed(1)}px rgba(99, 102, 241, 0.7)`
            : 'none';
        el.style.filter = sep > 0.65 ? `blur(${(sep * 0.28).toFixed(2)}px)` : 'none';
      }

      if (p < 1) {
        raf = requestAnimationFrame(tick);
      }
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [duration, delay, spread, jitter, playCount]);

  let globalIndex = 0;

  return (
    <span
      onMouseEnter={replayOnHover ? () => setPlayCount((c) => c + 1) : undefined}
      style={{ display: 'inline' }}
    >
      {words.map((word, wIdx) => (
        <span key={wIdx} style={{ display: 'inline-block', whiteSpace: 'nowrap' }}>
          {word.split('').map((char) => {
            const idx = globalIndex++;
            return (
              <span
                key={idx}
                ref={(el) => {
                  charRefs.current[idx] = el;
                }}
                style={{
                  display: 'inline-block',
                  willChange: 'transform, opacity, filter',
                }}
              >
                {char}
              </span>
            );
          })}
          {wIdx < words.length - 1 ? '\u00a0' : ''}
        </span>
      ))}
    </span>
  );
}

export default KineticText;
