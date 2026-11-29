/**
 * Agentic Builder Simulation
 * 
 * Recreates the exact multi-agent builder experience from the reference video:
 * 1. Booting Phase: Circular dot-ring loader with center monogram, ticking "BOOTING AGENTS 1/12... 12/12"
 * 2. Wireframe Phase: 12 colored developer cursors (Layout, Typeset, Deploy, Palette, Review, Copy, Frame, Scout, etc.)
 *    dragging and sizing cyan/blue bounding boxes with corner handles and dimension chips (e.g. "Frame [ 1080 x 200 ]")
 * 3. Materialization: Sections assemble directly inside the wireframe boxes before wireframes dissolve
 * 4. Section Scroll: Camera tracks downward section-by-section as cursors actively place and compile components
 * 5. Completion: Bottom dock flashes "✓ 12/12 COMPILED", camera glides back to hero, overlay dissolves, normal scrolling restores
 * 6. Controls: Instant "[STOP]" and "[SKIP]" controls, Escape key, and prefers-reduced-motion compliance.
 */

(function initAgenticBuilderIntro() {
  // Check prefers-reduced-motion
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return;
  }

  // Ensure intro runs once per session or when explicitly requested
  const SESSION_KEY = 'hrishikesh_agentic_intro_seen';
  // Allow running; if user wants to re-see, they can reload, or we can check session storage
  // To ensure the user can always see it on fresh reload or test:
  // (We don't block reload during dev, but provide smooth skip)

  // 12 Agent personas matching the reference video
  const AGENTS = [
    { id: 'palette', name: 'Palette', color: '#facc15', text: '#000000', icon: '🎨' },
    { id: 'typeset', name: 'Typeset', color: '#22c55e', text: '#000000', icon: '🔤' },
    { id: 'deploy',  name: 'Deploy',  color: '#c084fc', text: '#000000', icon: '🚀' },
    { id: 'layout',  name: 'Layout',  color: '#38bdf8', text: '#000000', icon: '📐' },
    { id: 'review',  name: 'Review',  color: '#fb923c', text: '#000000', icon: '🔍' },
    { id: 'copy',    name: 'Copy',    color: '#f472b6', text: '#000000', icon: '✍️' },
    { id: 'frame',   name: 'Frame',   color: '#60a5fa', text: '#000000', icon: '🖼️' },
    { id: 'scout',   name: 'Scout',   color: '#818cf8', text: '#ffffff', icon: '⚡' },
    { id: 'motion',  name: 'Motion',  color: '#fb7185', text: '#000000', icon: '✨' },
    { id: 'asset',   name: 'Asset',   color: '#34d399', text: '#000000', icon: '📦' },
    { id: 'index',   name: 'Index',   color: '#a3e635', text: '#000000', icon: '🏷️' },
    { id: 'code',    name: 'Code',    color: '#e2e8f0', text: '#000000', icon: '💻' }
  ];

  // Prevent background scrolling while intro is running
  const prevOverflow = document.documentElement.style.overflow;
  const prevBodyOverflow = document.body.style.overflow;
  document.documentElement.style.overflow = 'hidden';
  document.body.style.overflow = 'hidden';
  window.scrollTo({ top: 0, behavior: 'instant' });

  // Create Root Overlay
  const root = document.createElement('div');
  root.id = 'agentic-builder-root';
  root.style.cssText = `
    position: fixed;
    inset: 0;
    z-index: 999999;
    pointer-events: none;
    user-select: none;
    font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    overflow: hidden;
  `;

  // Inject Custom Styles for wireframes, handles, and cursors
  const styleEl = document.createElement('style');
  styleEl.textContent = `
    .ab-wireframe-box {
      position: fixed;
      border: 1.5px solid #38bdf8;
      background: rgba(56, 189, 248, 0.03);
      box-shadow: 0 0 20px rgba(56, 189, 248, 0.18), inset 0 0 15px rgba(56, 189, 248, 0.05);
      border-radius: 4px;
      pointer-events: none;
      transition: all 0.35s cubic-bezier(0.16, 1, 0.3, 1);
      z-index: 999990;
    }
    .ab-handle {
      position: absolute;
      width: 6px;
      height: 6px;
      background: #ffffff;
      border: 1.5px solid #38bdf8;
      border-radius: 1px;
      box-shadow: 0 0 4px rgba(56, 189, 248, 0.6);
    }
    .ab-handle-tl { top: -3.5px; left: -3.5px; }
    .ab-handle-tr { top: -3.5px; right: -3.5px; }
    .ab-handle-bl { bottom: -3.5px; left: -3.5px; }
    .ab-handle-br { bottom: -3.5px; right: -3.5px; }
    .ab-chip {
      position: absolute;
      top: -18px;
      left: -1px;
      background: #38bdf8;
      color: #050b14;
      font-size: 9.5px;
      font-weight: 700;
      letter-spacing: 0.04em;
      padding: 1px 6px;
      border-radius: 2px 2px 0 0;
      white-space: nowrap;
      text-transform: uppercase;
      box-shadow: 0 2px 6px rgba(0,0,0,0.3);
    }
    .ab-cursor-item {
      position: fixed;
      pointer-events: none;
      will-change: transform;
      z-index: 999995;
      transition: transform 0.08s ease-out, opacity 0.3s ease;
    }
    .ab-cursor-badge {
      display: inline-flex;
      align-items: center;
      gap: 3px;
      font-size: 10px;
      font-weight: 700;
      letter-spacing: 0.02em;
      padding: 2px 7px;
      border-radius: 9999px;
      box-shadow: 0 4px 12px rgba(0,0,0,0.45);
      transform: translate(12px, 8px);
      white-space: nowrap;
    }
    @keyframes ab-spin-ring {
      0% { transform: rotate(0deg); }
      100% { transform: rotate(360deg); }
    }
    .ab-spin-loader {
      animation: ab-spin-ring 6s linear infinite;
    }
  `;
  document.head.appendChild(styleEl);

  // Full Screen Backdrop (starts dark `#0a0b10`, then dissolves into the real site)
  const backdrop = document.createElement('div');
  backdrop.id = 'ab-backdrop';
  backdrop.style.cssText = `
    position: fixed;
    inset: 0;
    background: #090a0f;
    z-index: 999980;
    transition: opacity 0.8s cubic-bezier(0.16, 1, 0.3, 1);
  `;
  root.appendChild(backdrop);

  // Center Booting Screen
  const bootContainer = document.createElement('div');
  bootContainer.id = 'ab-boot-container';
  bootContainer.style.cssText = `
    position: fixed;
    inset: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    z-index: 999985;
    transition: opacity 0.5s ease-out, transform 0.5s ease-out;
  `;

  // 12-dot circular orbit ring with center monogram
  const orbitSize = 80;
  const radius = 34;
  let dotHtml = '';
  for (let i = 0; i < 12; i++) {
    const angle = (i * 2 * Math.PI) / 12 - Math.PI / 2;
    const dx = Math.round(Math.cos(angle) * radius);
    const dy = Math.round(Math.sin(angle) * radius);
    const dotColor = AGENTS[i].color;
    dotHtml += `
      <div style="
        position: absolute;
        width: 6px;
        height: 6px;
        border-radius: 50%;
        background: ${dotColor};
        top: calc(50% + ${dy}px - 3px);
        left: calc(50% + ${dx}px - 3px);
        box-shadow: 0 0 8px ${dotColor};
      "></div>
    `;
  }

  bootContainer.innerHTML = `
    <div class="relative flex items-center justify-center mb-6" style="width: ${orbitSize}px; height: ${orbitSize}px;">
      <div class="ab-spin-loader absolute inset-0">
        ${dotHtml}
      </div>
      <div class="text-white text-base font-bold tracking-wider" style="color: #f97316;">H</div>
    </div>
    <div id="ab-boot-status" class="text-neutral-400 text-xs font-mono tracking-widest uppercase">
      BOOTING AGENTS <span id="ab-boot-count" class="text-white font-bold">1/12</span>
    </div>
    <div class="text-neutral-600 text-[10px] font-mono tracking-wider mt-2">
      AI-ASSISTED ARCHITECTURE SIMULATION
    </div>
  `;
  root.appendChild(bootContainer);

  // Bottom Persistent Dock Bar (Exact match to the reference video)
  const bottomDock = document.createElement('div');
  bottomDock.id = 'ab-bottom-dock';
  bottomDock.style.cssText = `
    position: fixed;
    bottom: 24px;
    left: 0;
    right: 0;
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0 32px;
    z-index: 999998;
    pointer-events: none;
    transition: opacity 0.5s ease;
  `;

  bottomDock.innerHTML = `
    <!-- Left Copyright Monogram -->
    <div class="hidden sm:block text-neutral-500 text-[11px] font-mono tracking-wider uppercase">
      © 2026 HRISHIKESH NIHAL
    </div>

    <!-- Center Status Pill Dock -->
    <div class="pointer-events-auto flex items-center gap-3 px-4 py-2 rounded-full border border-white/15 bg-neutral-950/85 backdrop-blur-xl text-xs font-mono text-white shadow-2xl mx-auto sm:mx-0">
      <div class="flex items-center gap-2">
        <span class="relative flex h-2 w-2">
          <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
          <span class="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
        </span>
        <span id="ab-dock-agents-live" class="font-bold tracking-wide">12 AGENTS LIVE</span>
      </div>

      <span class="text-white/30">||</span>

      <div class="flex items-center gap-2">
        <span id="ab-dock-mode" class="text-neutral-300 font-medium">AGENTS ON</span>
        <button id="ab-stop-btn" type="button" class="px-2.5 py-0.5 rounded-full bg-red-600 text-white hover:bg-red-500 text-[10px] font-bold tracking-wider uppercase transition-all shadow-md cursor-pointer">
          STOP
        </button>
      </div>
    </div>

    <!-- Right Swarm & Skip Option -->
    <div class="hidden sm:flex items-center gap-3 text-neutral-400 text-[11px] font-mono pointer-events-auto">
      <span>BUILT BY AN AGENT SWARM</span>
      <button id="ab-skip-btn" type="button" class="text-neutral-300 hover:text-white uppercase font-bold tracking-widest text-[10px] px-2 py-0.5 border border-white/20 rounded hover:border-white/50 transition cursor-pointer">
        [SKIP]
      </button>
    </div>
  `;
  root.appendChild(bottomDock);

  // Wireframe Container
  const wireframeContainer = document.createElement('div');
  wireframeContainer.id = 'ab-wireframes-layer';
  wireframeContainer.style.cssText = 'position: fixed; inset: 0; pointer-events: none; z-index: 999990;';
  root.appendChild(wireframeContainer);

  // Cursor DOM Elements
  const cursorEls = AGENTS.map((agent, i) => {
    const el = document.createElement('div');
    el.className = 'ab-cursor-item';
    el.id = `ab-cursor-${agent.id}`;
    el.style.transform = `translate3d(${window.innerWidth * 0.5}px, ${window.innerHeight * 0.5}px, 0)`;
    el.style.opacity = '0';
    el.innerHTML = `
      <div class="relative">
        <svg class="w-5 h-5 drop-shadow-[0_2px_8px_rgba(0,0,0,0.6)]" viewBox="0 0 24 24" fill="${agent.color}" stroke="#FFFFFF" stroke-width="1.5">
          <path d="M5.5 3.21V20.8c0 .45.54.67.85.35l4.86-4.86a.5.5 0 0 1 .35-.15h6.87c.45 0 .67-.54.35-.85L5.85 2.85a.5.5 0 0 0-.35-.14v.5z"/>
        </svg>
        <div class="ab-cursor-badge" style="background-color: ${agent.color}; color: ${agent.text}; border: 1px solid rgba(255,255,255,0.4);">
          <span>${agent.icon}</span>
          <span>${agent.name}</span>
        </div>
      </div>
    `;
    root.appendChild(el);
    return {
      agent,
      el,
      x: window.innerWidth * 0.5,
      y: window.innerHeight * 0.5,
      tx: window.innerWidth * 0.5,
      ty: window.innerHeight * 0.5
    };
  });

  document.body.appendChild(root);

  // State Management
  let isFinished = false;
  let rafId = null;

  // Cleanup & Exit Simulation
  function finishIntro() {
    if (isFinished) return;
    isFinished = true;
    if (rafId) cancelAnimationFrame(rafId);

    // Smoothly ensure viewport is at top
    window.scrollTo({ top: 0, behavior: 'smooth' });

    // Fade out root overlay
    root.style.transition = 'opacity 0.6s cubic-bezier(0.16, 1, 0.3, 1)';
    root.style.opacity = '0';

    setTimeout(() => {
      document.documentElement.style.overflow = prevOverflow;
      document.body.style.overflow = prevBodyOverflow;
      root.remove();
      styleEl.remove();
      try {
        sessionStorage.setItem(SESSION_KEY, 'true');
      } catch (e) {}
    }, 650);
  }

  // Bind Stop & Skip buttons + Escape key
  const stopBtn = document.getElementById('ab-stop-btn');
  const skipBtn = document.getElementById('ab-skip-btn');
  if (stopBtn) stopBtn.addEventListener('click', finishIntro);
  if (skipBtn) skipBtn.addEventListener('click', finishIntro);
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') finishIntro();
  });

  // Helper to create wireframe boxes
  function createWireframeBox(id, label, rect) {
    const box = document.createElement('div');
    box.id = `ab-box-${id}`;
    box.className = 'ab-wireframe-box';
    box.style.left = `${rect.left}px`;
    box.style.top = `${rect.top}px`;
    box.style.width = `${rect.width}px`;
    box.style.height = `${rect.height}px`;
    box.innerHTML = `
      <div class="ab-chip">${label} · [ ${Math.round(rect.width)} x ${Math.round(rect.height)} ]</div>
      <div class="ab-handle ab-handle-tl"></div>
      <div class="ab-handle ab-handle-tr"></div>
      <div class="ab-handle ab-handle-bl"></div>
      <div class="ab-handle ab-handle-br"></div>
    `;
    wireframeContainer.appendChild(box);
    return box;
  }

  function clearWireframes() {
    wireframeContainer.innerHTML = '';
  }

  // Cursor loop with organic lerping
  function updateCursors() {
    cursorEls.forEach((c) => {
      c.x += (c.tx - c.x) * 0.16;
      c.y += (c.ty - c.y) * 0.16;
      c.el.style.transform = `translate3d(${c.x.toFixed(1)}px, ${c.y.toFixed(1)}px, 0)`;
    });
    if (!isFinished) {
      rafId = requestAnimationFrame(updateCursors);
    }
  }
  rafId = requestAnimationFrame(updateCursors);

  // Position cursors targeting specific bounding boxes or screen areas
  function assignCursorTargets(targets) {
    cursorEls.forEach((c, idx) => {
      const target = targets[idx % targets.length];
      if (target) {
        c.tx = target.x + (Math.random() * 20 - 10);
        c.ty = target.y + (Math.random() * 20 - 10);
      }
    });
  }

  // --- Main Orchestration Pipeline ---
  async function runOrchestration() {
    const bootCount = document.getElementById('ab-boot-count');

    // 1. BOOTING AGENTS (0 to 1.6s)
    for (let b = 1; b <= 12; b++) {
      if (isFinished) return;
      if (bootCount) bootCount.textContent = `${b}/12`;
      await new Promise(r => setTimeout(r, 110));
    }
    await new Promise(r => setTimeout(r, 200));
    if (isFinished) return;

    // Fade out boot container
    bootContainer.style.opacity = '0';
    bootContainer.style.transform = 'scale(0.9)';
    setTimeout(() => bootContainer.remove(), 500);

    // Show cursors
    cursorEls.forEach((c, i) => {
      c.el.style.opacity = '1';
      const angle = (i * 2 * Math.PI) / 12;
      c.tx = window.innerWidth * 0.5 + Math.cos(angle) * (window.innerWidth * 0.35);
      c.ty = window.innerHeight * 0.5 + Math.sin(angle) * (window.innerHeight * 0.28);
    });

    // 2. HERO WIREFRAME PHASE (~1.8s to 4.5s)
    // Reveal wireframe boxes on Hero
    backdrop.style.opacity = '0.75'; // Dim background so wireframes pop

    const vw = window.innerWidth;
    const vh = window.innerHeight;

    // Define Hero Wireframes
    const heroBoxes = [
      createWireframeBox('nav', 'Nav Frame', {
        left: vw * 0.5 - 280,
        top: 24,
        width: 560,
        height: 48
      }),
      createWireframeBox('title', 'Hero Title', {
        left: vw * 0.1,
        top: vh * 0.18,
        width: vw * 0.8,
        height: Math.min(220, vh * 0.32)
      }),
      createWireframeBox('portrait', 'Portrait Frame', {
        left: vw * 0.5 - 190,
        top: vh * 0.32,
        width: 380,
        height: Math.min(540, vh * 0.65)
      }),
      createWireframeBox('bio', 'Bio & Status', {
        left: vw * 0.08,
        top: vh * 0.72,
        width: Math.min(320, vw * 0.35),
        height: 110
      }),
      createWireframeBox('cta', 'CTA Buttons', {
        left: vw * 0.72,
        top: vh * 0.74,
        width: Math.min(240, vw * 0.24),
        height: 90
      })
    ];

    // Assign cursors to drag/adjust corners of hero wireframes
    const heroPoints = [
      { x: vw * 0.5 - 280, y: 24 }, // nav TL
      { x: vw * 0.5 + 280, y: 24 }, // nav TR
      { x: vw * 0.1, y: vh * 0.18 }, // title TL
      { x: vw * 0.9, y: vh * 0.18 }, // title TR
      { x: vw * 0.5 - 190, y: vh * 0.32 }, // portrait TL
      { x: vw * 0.5 + 190, y: vh * 0.32 }, // portrait TR
      { x: vw * 0.5, y: vh * 0.55 }, // portrait center
      { x: vw * 0.08, y: vh * 0.72 }, // bio TL
      { x: vw * 0.72, y: vh * 0.74 }, // cta
      { x: vw * 0.5 + 100, y: vh * 0.8 },
      { x: vw * 0.3, y: vh * 0.4 },
      { x: vw * 0.7, y: vh * 0.4 }
    ];
    assignCursorTargets(heroPoints);

    await new Promise(r => setTimeout(r, 1400));
    if (isFinished) return;

    // 3. MATERIALIZATION PHASE (4.5s to 6.8s)
    // Dissolve backdrop completely to expose the real website underneath
    backdrop.style.opacity = '0';

    // Cursors do micro-adjustments on rendered elements
    heroPoints[0] = { x: vw * 0.5, y: 44 }; // Typeset on Nav
    heroPoints[1] = { x: vw * 0.45, y: vh * 0.26 }; // Typeset on EXPLORE MY PORTFOLIO
    heroPoints[2] = { x: vw * 0.5, y: vh * 0.48 }; // Deploy on Portrait
    heroPoints[3] = { x: vw * 0.12, y: vh * 0.75 }; // Palette on Bio
    assignCursorTargets(heroPoints);

    await new Promise(r => setTimeout(r, 1000));
    if (isFinished) return;

    // Fade out wireframe boxes on Hero
    heroBoxes.forEach(b => {
      b.style.opacity = '0';
      b.style.transform = 'scale(1.02)';
    });
    setTimeout(clearWireframes, 400);

    await new Promise(r => setTimeout(r, 800));
    if (isFinished) return;

    // 4. SCROLL & CONSTRUCT PROJECTS SECTION (~7.0s to 10.0s)
    const projectsSec = document.getElementById('projects') || document.getElementById('landing-pages');
    if (projectsSec) {
      const pRect = projectsSec.getBoundingClientRect();
      const scrollYTarget = pRect.top + window.scrollY - 40;

      // Smooth scroll down
      window.scrollTo({ top: scrollYTarget, behavior: 'smooth' });

      // Move cursors down ahead of scroll
      cursorEls.forEach(c => {
        c.ty = window.innerHeight * 0.45 + (Math.random() * 200 - 100);
      });

      await new Promise(r => setTimeout(r, 900));
      if (isFinished) return;

      // Draw wireframes for Project cards in the new viewport
      const cardW = Math.min(380, vw * 0.42);
      const cardH = 280;
      const projBoxes = [
        createWireframeBox('proj-heading', 'Section Title', {
          left: vw * 0.08,
          top: 90,
          width: Math.min(640, vw * 0.8),
          height: 60
        }),
        createWireframeBox('proj-card-1', 'Project · Nothing Link', {
          left: vw * 0.08,
          top: 180,
          width: cardW,
          height: cardH
        }),
        createWireframeBox('proj-card-2', 'Project · Prompt-Ease AI', {
          left: vw * 0.08 + cardW + 24,
          top: 180,
          width: cardW,
          height: cardH
        })
      ];

      // Assign cursors to project wireframes
      const projPoints = [
        { x: vw * 0.08 + 80, y: 120 },
        { x: vw * 0.08 + cardW * 0.5, y: 180 + cardH * 0.5 },
        { x: vw * 0.08 + cardW + 24 + cardW * 0.5, y: 180 + cardH * 0.5 },
        { x: vw * 0.08, y: 180 },
        { x: vw * 0.08 + cardW, y: 180 },
        { x: vw * 0.08 + cardW + 24, y: 180 },
        { x: vw * 0.08 + (cardW * 2) + 24, y: 180 + cardH },
        { x: vw * 0.5, y: 240 },
        { x: vw * 0.75, y: 300 }
      ];
      assignCursorTargets(projPoints);

      await new Promise(r => setTimeout(r, 1200));
      if (isFinished) return;

      // Fade out project wireframes
      projBoxes.forEach(b => {
        b.style.opacity = '0';
      });
      setTimeout(clearWireframes, 400);
    }

    // 5. SCROLL THROUGH EXPERIENCE TO FOOTER (~10.0s to 12.0s)
    const servicesSec = document.getElementById('services') || document.querySelector('footer');
    if (servicesSec) {
      const sRect = servicesSec.getBoundingClientRect();
      window.scrollTo({ top: sRect.top + window.scrollY - 60, behavior: 'smooth' });

      // Cursors swarm downward
      cursorEls.forEach(c => {
        c.ty = window.innerHeight * 0.5 + (Math.random() * 200 - 100);
      });

      await new Promise(r => setTimeout(r, 1100));
      if (isFinished) return;
    }

    // 6. BUILD COMPLETE STATE (~12.0s to 13.0s)
    const dockLive = document.getElementById('ab-dock-agents-live');
    const dockMode = document.getElementById('ab-dock-mode');
    if (dockLive) dockLive.innerHTML = '<span class="text-emerald-400 font-bold">✓ 12/12 COMPILED</span>';
    if (dockMode) dockMode.textContent = 'BUILD COMPLETE';

    await new Promise(r => setTimeout(r, 700));
    if (isFinished) return;

    // 7. SMOOTH GLIDE RETURN TO TOP (~13.0s to 14.2s)
    window.scrollTo({ top: 0, behavior: 'smooth' });

    // Disperse cursors off-screen
    cursorEls.forEach((c, idx) => {
      const edgeAngle = (idx * 2 * Math.PI) / 12;
      c.tx = window.innerWidth * 0.5 + Math.cos(edgeAngle) * (window.innerWidth * 0.8);
      c.ty = window.innerHeight * 0.5 + Math.sin(edgeAngle) * (window.innerHeight * 0.8);
      c.el.style.opacity = '0';
    });

    await new Promise(r => setTimeout(r, 1000));
    finishIntro();
  }

  // Kick off orchestration after DOM readiness
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', runOrchestration);
  } else {
    runOrchestration();
  }
})();
