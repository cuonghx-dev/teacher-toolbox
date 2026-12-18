import { useEffect, useRef, useState } from 'react';
import GiftBox from './GiftBox.jsx';
import PrizeCard from './PrizeCard.jsx';
import { burst } from '../confetti.js';

const MIN_SHAKE_MS = 1700;
const CRACK_MS = 750;
const BURST_MS = 850;

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * Full-screen opening sequence: shake -> crack -> burst -> reveal.
 * `request` is the pending server call; the box keeps shaking until it settles,
 * so the prize is never shown before the server has locked it in.
 */
export default function OpenOverlay({ boxNo, className, request, onDone, onFail }) {
  const [phase, setPhase] = useState('shake');
  const [result, setResult] = useState(null);
  const closeRef = useRef(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      let res;
      try {
        [res] = await Promise.all([request, wait(MIN_SHAKE_MS)]);
      } catch (e) {
        if (alive) onFail(e);
        return;
      }
      if (!alive) return;
      setResult(res);
      setPhase('crack');
      await wait(CRACK_MS);
      if (!alive) return;
      setPhase('burst');
      burst();
      await wait(BURST_MS);
      if (!alive) return;
      setPhase('reveal');
    })();
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (phase === 'reveal') closeRef.current?.focus();
  }, [phase]);

  const split = phase === 'burst' || phase === 'reveal';

  return (
    <div className={`overlay phase-${phase}`} role="dialog" aria-modal="true" aria-label="Đang mở hộp quà">
      <div className="overlay-rays" aria-hidden="true" />
      <div className="stage">
        {phase !== 'reveal' && (
          <div className="stage-box">
            <GiftBox no={boxNo} idPrefix="ov" cracked={phase !== 'shake'} split={split} />
            <div className="sparks" aria-hidden="true">
              {Array.from({ length: 12 }).map((_, i) => (
                <i key={i} style={{ '--a': `${i * 30}deg` }} />
              ))}
            </div>
          </div>
        )}
        {phase === 'shake' && <p className="stage-hint">Hộp quà số {String(boxNo).padStart(2, '0')} đang rung rinh…</p>}
        {phase === 'reveal' && result && (
          <div className="reveal">
            <PrizeCard prize={result.prize} studentName={result.studentName} boxNo={result.boxNo} className={className} />
            <button ref={closeRef} className="btn btn-gold btn-lg" onClick={() => onDone(result)}>
              Tuyệt vời! 🎉
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
