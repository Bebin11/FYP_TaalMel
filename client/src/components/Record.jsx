import { useState, useEffect, useRef } from 'react';
export function Brand() {
  return (
    <a className="mark" href="/">
      <svg width="42" height="40" viewBox="0 0 42 40" aria-hidden="true">
        {[13, 26, 38, 22, 32, 14].map((h, i) => (
          <rect rx="3" key={i} x={1 + i * 7} y={20 - h / 2} width="5.5" height={h} />
        ))}
      </svg>
      TaalMel
    </a>
  );
}

export function Disc() {
  return (
    <div className="disc" aria-hidden="true">
      <svg className="pressing" viewBox="0 0 200 200">
        <defs>
          <path id="rim" d="M 100 100 m -87 0 a 87 87 0 1 1 174 0 a 87 87 0 1 1 -174 0" />
        </defs>
        <circle cx="100" cy="100" r="96" fill="none" stroke="currentColor" />
        <text fontSize="9" letterSpacing="2" fontFamily="monospace">
          <textPath href="#rim" textLength="545">
            TAALMEL RECORDS ★ KATHMANDU NEPAL ★ STEREO ★ 33⅓ RPM ★ SIDE A ★ TM–001 ★{' '}
          </textPath>
        </text>
        <text x="100" y="72" textAnchor="middle" fontWeight="900" fontSize="36" letterSpacing="-2">
          TaalMel
        </text>
        <path d="M21 115l29-21 9 5 21-20 14 14-9 8 24-13 10 6 19-20 13 15 6-3 22 28q-13 64-79 67-60-2-79-66" />
        <path
          fill="var(--red)"
          d="M22 116l28-22-8 14 17-9-5 9 26-29-7 18 8-4-25 33 5-14-24 18 7-15-19 9zm62-13 25-15-10 17 20-11-6 13 25-33-7 25 9-5-17 24 3-12-21 16 5-13-27 14 10-18-20 12zm62 1 11-18-3 14 7-3 15 17-17-8 2 11-12-14-15 17z"
        />
        <text x="100" y="148" textAnchor="middle" fill="var(--red)" fontSize="10" letterSpacing="2">
          VOL. 01
        </text>
        <circle cx="100" cy="100" r="7" fill="var(--cream)" stroke="black" strokeWidth="2" />
      </svg>
    </div>
  );
}

// Render a seamless four-bar instrumental into a looping Web Audio buffer.
function groove(ctx) {
  const rate = ctx.sampleRate,
    beat = 60 / 96,
    buffer = ctx.createBuffer(1, rate * beat * 16, rate),
    samples = buffer.getChannelData(0);
  function note(start, duration, hz, level) {
    const offset = Math.round(start * beat * rate);
    for (let j = 0; j < duration * rate; j++) {
      const t = j / rate,
        phase = 2 * Math.PI * hz * t;
      const wave = Math.sin(phase) + 0.23 * Math.sin(phase * 2.006);
      samples[(offset + j) % samples.length] +=
        wave * level * Math.min(1, t * 350) * Math.exp((-6 * t) / duration);
    }
  }
  [146.83, 110, 130.81, 98].forEach((root, i) => {
    const bar = i * 4;
    for (const n of [0, 1.75, 2.5]) {
      note(bar + n, 1.1, root / 2, 0.22);
    }
    [1, 1.5, i === 0 ? 1.19 : 1.26, 2.25].forEach((ratio, k) =>
      note(bar + k * 0.045, 3, root * ratio, 0.082),
    );
    [440, 523.25, 392, 329.63].forEach((hz, k) =>
      note(bar + 0.5 + k * 0.75, 1.05, hz * (i % 2 ? 0.75 : 1), 0.052),
    );
  });
  const loop = ctx.createBufferSource();
  loop.buffer = buffer;
  loop.loop = true;
  loop.connect(ctx.destination);
  loop.start();
}
function useGroove() {
  const audio = useRef(null),
    [playing, set] = useState(false),
    [failed, fail] = useState(false);
  useEffect(
    () => () => {
      audio.current?.close();
    },
    [],
  );
  async function toggle() {
    try {
      if (!audio.current) {
        audio.current = new window.AudioContext();
        groove(audio.current);
      }
      if (playing) await audio.current.suspend();
      else await audio.current.resume();
      set(!playing);
    } catch {
      fail(true);
    }
  }
  return { playing, failed, toggle };
}
export function Player() {
  const { playing, failed, toggle } = useGroove();
  const [turning, setTurning] = useState(
    () => !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
  );
  useEffect(() => {
    const motion = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    function update() {
      setTurning(!motion.matches);
    }
    motion?.addEventListener('change', update);
    return () => motion?.removeEventListener('change', update);
  }, []);
  return (
    <div className={'deck' + (playing ? ' spinning' : '') + (turning ? ' turning' : '')}>
      <button
        className="platter"
        onClick={toggle}
        aria-label={playing ? 'Pause record' : 'Play record'}
      >
        <Disc />
      </button>
      <div className="controls">
        <button
          className="listen"
          onClick={toggle}
          aria-label={
            failed ? 'Audio unavailable' : (playing ? 'Pause ' : 'Play ') + 'Kathmandu Groove'
          }
        >
          <svg viewBox="0 0 24 24" width="17" fill="currentColor" aria-hidden="true">
            <path d={playing ? 'M5 4h5v16H5zM14 4h5v16h-5z' : 'M5 2L22 12 5 22Z'} />
          </svg>
          {failed ? 'Audio unavailable' : 'Kathmandu Groove'}
          <span aria-hidden="true">
            {[5, 10, 16, 9, 19, 12, 6, 11, 17, 8, 13, 6].map((height, i) => (
              <i key={i} style={{ height, animationDelay: -i * 0.23 + 's' }} />
            ))}
          </span>
        </button>
        <button
          className="motor"
          aria-label={turning ? 'Pause rotation' : 'Start rotation'}
          title={turning ? 'Pause rotation' : 'Start rotation'}
          onClick={() => setTurning(!turning)}
        >
          <svg
            width="24"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth="1.8"
            fill="none"
            aria-hidden="true"
          >
            <path d="M21 12a9 9 0 1 1-3-6.7L20 7m0-6v6h-6" />
            <path
              fill="currentColor"
              stroke="none"
              d={turning ? 'M9 8h2v8H9zm4 0h2v8h-2z' : 'M9 8l7 4-7 4Z'}
            />
          </svg>
        </button>
      </div>
    </div>
  );
}
