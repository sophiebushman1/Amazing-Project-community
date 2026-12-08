// Quick confetti burst on a full-screen canvas, cleans itself up after a few seconds
const colors = ['#0a3255', '#123a72', '#78aeeb', '#5d95d0', '#e3ecf6', '#f5c542'];

export function confetti() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const canvas = document.createElement('canvas');
  canvas.className = 'confetti';
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  // Inside the open modal so it shows on top of it
  (document.querySelector('dialog[open]') || document.body).appendChild(canvas);
  const ctx = canvas.getContext('2d');

  const pieces = Array.from({ length: 150 }, () => ({
    x: canvas.width / 2,
    y: canvas.height * 0.6,
    vx: (Math.random() - 0.5) * 16,
    vy: -Math.random() * 18 - 6,
    size: Math.random() * 6 + 5,
    spin: Math.random() * Math.PI,
    color: colors[Math.floor(Math.random() * colors.length)],
  }));

  const start = performance.now();
  function frame(time) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    pieces.forEach((p) => {
      p.vy += 0.4; // gravity
      p.vx *= 0.99;
      p.x += p.vx;
      p.y += p.vy;
      p.spin += 0.15;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.spin);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
      ctx.restore();
    });
    if (time - start < 3500) requestAnimationFrame(frame);
    else canvas.remove();
  }
  requestAnimationFrame(frame);
}
