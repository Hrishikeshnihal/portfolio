/**
 * WorksWheel - 3D Vertical Drum & Ring Portfolio Index Component
 * Vanilla JavaScript Implementation of the WorksWheel React Component
 */

const CARD_H = 0.56; // front card height, of the stage
const CARD_MAX_W = 0.48; // ... but never wider than this much of the stage
const CARD_RATIO = 1.45; // card width / height
const STEP = 40; // degrees between cards on the drum
const DRUM = 2.05; // drum radius, in card heights - and everything below likewise
const LENS = 2.7; // perspective distance
const RING_R = 1.14; // ring radius
const BOW = 1.82;
const TITLE = 0.088; // ring label and front-card title
const INDEX = 0.032; // the index down the right-hand side
const CULL = 1.6;

const WHEEL_UNITS = 240;
const DRAG_UNITS = 240;
const SETTLE = 140;
const EASE = 0.14;

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const lerp = (a, b, t) => a + (b - a) * t;
const rad = (deg) => (deg * Math.PI) / 180;
const bowAt = (drumDeg, bow) => -bow * (1 - Math.cos(rad(drumDeg)));

function place(ringDeg, drumDeg, ringR, drumR, bow, m) {
  return (
    `translateX(${m * bowAt(drumDeg, bow)}px)` +
    ` rotateZ(${(1 - m) * ringDeg}deg) translateY(${-(1 - m) * ringR}px)` +
    ` rotateX(${m * drumDeg}deg) translateZ(${m * drumR}px)`
  );
}

export const DEFAULT_WORKS = [
  {
    title: "Nothing Link",
    subtitle: "Systems Engineering · Android / Windows",
    description: "Wireless smartphone-to-PC integration system connecting Android devices with Windows desktops via a native WPF control app, Android companion app, ADB/Scrcpy, Shizuku, H.265 video streaming, and a WebRTC tunnel.",
    image: "assets/projects/nothing-link.png",
    src: "assets/projects/nothing-link.png",
    link: "https://github.com/Hrishikeshnihal/Nothing-Link",
    stats: "Wireless & USB Mirroring • H.265 Streaming • Screen-Off Mode • Remote Hotspot",
    tools: ["Kotlin", "Jetpack Compose", "C#", "WPF", "PowerShell", "Node.js", "ADB", "Scrcpy", "Shizuku", "Firebase", "WebRTC"],
    deliverables: ["Windows desktop control interface", "Android companion application", "WebRTC & local network connectivity"]
  },
  {
    title: "Prompt-Ease AI",
    subtitle: "AI-Powered Application Development",
    description: "An AI application-generation project designed to turn prompts into application interfaces and development workflows by combining local AI models with cloud-based AI services.",
    image: "assets/projects/prompt-ease-ai.png",
    src: "assets/projects/prompt-ease-ai.png",
    stats: "Hybrid Local + Cloud AI • Ollama & Qwen + Gemini & Groq",
    tools: ["Next.js", "Vite", "Firebase Auth", "Cloudinary", "Ollama", "Qwen", "Gemini", "Groq"],
    deliverables: ["Prompt-to-interface generator", "Local LLM + cloud AI pipeline", "Auth & media management"]
  },
  {
    title: "Hostel Management",
    subtitle: "Mobile Development · Backend & Database",
    description: "Cross-platform hostel management application simplifying resident administration, room allocation, and attendance tracking using Provider state, Cloud Firestore sync, local JSON offline fallback, and GLSL fragment shaders.",
    image: "assets/projects/hostel-management.png",
    src: "assets/projects/hostel-management.png",
    link: "https://github.com/Hrishikeshnihal/hostel-management",
    stats: "Cloud Firestore Sync • Local JSON Fallback • GLSL Shader UI",
    tools: ["Flutter", "Dart", "Firebase Firestore", "Provider", "GLSL"],
    deliverables: ["Searchable student directory", "Room allocation & attendance calendar", "Occupancy overview dashboard"]
  },
  {
    title: "Safeway",
    subtitle: "Web Application · Reporting Infrastructure",
    description: "A road-hazard reporting web application built around structured hazard reporting infrastructure and an administrative dashboard using Firebase and Cloud Firestore.",
    image: "assets/projects/safeway.png",
    src: "assets/projects/safeway.png",
    stats: "Road-Hazard Reporting • Administrative Dashboard",
    tools: ["Firebase", "Cloud Firestore", "Web Application", "Admin Interface"],
    deliverables: ["Hazard submission infrastructure", "Firestore database schema", "Administrative triage dashboard"]
  },
  {
    title: "Reddit Clone (DSA)",
    subtitle: "Computer Science · Data Structures in C++",
    description: "An educational Reddit-inspired application implementing core social-platform functionality—posts, comments, and search—through explicit data structures and algorithms in C++.",
    image: "assets/projects/reddit-clone-dsa.png",
    src: "assets/projects/reddit-clone-dsa.png",
    stats: "C++ Implementation • Posts, Comments & Algorithmic Search",
    tools: ["C++", "Data Structures", "Algorithms", "Search"],
    deliverables: ["Post & comment data structures", "Search operations", "Educational DSA architecture"]
  },
  {
    title: "Pinfold PR #101",
    subtitle: "Open Source Contribution · Merged",
    description: "Merged pull request on Tektrix/Pinfold addressing tab movement restrictions involving locked groups, implementing storage safeguards, and adding regression tests using the Node.js test runner.",
    image: "assets/projects/pinfold-pr-101.png",
    src: "assets/projects/pinfold-pr-101.png",
    link: "https://github.com/Tektrix/pinfold/pull/101",
    stats: "Status: Merged on GitHub • Tektrix/pinfold#101",
    tools: ["Open Source", "JavaScript", "Node.js Test Runner", "Storage Logic"],
    deliverables: ["Locked-group tab movement fix", "Storage safeguards", "Regression tests"]
  }
];

export function initWorksWheel(container, options = {}) {
  if (!container) return null;

  const items = options.items || DEFAULT_WORKS;
  const label = options.label || "Works '26";
  const action = options.action !== undefined ? options.action : "View";
  const onSelect = options.onSelect || null;

  const count = items.length;
  const last = Math.max(count - 1, 0);

  let turn = 0;
  let target = 0;
  let active = 0;
  let stage = { w: container.clientWidth || 800, h: container.clientHeight || 600 };
  let reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Build DOM Structure
  container.innerHTML = "";
  container.classList.add("relative", "w-full", "h-full", "overflow-hidden", "select-none");

  const section = document.createElement("section");
  section.setAttribute("aria-label", label);
  section.className = "relative w-full h-full min-h-[24rem] overflow-hidden select-none bg-transparent text-neutral-900";

  // Stage (perspective container)
  const stageEl = document.createElement("div");
  stageEl.tabIndex = 0;
  stageEl.role = "listbox";
  stageEl.setAttribute("aria-label", label);
  stageEl.className = "absolute inset-0 cursor-grab touch-pan-x outline-none focus-visible:outline-2 focus-visible:outline-neutral-900 focus-visible:-outline-offset-4 active:cursor-grabbing";

  // Wheel (preserve-3d anchor)
  const wheelEl = document.createElement("div");
  wheelEl.className = "absolute top-1/2 left-1/2 pointer-events-none";
  wheelEl.style.transformStyle = "preserve-3d";

  // Cards
  const cardRefs = [];
  items.forEach((item, i) => {
    const card = document.createElement("div");
    card.id = `works-wheel-${i}`;
    card.role = "option";
    card.setAttribute("aria-selected", i === 0 ? "true" : "false");
    card.className = "group absolute cursor-pointer pointer-events-auto [backface-visibility:hidden]";
    card.style.transformStyle = "preserve-3d";
    card.style.willChange = "transform, opacity";

    const face = document.createElement("div");
    face.className = "relative block w-full h-full overflow-hidden rounded-2xl bg-white border border-neutral-300/80 shadow-[0_20px_45px_-15px_rgba(0,0,0,0.12),0_4px_12px_rgba(0,0,0,0.06)] transition-all duration-300 hover:shadow-[0_28px_50px_-10px_rgba(0,0,0,0.22)] hover:border-neutral-500";
    face.style.willChange = "transform";
    face.style.transformOrigin = "center center";

    const img = document.createElement("img");
    img.src = item.image;
    img.alt = item.title;
    img.draggable = false;
    img.className = "w-full h-full object-cover select-none pointer-events-none";
    img.loading = "eager";

    face.appendChild(img);

    // Subtle gradient overlay for card readability
    const gradientOverlay = document.createElement("div");
    gradientOverlay.className = "pointer-events-none absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent";
    face.appendChild(gradientOverlay);

    // Bottom subtle info badge on card
    const cardInfo = document.createElement("div");
    cardInfo.className = "pointer-events-none absolute left-4 bottom-4 right-4 flex items-center justify-end";
    cardInfo.innerHTML = `
      <button type="button" class="works-view-btn pointer-events-auto bg-white/95 text-neutral-900 text-[11px] font-bold px-3 py-1 rounded-full uppercase tracking-wider shadow-md flex items-center gap-1 hover:bg-black hover:text-white group-hover:scale-105 transition-all cursor-pointer">
        ${action} ↗
      </button>
    `;
    const viewBtn = cardInfo.querySelector(".works-view-btn");
    viewBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      to(i + 1);
      if (onSelect) {
        onSelect(i, item);
      } else if (window.openProjectModal) {
        window.openProjectModal(item);
      }
    });
    face.appendChild(cardInfo);

    card.appendChild(face);

    // Click on card
    card.addEventListener("click", (e) => {
      if (dragDelta > 6) return; // Ignore drag clicks
      if (active === i) {
        if (onSelect) {
          onSelect(i, item);
        } else if (window.openProjectModal) {
          window.openProjectModal(item);
        } else if (item.link && item.link.startsWith("http")) {
          window.open(item.link, "_blank");
        }
      } else {
        to(i + 1);
      }
    });

    wheelEl.appendChild(card);
    cardRefs.push(card);
  });

  stageEl.appendChild(wheelEl);
  section.appendChild(stageEl);

  // Center ring label ("Works '26" or "Landing Pages")
  const labelEl = document.createElement("div");
  labelEl.className = "pointer-events-none absolute inset-0 grid place-items-center tracking-tight font-black uppercase text-center text-neutral-900 select-none z-10 transition-opacity duration-300";
  labelEl.textContent = label;
  section.appendChild(labelEl);

  // Front-card title
  const titleEl = document.createElement("div");
  titleEl.className = "pointer-events-none absolute top-1/2 left-[5%] md:left-[7%] -translate-y-1/2 tracking-tight font-black uppercase text-neutral-900 opacity-0 select-none z-10 max-w-[42%] leading-[1.05]";
  titleEl.textContent = items[0] ? items[0].title : "";
  section.appendChild(titleEl);

  // Side Index List
  const indexList = document.createElement("ol");
  indexList.className = "text-neutral-500 absolute top-[7%] right-[3%] text-right leading-[1.75] z-20 space-y-0.5 select-none font-mono";
  const indexButtons = [];

  items.forEach((item, i) => {
    const li = document.createElement("li");
    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = item.title;
    btn.className = "cursor-pointer transition-all duration-200 text-[11px] md:text-xs tracking-wider outline-none text-neutral-400 hover:text-neutral-900 block ml-auto";
    if (i === 0) {
      btn.className = "cursor-pointer transition-all duration-200 text-[11px] md:text-xs tracking-wider outline-none text-neutral-900 font-bold block ml-auto underline decoration-2 underline-offset-4";
    }
    btn.addEventListener("click", () => {
      to(i + 1);
    });
    li.appendChild(btn);
    indexList.appendChild(li);
    indexButtons.push(btn);
  });
  section.appendChild(indexList);

  // Bottom helper pill
  const hintPill = document.createElement("div");
  hintPill.className = "pointer-events-none absolute bottom-5 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/90 border border-neutral-200 shadow-sm backdrop-blur-md text-[10px] md:text-[11px] font-mono text-neutral-600 uppercase tracking-wider";
  hintPill.innerHTML = `
    <svg class="w-3 h-3 text-neutral-500 animate-bounce" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
      <path d="M19 14l-7 7m0 0l-7-7m7 7V3" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>
    <span>SCROLL OR DRAG DRUM TO CYCLE</span>
  `;
  section.appendChild(hintPill);

  container.appendChild(section);

  // Geometry computation
  let currentMetrics = calculateMetrics();

  function calculateMetrics() {
    const w = stage.w || 800;
    const h = stage.h || 600;
    const cardW = Math.min(h * CARD_H * CARD_RATIO, w * CARD_MAX_W);
    const cardH = cardW / CARD_RATIO;
    const drumR = cardH * DRUM;
    const ringR = cardH * RING_R;
    const ringScale = count
      ? clamp((((2 * Math.PI * ringR) / count) * 0.82) / (cardW || 1), 0.16, 1)
      : 1;

    return {
      cardW,
      cardH,
      ringR,
      ringScale,
      drumR,
      bow: cardH * BOW,
      depth: cardH * LENS,
      title: Math.max(22, cardH * TITLE),
      index: Math.max(10, cardH * INDEX),
    };
  }

  function applyMetrics() {
    currentMetrics = calculateMetrics();
    stageEl.style.perspective = `${currentMetrics.depth}px`;

    cardRefs.forEach((card) => {
      card.style.width = `${currentMetrics.cardW}px`;
      card.style.height = `${currentMetrics.cardH}px`;
      card.style.marginLeft = `${-currentMetrics.cardW / 2}px`;
      card.style.marginTop = `${-currentMetrics.cardH / 2}px`;
    });

    labelEl.style.fontSize = `${currentMetrics.title}px`;
    titleEl.style.fontSize = `${currentMetrics.title * 0.9}px`;
  }

  applyMetrics();

  // ResizeObserver
  const ro = new ResizeObserver(() => {
    stage = { w: stageEl.clientWidth, h: stageEl.clientHeight };
    applyMetrics();
  });
  ro.observe(stageEl);

  // Target steering
  function to(next) {
    target = clamp(next, 0, last + 1);
  }

  // Wheel interaction
  let settlingTimer = null;
  const onWheel = (event) => {
    const delta = event.deltaY;
    if (delta === 0) return;

    const canScrollDown = delta > 0 && target < last + 0.98;
    const canScrollUp = delta < 0 && target > 0.02;

    if (canScrollDown || canScrollUp) {
      event.preventDefault();
      event.stopPropagation();
      const next = target + delta / WHEEL_UNITS;
      to(next);
      clearTimeout(settlingTimer);
      settlingTimer = setTimeout(() => {
        to(Math.round(target));
      }, SETTLE);
    }
  };
  stageEl.addEventListener("wheel", onWheel, { passive: false });

  // Pointer drag interaction
  let isPointerDown = false;
  let dragStartY = 0;
  let dragDelta = 0;

  stageEl.addEventListener("pointerdown", (event) => {
    if (event.target.closest("button")) return;
    isPointerDown = true;
    dragStartY = event.clientY;
    dragDelta = 0;
  });

  stageEl.addEventListener("pointermove", (event) => {
    if (!isPointerDown) return;
    const diff = dragStartY - event.clientY;
    dragDelta += Math.abs(diff);
    if (dragDelta > 4) {
      try {
        if (!stageEl.hasPointerCapture(event.pointerId)) {
          stageEl.setPointerCapture(event.pointerId);
        }
      } catch (_) {}
    }
    to(target + diff / DRAG_UNITS);
    dragStartY = event.clientY;
  });

  const endDrag = (event) => {
    if (!isPointerDown) return;
    isPointerDown = false;
    try {
      stageEl.releasePointerCapture(event.pointerId);
    } catch (_) {}
    if (target > 1) {
      to(Math.round(target));
    }
  };

  stageEl.addEventListener("pointerup", endDrag);
  stageEl.addEventListener("pointercancel", endDrag);

  // Keyboard navigation
  stageEl.addEventListener("keydown", (event) => {
    if (event.key === "ArrowDown" || event.key === "ArrowRight") {
      event.preventDefault();
      to(Math.round(target) + 1);
    } else if (event.key === "ArrowUp" || event.key === "ArrowLeft") {
      event.preventDefault();
      to(Math.round(target) - 1);
    }
  });

  // UI Active State Update
  function updateActiveUI(near) {
    stageEl.setAttribute("aria-activedescendant", `works-wheel-${near}`);
    cardRefs.forEach((card, idx) => {
      card.setAttribute("aria-selected", idx === near ? "true" : "false");
    });

    indexButtons.forEach((btn, idx) => {
      if (idx === near) {
        btn.className = "cursor-pointer transition-all duration-200 text-[11px] md:text-xs tracking-wider outline-none text-neutral-900 font-bold block ml-auto scale-105 underline decoration-2 underline-offset-4";
      } else {
        btn.className = "cursor-pointer transition-all duration-200 text-[11px] md:text-xs tracking-wider outline-none text-neutral-400 hover:text-neutral-900 block ml-auto";
      }
    });

    const counter = document.getElementById("works-wheel-counter");
    if (counter) {
      counter.textContent = `${String(near + 1).padStart(2, "0")} / ${String(count).padStart(2, "0")}`;
    }

    if (items[near]) {
      titleEl.textContent = items[near].title;
    }
  }

  // Animation Loop (Single rAF pass writing direct DOM transforms)
  let frameId = 0;
  let isRunning = true;
  let isWheelVisible = true;

  const draw = () => {
    if (!isRunning || !isWheelVisible) {
      frameId = 0;
      return;
    }
    frameId = requestAnimationFrame(draw);

    const gap = target - turn;
    if (Math.abs(gap) < 0.0005) {
      turn = target;
    } else {
      turn += gap * (reduced ? 1 : EASE);
    }

    const t = turn;
    const m = clamp(t, 0, 1);
    const pos = Math.max(0, t - 1);

    const { ringR, ringScale, drumR, bow } = currentMetrics;

    if (wheelEl) {
      wheelEl.style.transform = `translateZ(${-m * drumR}px)`;
    }

    for (let i = 0; i < count; i++) {
      const d = i - pos;
      const drumDeg = d * STEP;
      const card = cardRefs[i];
      if (card) {
        card.style.transform = place(
          d * (360 / count),
          drumDeg,
          ringR,
          drumR,
          bow,
          m
        );
        card.style.opacity = m > 0.5 && Math.abs(d) > CULL ? "0" : "1";
        card.style.zIndex = String(Math.round(100 - Math.abs(d) * 2));
      }
      const face = card ? card.firstElementChild : null;
      if (face) {
        face.style.transform = `scale(${lerp(ringScale, 1, m)})`;
      }
    }

    if (labelEl) labelEl.style.opacity = String(1 - m);
    if (titleEl) titleEl.style.opacity = String(m);

    const near = clamp(Math.round(pos), 0, last);
    if (near !== active) {
      active = near;
      updateActiveUI(near);
    }
  };

  frameId = requestAnimationFrame(draw);

  // Pause 3D drum rAF loop when scrolled out of view
  let wheelObserver = null;
  if ("IntersectionObserver" in window) {
    wheelObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        isWheelVisible = entry.isIntersecting;
        if (isWheelVisible && isRunning && !frameId) {
          frameId = requestAnimationFrame(draw);
        }
      });
    }, { threshold: 0.05 });
    wheelObserver.observe(container);
  }

  return {
    to,
    next: () => to(Math.min(last + 1, Math.round(target) + 1)),
    prev: () => to(Math.max(0, Math.round(target) - 1)),
    getActive: () => active,
    destroy: () => {
      isRunning = false;
      cancelAnimationFrame(frameId);
      ro.disconnect();
      if (wheelObserver) wheelObserver.disconnect();
      stageEl.removeEventListener("wheel", onWheel);
      clearTimeout(settlingTimer);
    }
  };
}
