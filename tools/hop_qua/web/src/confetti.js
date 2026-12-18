import confetti from 'canvas-confetti';

const COLORS = ['#f6c445', '#ffe08a', '#d62839', '#1f7a4d', '#ffffff', '#e85d75'];
const reduced = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export function burst() {
  if (reduced()) return;
  confetti({ particleCount: 110, spread: 85, startVelocity: 42, origin: { y: 0.45 }, colors: COLORS, scalar: 1.05, zIndex: 60 });
  setTimeout(() => confetti({ particleCount: 60, spread: 120, startVelocity: 30, origin: { y: 0.4 }, colors: COLORS, shapes: ['star'], zIndex: 60 }), 180);
}

export function fireworks(durationMs = 4500) {
  if (reduced()) return;
  const end = Date.now() + durationMs;
  const frame = () => {
    confetti({ particleCount: 4, angle: 60, spread: 60, origin: { x: 0, y: 0.75 }, colors: COLORS, zIndex: 60 });
    confetti({ particleCount: 4, angle: 120, spread: 60, origin: { x: 1, y: 0.75 }, colors: COLORS, zIndex: 60 });
    if (Date.now() < end) requestAnimationFrame(frame);
  };
  frame();
  [0, 900, 1800, 2700].forEach((d, i) =>
    setTimeout(
      () =>
        confetti({
          particleCount: 90,
          spread: 360,
          startVelocity: 28,
          ticks: 90,
          gravity: 0.7,
          origin: { x: 0.2 + 0.2 * i, y: 0.25 + (i % 2) * 0.1 },
          colors: COLORS,
          shapes: ['star', 'circle'],
          zIndex: 60,
        }),
      d,
    ),
  );
}
