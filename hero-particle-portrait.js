/**
 * Hero Particle-Dot Portrait (Full-Hero Canvas)
 * Particles fly in from all four edges of the hero/screen (no rectangular box clip)
 * and assemble into a crisp, recognizable high-contrast monochrome portrait.
 */

(function initHeroParticlePortrait() {
  const hero = document.getElementById('home');
  const stage = document.getElementById('hero-portrait-stage');
  const img = document.getElementById('hero-portrait-img');
  if (!hero || !stage || !img) return;

  // Canvas spans the entire Hero section so particles travel from all screen edges
  const canvas = document.createElement('canvas');
  canvas.id = 'hero-portrait-canvas';
  canvas.className = 'absolute inset-0 w-full h-full pointer-events-none select-none z-10';
  canvas.setAttribute('aria-label', img.alt || 'Hero Portrait');
  hero.appendChild(canvas);

  const ctx = canvas.getContext('2d', { alpha: true });
  if (!ctx) return;

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let particles = [];
  let heroW = 0;
  let heroH = 0;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);
  let animId = null;
  let startTime = 0;
  let mouse = { x: -9999, y: -9999, active: false };
  let loadedImage = null;
  let portraitLayer = null;
  let portraitBox = { x: 0, y: 0, w: 0, h: 0 };

  function buildScene(sourceImg) {
    const heroRect = hero.getBoundingClientRect();
    const stageRect = stage.getBoundingClientRect();

    heroW = Math.max(320, Math.round(heroRect.width));
    heroH = Math.max(500, Math.round(heroRect.height));
    dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = Math.round(heroW * dpr);
    canvas.height = Math.round(heroH * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Target portrait box relative to #home
    const boxW = Math.max(280, Math.round(stageRect.width || 480));
    const boxH = Math.max(360, Math.round(stageRect.height || 580));
    const boxX = stageRect.left - heroRect.left;
    const boxY = stageRect.top - heroRect.top;

    // Fit source image inside stage with object-contain + object-bottom
    const imgAspect = sourceImg.naturalWidth / sourceImg.naturalHeight;
    const boxAspect = boxW / boxH;
    let drawW, drawH, drawX, drawY;
    if (imgAspect > boxAspect) {
      drawW = boxW;
      drawH = boxW / imgAspect;
      drawX = 0;
      drawY = boxH - drawH;
    } else {
      drawH = boxH;
      drawW = boxH * imgAspect;
      drawX = (boxW - drawW) / 2;
      drawY = 0;
    }

    // Build pre-rendered high-contrast monochrome portrait layer with soft bottom fade
    const offscreen = document.createElement('canvas');
    offscreen.width = boxW;
    offscreen.height = boxH;
    const octx = offscreen.getContext('2d', { willReadFrequently: true });
    octx.clearRect(0, 0, boxW, boxH);
    octx.drawImage(sourceImg, drawX, drawY, drawW, drawH);

    const imgDataObj = octx.getImageData(0, 0, boxW, boxH);
    const data = imgDataObj.data;

    // Sample particles BEFORE applying fade/grayscale mutation, using true grayscale tones
    const step = boxW < 380 ? 3 : 2.6;
    const nextParticles = [];

    for (let y = 0; y < boxH; y += step) {
      // Bottom fade factor (starts fading at 68% down to 100%)
      const yNorm = y / boxH;
      const bottomFade = yNorm > 0.68 ? Math.max(0, 1 - (yNorm - 0.68) / 0.32) : 1;
      if (bottomFade <= 0.02) continue;

      for (let x = 0; x < boxW; x += step) {
        const px = Math.min(boxW - 1, Math.round(x));
        const py = Math.min(boxH - 1, Math.round(y));
        const idx = (py * boxW + px) * 4;
        const r = data[idx];
        const g = data[idx + 1];
        const b = data[idx + 2];
        const a = data[idx + 3];

        if (a < 30) continue;

        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        // Skip pure white studio background
        if (lum > 244) continue;

        const darkness = (255 - lum) / 255;
        // Keep denser dots in darker areas, lighter fine dots on face highlights for facial recognition
        const keepProb = 0.18 + Math.pow(darkness, 0.75) * 0.82;
        if (Math.random() > keepProb) continue;

        const tx = boxX + x + (Math.random() - 0.5) * step * 0.7;
        const ty = boxY + y + (Math.random() - 0.5) * step * 0.7;

        // Spawn from ALL 4 edges of the screen/hero (0=top, 1=right, 2=bottom, 3=left)
        const edge = Math.floor(Math.random() * 4);
        let sx, sy;
        const margin = 40 + Math.random() * 120;
        if (edge === 0) {
          sx = Math.random() * heroW;
          sy = -margin;
        } else if (edge === 1) {
          sx = heroW + margin;
          sy = Math.random() * heroH;
        } else if (edge === 2) {
          sx = Math.random() * heroW;
          sy = heroH + margin;
        } else {
          sx = -margin;
          sy = Math.random() * heroH;
        }

        // Preserve grayscale tone so facial features & hoodie remain distinct
        const gray = Math.round(Math.max(12, Math.min(200, lum * 0.85)));
        const radius = 0.75 + darkness * 1.15;
        const alpha = Math.min(0.95, (0.35 + darkness * 0.6) * (a / 255) * bottomFade);

        nextParticles.push({
          sx,
          sy,
          x: prefersReducedMotion ? tx : sx,
          y: prefersReducedMotion ? ty : sy,
          tx,
          ty,
          vx: 0,
          vy: 0,
          r: radius,
          color: `rgba(${gray},${gray},${gray},${alpha.toFixed(3)})`,
          delay: Math.random() * 0.35,
          duration: 1.35 + Math.random() * 0.65,
        });
      }
    }

    // Convert offscreen portrait to crisp high-contrast B&W with bottom fade for final settle blend
    for (let y = 0; y < boxH; y++) {
      const yNorm = y / boxH;
      const bottomFade = yNorm > 0.65 ? Math.max(0, 1 - (yNorm - 0.65) / 0.35) : 1;
      for (let x = 0; x < boxW; x++) {
        const idx = (y * boxW + x) * 4;
        const a = data[idx + 3];
        if (a < 20) continue;
        const lum = 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
        if (lum > 244) {
          data[idx + 3] = 0;
          continue;
        }
        // Subtle S-curve contrast for monochrome editorial look
        const norm = lum / 255;
        const contrasted = Math.max(0, Math.min(255, Math.round(((norm - 0.5) * 1.18 + 0.5) * 255)));
        data[idx] = contrasted;
        data[idx + 1] = contrasted;
        data[idx + 2] = contrasted;
        data[idx + 3] = Math.round(a * bottomFade);
      }
    }
    octx.putImageData(imgDataObj, 0, 0);

    portraitLayer = offscreen;
    portraitBox = { x: boxX, y: boxY, w: boxW, h: boxH };
    particles = nextParticles;
    startTime = performance.now();
  }

  function easeOutCubic(t) {
    return 1 - Math.pow(1 - t, 3);
  }

  function render(now) {
    if (!isHeroVisible) {
      animId = null;
      return;
    }
    ctx.clearRect(0, 0, heroW, heroH);

    const elapsed = (now - startTime) / 1000;
    const repulseRadius = 105;
    const repulseForce = 28;

    // Fade in the crisp monochrome portrait gently once dots are mostly assembled (1.1s -> 2.1s)
    const portraitAlpha = prefersReducedMotion
      ? 0.88
      : Math.max(0, Math.min(0.88, (elapsed - 1.1) / 1.0 * 0.88));

    if (portraitLayer && portraitAlpha > 0.01) {
      ctx.save();
      ctx.globalAlpha = portraitAlpha;
      ctx.drawImage(portraitLayer, portraitBox.x, portraitBox.y, portraitBox.w, portraitBox.h);
      ctx.restore();
    }

    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];

      if (!prefersReducedMotion) {
        const localT = Math.max(0, Math.min(1, (elapsed - p.delay) / p.duration));
        const eased = easeOutCubic(localT);

        const baseX = p.sx + (p.tx - p.sx) * eased;
        const baseY = p.sy + (p.ty - p.sy) * eased;

        if (mouse.active && localT >= 0.85) {
          const dx = p.x - mouse.x;
          const dy = p.y - mouse.y;
          const distSq = dx * dx + dy * dy;
          if (distSq < repulseRadius * repulseRadius && distSq > 0.01) {
            const dist = Math.sqrt(distSq);
            const force = ((repulseRadius - dist) / repulseRadius) * repulseForce;
            p.vx += (dx / dist) * force * 0.18;
            p.vy += (dy / dist) * force * 0.18;
          }
        }

        p.vx += (baseX - p.x) * 0.16;
        p.vy += (baseY - p.y) * 0.16;
        p.vx *= 0.78;
        p.vy *= 0.78;
        p.x += p.vx;
        p.y += p.vy;
      }

      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }

    animId = requestAnimationFrame(render);
  }

  function startWithImage(sourceImg) {
    loadedImage = sourceImg;
    img.style.opacity = '0';
    buildScene(sourceImg);
    if (animId) cancelAnimationFrame(animId);
    animId = requestAnimationFrame(render);
  }

  function loadSource(src) {
    const loader = new Image();
    loader.crossOrigin = 'anonymous';
    loader.onload = () => startWithImage(loader);
    loader.src = src;
  }

  hero.addEventListener('pointermove', (e) => {
    const rect = canvas.getBoundingClientRect();
    mouse.x = e.clientX - rect.left;
    mouse.y = e.clientY - rect.top;
    mouse.active = true;
  });
  hero.addEventListener('pointerleave', () => {
    mouse.active = false;
  });

  let resizeTimer = null;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      if (loadedImage) {
        buildScene(loadedImage);
      }
    }, 180);
  });

  // Pause animation loop when hero is scrolled out of view to save CPU/GPU
  let isHeroVisible = true;
  if ('IntersectionObserver' in window) {
    const heroObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        isHeroVisible = entry.isIntersecting;
        if (isHeroVisible && !animId && loadedImage) {
          animId = requestAnimationFrame(render);
        }
      });
    }, { threshold: 0.05 });
    heroObserver.observe(hero);
  }

  window.reloadHeroPortrait = loadSource;

  if (img.complete && img.naturalWidth > 0) {
    startWithImage(img);
  } else {
    img.addEventListener('load', () => startWithImage(img), { once: true });
  }
})();
