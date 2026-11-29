/**
 * Collaborative AI Agentic Builder Simulation
 * 
 * Visual simulation inspired by live multi-agent canvas builders (e.g. Figma / Cursor / AI builders).
 * Multiple colored developer agent cursors with name badges and bounding box selection handles
 * progressively construct sections down to the footer, display a clean completion HUD,
 * and smoothly pan back to the hero section.
 * 
 * - Includes a visible, accessible "Skip Simulation" button
 * - Respects prefers-reduced-motion: reduce
 * - Non-destructive: simply unmounts the HUD/cursors and restores normal page flow
 */

(function initAgenticBuilder() {
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prefersReduced) return;

  // Key sections in construction order
  const sectionIds = ['home', 'about', 'experience', 'projects', 'landing-pages', 'services', 'contact'];
  const sections = sectionIds.map(id => document.getElementById(id)).filter(Boolean);
  if (!sections.length) return;

  // Agent cursor personas (matching the video's vibrant pill-badge style)
  const agents = [
    { name: 'LayoutAgent', color: '#3B82F6', text: '#FFFFFF', icon: '📐' },
    { name: 'TypesetAI', color: '#10B981', text: '#FFFFFF', icon: '🔤' },
    { name: 'PaletteBot', color: '#F59E0B', text: '#111827', icon: '🎨' },
    { name: 'MotionSynth', color: '#EC4899', text: '#FFFFFF', icon: '⚡' },
    { name: 'ShaderCore', color: '#8B5CF6', text: '#FFFFFF', icon: '🔮' },
    { name: 'SystemArch', color: '#06B6D4', text: '#FFFFFF', icon: '🛠' }
  ];

  // Create Intro Container & Overlay
  const overlay = document.createElement('div');
  overlay.id = 'agentic-builder-overlay';
  overlay.className = 'fixed inset-0 pointer-events-none z-50 select-none overflow-hidden';
  overlay.innerHTML = `
    <!-- Top-Right Control & Status Bar -->
    <div class="fixed top-20 sm:top-6 right-4 sm:right-6 pointer-events-auto flex items-center gap-2.5 z-50">
      <div id="builder-status-pill" class="flex items-center gap-2 px-3.5 py-1.5 sm:px-4 sm:py-2 rounded-full bg-black/85 text-white backdrop-blur-md border border-white/15 text-[11px] sm:text-xs font-mono shadow-2xl transition-all duration-300">
        <span class="relative flex h-2 w-2">
          <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
          <span class="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
        </span>
        <span id="builder-status-text" class="tracking-wide">AI SIMULATION: CONSTRUCTING...</span>
        <span id="builder-progress-num" class="text-neutral-400 font-semibold ml-1">0%</span>
      </div>

      <button id="skip-builder-btn" type="button" class="px-3.5 py-1.5 sm:px-4 sm:py-2 rounded-full bg-white text-neutral-900 border border-neutral-300 text-[11px] sm:text-xs font-bold tracking-wider uppercase shadow-xl hover:bg-neutral-100 transition-all cursor-pointer">
        Skip Intro ✕
      </button>
    </div>

    <!-- Bottom HUD Status readout -->
    <div id="builder-bottom-hud" class="fixed bottom-6 left-1/2 -translate-x-1/2 pointer-events-none flex items-center gap-3 px-5 py-2.5 rounded-full bg-black/90 text-white backdrop-blur-md border border-white/20 text-xs font-mono shadow-2xl z-50 transition-all duration-500">
      <span class="text-neutral-400 font-bold">AGENTS ACTIVE:</span>
      <div class="flex items-center gap-1.5" id="agent-dots">
        ${agents.map(a => `<span class="inline-block w-2.5 h-2.5 rounded-full" style="background-color: ${a.color}" title="${a.name}"></span>`).join('')}
      </div>
      <span class="text-white/40">|</span>
      <span id="builder-active-task" class="text-emerald-400 font-medium">Assembling Hero Layer</span>
    </div>

    <!-- Active Selection Box -->
    <div id="builder-selection-box" class="fixed pointer-events-none border border-dashed border-sky-400/80 rounded-xl bg-sky-500/[0.04] transition-all duration-300 opacity-0 z-40">
      <div class="absolute -top-3 left-3 px-2 py-0.5 rounded bg-sky-500 text-[10px] font-mono text-white font-bold tracking-wider uppercase shadow">
        Section Inspect
      </div>
      <div class="absolute -top-1.5 -left-1.5 w-3 h-3 border border-white bg-sky-500 rounded-sm"></div>
      <div class="absolute -top-1.5 -right-1.5 w-3 h-3 border border-white bg-sky-500 rounded-sm"></div>
      <div class="absolute -bottom-1.5 -left-1.5 w-3 h-3 border border-white bg-sky-500 rounded-sm"></div>
      <div class="absolute -bottom-1.5 -right-1.5 w-3 h-3 border border-white bg-sky-500 rounded-sm"></div>
    </div>
  `;
  document.body.appendChild(overlay);

  // Create cursor DOM elements
  const cursorElements = agents.map((agent, i) => {
    const el = document.createElement('div');
    el.className = 'fixed pointer-events-none will-change-transform z-50 transition-transform duration-75 ease-out';
    el.style.transform = `translate3d(${window.innerWidth * 0.5}px, ${window.innerHeight * 0.5}px, 0)`;
    el.innerHTML = `
      <div class="relative flex flex-col items-start">
        <!-- SVG Cursor Arrow -->
        <svg class="w-5 h-5 drop-shadow-md" viewBox="0 0 24 24" fill="${agent.color}" stroke="#FFFFFF" stroke-width="1.5">
          <path d="M5.5 3.21V20.8c0 .45.54.67.85.35l4.86-4.86a.5.5 0 0 1 .35-.15h6.87c.45 0 .67-.54.35-.85L5.85 2.85a.5.5 0 0 0-.35-.14v.5z"/>
        </svg>
        <!-- Pill Label Badge -->
        <div class="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold tracking-wider shadow-lg flex items-center gap-1 -mt-1 ml-3"
             style="background-color: ${agent.color}; color: ${agent.text}; border: 1px solid rgba(255,255,255,0.4);">
          <span>${agent.icon}</span>
          <span>${agent.name}</span>
        </div>
      </div>
    `;
    overlay.appendChild(el);
    return {
      el,
      agent,
      x: window.innerWidth * (0.2 + (i % 3) * 0.3),
      y: window.innerHeight * (0.3 + Math.floor(i / 3) * 0.3),
      tx: 0,
      ty: 0
    };
  });

  const statusText = document.getElementById('builder-status-text');
  const progressNum = document.getElementById('builder-progress-num');
  const activeTask = document.getElementById('builder-active-task');
  const selectionBox = document.getElementById('builder-selection-box');
  const skipBtn = document.getElementById('skip-builder-btn');

  let isComplete = false;
  let animId = null;

  // Lock user scroll during the simulation
  const prevOverflow = document.documentElement.style.overflow;
  document.documentElement.style.overflow = 'hidden';

  // Section construct task descriptions
  const taskDescriptions = {
    'home': 'Constructing Hero Display & Particle Stipple Pipeline',
    'about': 'Assembling Spatial Viewport & Architectural Media',
    'experience': 'Synchronizing Dual Tickers & Engineering Milestones',
    'projects': 'Mounting OGL WebGL Curved Carousel & Shaders',
    'landing-pages': 'Rendering 3D Perspective Works Reel & Mesh',
    'services': 'Structuring Responsive Accordions & Design Tokens',
    'contact': 'Deploying Communication Endpoints & Monochrome Footer'
  };

  // Skip handler
  function finishIntro() {
    if (isComplete) return;
    isComplete = true;
    if (animId) cancelAnimationFrame(animId);

    // Smooth return to top
    window.scrollTo({ top: 0, behavior: 'smooth' });

    // Fade out overlay
    overlay.style.transition = 'opacity 0.6s ease-out';
    overlay.style.opacity = '0';
    setTimeout(() => {
      document.documentElement.style.overflow = prevOverflow;
      overlay.remove();
    }, 650);
  }

  skipBtn.addEventListener('click', finishIntro);

  // Position cursors with organic lerping
  function updateCursorTargets(secRect, time) {
    cursorElements.forEach((c, idx) => {
      // Swarm around section center with gentle organic offsets
      const angle = (time * 0.002) + (idx * (Math.PI * 2 / cursorElements.length));
      const radX = Math.min(window.innerWidth * 0.35, 140 + (idx % 2) * 80);
      const radY = 60 + ((idx + 1) % 3) * 35;

      const centerX = window.innerWidth * 0.5;
      const centerY = Math.max(120, Math.min(window.innerHeight - 120, secRect.top + secRect.height * 0.45));

      c.tx = centerX + Math.cos(angle) * radX;
      c.ty = centerY + Math.sin(angle * 1.5) * radY;

      // Smooth lerp
      c.x += (c.tx - c.x) * 0.14;
      c.y += (c.ty - c.y) * 0.14;

      c.el.style.transform = `translate3d(${c.x.toFixed(1)}px, ${c.y.toFixed(1)}px, 0)`;
    });
  }

  // Orchestrate the sequential section-by-section construction
  async function runSimulation() {
    // Wait brief moment for initial render
    await new Promise(r => setTimeout(r, 400));
    if (isComplete) return;

    const totalSteps = sections.length;

    for (let i = 0; i < sections.length; i++) {
      if (isComplete) return;
      const sec = sections[i];
      const secId = sec.id;
      const pct = Math.round(((i + 1) / totalSteps) * 100);

      if (progressNum) progressNum.textContent = `${pct}%`;
      if (activeTask) activeTask.textContent = taskDescriptions[secId] || `Constructing ${secId}`;

      // Smoothly scroll to the section
      const targetY = sec.getBoundingClientRect().top + window.scrollY - 80;
      window.scrollTo({ top: Math.max(0, targetY), behavior: 'smooth' });

      // Highlight section with selection box
      const rect = sec.getBoundingClientRect();
      if (selectionBox) {
        selectionBox.style.opacity = '1';
        selectionBox.style.top = `${Math.max(10, rect.top)}px`;
        selectionBox.style.left = `${Math.max(16, rect.left)}px`;
        selectionBox.style.width = `${Math.min(window.innerWidth - 32, rect.width)}px`;
        selectionBox.style.height = `${Math.min(window.innerHeight - 80, rect.height)}px`;
      }

      // Spend ~1.2s at this section simulating active build
      await new Promise(r => setTimeout(r, 1200));
    }

    if (isComplete) return;

    // Reached footer / completion state
    if (selectionBox) selectionBox.style.opacity = '0';
    if (statusText) statusText.textContent = 'BUILD COMPLETE:';
    if (progressNum) progressNum.textContent = '100%';
    if (activeTask) activeTask.innerHTML = '<span class="text-emerald-400 font-bold">✓ CONSTRUCTION COMPLETE — RETURNING TO HERO</span>';

    // Brief celebratory pause at the footer
    await new Promise(r => setTimeout(r, 900));
    if (isComplete) return;

    // Smoothly return viewport to hero
    window.scrollTo({ top: 0, behavior: 'smooth' });
    await new Promise(r => setTimeout(r, 1000));

    finishIntro();
  }

  // Animation frame loop for cursor motion
  function loop(time) {
    if (!isComplete) {
      // Find current section in view
      let activeSec = sections[0];
      for (const s of sections) {
        const r = s.getBoundingClientRect();
        if (r.top <= window.innerHeight * 0.5 && r.bottom >= 0) {
          activeSec = s;
        }
      }
      updateCursorTargets(activeSec.getBoundingClientRect(), time);
      animId = requestAnimationFrame(loop);
    }
  }

  animId = requestAnimationFrame(loop);
  runSimulation();
})();
