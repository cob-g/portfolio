/* ==========================================================================
   HERO DOT MATRIX BACKGROUND
   A band of small dots along the bottom of the hero. Each column rises and
   falls slowly like a level meter, and the top dot of each column is the
   brightest, so the band reads as a moving waveform behind the content.
   With prefers-reduced-motion it draws one still frame.
   ========================================================================== */

(() => {
  const canvas = document.querySelector('.hero-dots');
  if (!canvas || !canvas.getContext) return;

  const ctx = canvas.getContext('2d');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  // Dot colour from the site's palette (--text-muted).
  const DOT = '164, 208, 237';

  let width = 0;
  let height = 0;
  let gap = 14;
  let cols = 0;
  let rows = 0;
  let offsetX = 0;

  let rafId = 0;
  let running = false;
  let inView = true;
  const start = performance.now();

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = rect.width;
    height = rect.height;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    gap = width < 600 ? 12 : 14;
    cols = Math.floor(width / gap);
    rows = Math.floor(height / gap);
    offsetX = (width - (cols - 1) * gap) / 2;

    if (!running) draw(start);
  }

  // Column height between 0 and 1, built from a few slow waves so the
  // pattern never repeats in an obvious way.
  function level(col, t) {
    const x = col / Math.max(cols, 1);
    const v =
      0.42 +
      0.20 * Math.sin(col * 0.09 + t * 0.55) +
      0.14 * Math.sin(col * 0.23 - t * 0.9 + 1.7) +
      0.08 * Math.sin(col * 0.61 + t * 1.6 + 0.4) +
      0.06 * Math.sin(x * Math.PI * 2 - t * 0.3);
    return Math.min(1, Math.max(0.08, v));
  }

  function draw(now) {
    const t = (now - start) / 1000;
    ctx.clearRect(0, 0, width, height);

    for (let c = 0; c < cols; c++) {
      const x = offsetX + c * gap;
      const litRows = Math.max(1, Math.round(level(c, t) * rows));

      // Soft fade toward the left and right edges.
      const edge = Math.min(1, Math.min(c, cols - 1 - c) / 6);
      if (edge <= 0) continue;

      for (let r = 0; r < rows; r++) {
        // r counts up from the bottom row.
        const y = height - gap / 2 - r * gap;
        const lit = r < litRows;
        const peak = r === litRows - 1;

        let alpha;
        let radius;
        if (peak) {
          alpha = 0.55;
          radius = 1.9;
        } else if (lit) {
          // Lower rows are a little dimmer so the band blends into the page.
          alpha = 0.12 + 0.2 * (r / rows);
          radius = 1.25;
        } else {
          alpha = 0.035;
          radius = 0.9;
        }

        ctx.fillStyle = `rgba(${DOT}, ${(alpha * edge).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function loop(now) {
    draw(now);
    rafId = requestAnimationFrame(loop);
  }

  function play() {
    if (running || reduceMotion.matches || !inView || document.hidden) return;
    running = true;
    rafId = requestAnimationFrame(loop);
  }

  function pause() {
    running = false;
    cancelAnimationFrame(rafId);
  }

  function refresh() {
    pause();
    if (reduceMotion.matches) draw(start);
    else play();
  }

  // Only animate while the hero is on screen and the tab is visible.
  if ('IntersectionObserver' in window) {
    new IntersectionObserver((entries) => {
      inView = entries[0].isIntersecting;
      inView ? play() : pause();
    }).observe(canvas);
  }

  document.addEventListener('visibilitychange', () => {
    document.hidden ? pause() : play();
  });

  if (reduceMotion.addEventListener) {
    reduceMotion.addEventListener('change', refresh);
  }

  if ('ResizeObserver' in window) {
    new ResizeObserver(resize).observe(canvas);
  } else {
    window.addEventListener('resize', resize);
  }

  resize();
  refresh();
})();
