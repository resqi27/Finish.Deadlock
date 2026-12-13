const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => [...root.querySelectorAll(s)];

/* ==========================================================================
   1. SYNTHESIZED UI MICRO-SFX (WEB AUDIO API — SUARA KLIK, SWITCH, SAFE, UNSAFE)
   ========================================================================== */
let sfxEnabled = true;
let audioCtx = null;

function playSFX(kind = 'click') {
  if (!sfxEnabled) return;
  try {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;
    if (!audioCtx) audioCtx = new AudioContextClass();
    if (audioCtx.state === 'suspended') audioCtx.resume();

    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);

    if (kind === 'switch') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(420, now);
      osc.frequency.exponentialRampToValueAtTime(680, now + 0.08);
      gain.gain.setValueAtTime(0.045, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      osc.start(now);
      osc.stop(now + 0.09);
    } else if (kind === 'safe') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(523.25, now);
      osc.frequency.setValueAtTime(659.25, now + 0.08);
      osc.frequency.setValueAtTime(783.99, now + 0.16);
      gain.gain.setValueAtTime(0.065, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
      osc.start(now);
      osc.stop(now + 0.33);
    } else if (kind === 'unsafe') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(240, now);
      osc.frequency.linearRampToValueAtTime(155, now + 0.24);
      gain.gain.setValueAtTime(0.055, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      osc.start(now);
      osc.stop(now + 0.29);
    } else {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(560, now);
      gain.gain.setValueAtTime(0.028, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
      osc.start(now);
      osc.stop(now + 0.05);
    }
  } catch (_) {}
}

(() => {
  const sBtn = $('#sound-toggle');
  if (!sBtn) return;
  sBtn.addEventListener('click', () => {
    sfxEnabled = !sfxEnabled;
    sBtn.setAttribute('aria-pressed', String(sfxEnabled));
    $('#sound-icon').textContent = sfxEnabled ? '🔊' : '🔇';
    $('#sound-label').textContent = sfxEnabled ? 'SFX On' : 'SFX Off';
    if (sfxEnabled) playSFX('click');
  });
})();

/* ==========================================================================
   2. THEME MANAGEMENT (LIGHT & DARK SWITCHER + 4 ACCENT COLOR THEMES)
   ========================================================================== */
function logKernel(tag, message, isWarn = false) {
  const feed = $('#kernel-log-feed');
  if (!feed) return;
  const now = new Date();
  const ts = now.toTimeString().slice(0, 8);
  const line = document.createElement('div');
  line.className = 'term-line';
  line.innerHTML = `
    <span class="term-time">[${ts}]</span>
    <span class="term-tag">${tag}</span>
    <span class="term-msg ${isWarn ? 'warn' : ''}">${message}</span>
  `;
  feed.prepend(line);
  while (feed.children.length > 18) feed.lastElementChild.remove();
}

(() => {
  const button = $('#theme-toggle');
  const lightBtn = $('#mode-light-btn');
  const darkBtn = $('#mode-dark-btn');
  const label = button ? $('.theme-label', button) : null;
  const icon = button ? $('.theme-icon', button) : null;
  const metaTheme = $('meta[name="theme-color"]');

  const setTheme = (dark, announce = false) => {
    document.body.classList.toggle('dark-mode', dark);
    if (button) button.setAttribute('aria-pressed', String(dark));
    if (lightBtn) lightBtn.classList.toggle('active', !dark);
    if (darkBtn) darkBtn.classList.toggle('active', dark);
    if (label) label.textContent = dark ? 'Terang' : 'Gelap';
    if (icon) icon.textContent = dark ? '☀' : '☾';
    if (metaTheme) metaTheme.setAttribute('content', dark ? '#050b09' : '#e4ede8');
    try { localStorage.setItem('deadlockos-theme', dark ? 'dark' : 'light'); } catch (_) {}
    if (announce) {
      logKernel('UI::THEME', `Mode tampilan diubah ke ${dark ? 'GELAP (Obsidian Dark)' : 'TERANG (Studio Light)'}.`);
    }
  };

  let saved = 'light';
  try { saved = localStorage.getItem('deadlockos-theme') || 'light'; } catch (_) {}
  setTheme(saved === 'dark', false);

  if (button) {
    button.addEventListener('click', e => {
      playSFX('click');
      const nextDark = !document.body.classList.contains('dark-mode');
      spawnMenuClickBurst(e, button, nextDark ? 'MODE::DARK' : 'MODE::LIGHT');
      setTheme(nextDark, true);
    });
  }
  if (lightBtn) {
    lightBtn.addEventListener('click', e => {
      playSFX('click');
      spawnMenuClickBurst(e, lightBtn, 'MODE::LIGHT');
      setTheme(false, true);
    });
  }
  if (darkBtn) {
    darkBtn.addEventListener('click', e => {
      playSFX('click');
      spawnMenuClickBurst(e, darkBtn, 'MODE::DARK');
      setTheme(true, true);
    });
  }

  const accentDots = $$('.accent-dot');
  const setAccent = (accentName, announce = false) => {
    const valid = ['emerald', 'cyan', 'violet', 'amber'].includes(accentName) ? accentName : 'emerald';
    document.body.setAttribute('data-accent', valid);
    accentDots.forEach(d => d.classList.toggle('active', d.dataset.accent === valid));
    try { localStorage.setItem('deadlockos-accent', valid); } catch (_) {}
    if (announce) {
      logKernel('UI::ACCENT', `Warna aksen kernel diganti ke ${valid.toUpperCase()}.`);
    }
  };

  let savedAccent = 'emerald';
  try { savedAccent = localStorage.getItem('deadlockos-accent') || 'emerald'; } catch (_) {}
  setAccent(savedAccent, false);

  accentDots.forEach(dot => {
    dot.addEventListener('click', e => {
      playSFX('click');
      spawnMenuClickBurst(e, dot, `COLOR::${dot.dataset.accent.toUpperCase()}`);
      setAccent(dot.dataset.accent, true);
    });
  });
})();

/* ==========================================================================
   3. LIVE OS TELEMETRY (CLOCK, CPU HEARTBEAT WAVEFORM & HOME IMAGE SHOWCASE)
   ========================================================================== */
(() => {
  const clockEl = $('#sys-clock');
  const cpuText = $('#cpu-load-text');
  const bars = $$('#wave-bars span');

  function tickOS() {
    const now = new Date();
    if (clockEl) clockEl.textContent = now.toTimeString().slice(0, 8);
    if (bars.length) {
      let sum = 0;
      bars.forEach(b => {
        const val = 18 + Math.floor(Math.random() * 76);
        sum += val;
        b.style.height = `${val}%`;
      });
      if (cpuText) cpuText.textContent = `${Math.round(sum / bars.length)}%`;
    }
  }
  tickOS();
  setInterval(tickOS, 1100);

  logKernel('SYS::BOOT', 'DeadlockOS v2.4 Kernel Workbench siap dijalankan.');
  logKernel('SFX::AUDIO', 'Efek suara interaktif aktif (bisa diatur lewat tombol SFX On/Off).');

  const clearBtn = $('#clear-kernel-log');
  if (clearBtn) {
    clearBtn.addEventListener('click', () => {
      playSFX('click');
      $('#kernel-log-feed').innerHTML = '';
      logKernel('SYS::CLEAN', 'Log terminal dibersihkan.');
    });
  }

  let isResolved = false;
  const homeToggle = $('#home-toggle-sim');
  if (homeToggle) {
    homeToggle.addEventListener('click', e => {
      spawnMenuClickBurst(e, homeToggle, isResolved ? 'SIM::LOCK' : 'SIM::FREE');
      isResolved = !isResolved;
      const badge = $('#home-radar-badge');
      const frame = $('#home-img-frame');
      if (isResolved) {
        playSFX('safe');
        frame.classList.add('is-resolved');
        badge.className = 'radar-status safe';
        badge.textContent = '✓ SAFE SEQUENCE: P2 → P3 → P1 (BEBAS DEADLOCK)';
        homeToggle.textContent = 'Simulasikan Siklus ⟳';
        logKernel('MONITOR', 'Siklus diurai: Sistem berada pada kondisi SYSTEM SAFE.');
      } else {
        playSFX('unsafe');
        frame.classList.remove('is-resolved');
        badge.className = 'radar-status unsafe';
        badge.textContent = '🔒 CIRCULAR WAIT: P1 → R2 → P2 → R1 → P1';
        homeToggle.textContent = 'Urai Siklus ✓';
        logKernel('MONITOR', 'Peringatan: Terdeteksi siklus Circular Wait antara P1 dan P2!', true);
      }
    });
  }
})();

/* ==========================================================================
   4. MENU CLICK MICRO-BURSTS, VERTICAL RAIL GLIDER & APP WINDOW SWITCHER
   ========================================================================== */
function spawnMenuClickBurst(event, el, tagText = 'EXEC') {
  const layer = $('#click-fx-layer');
  if (!layer) return;

  let x = event && event.clientX;
  let y = event && event.clientY;
  if (!x || !y) {
    const rect = el ? el.getBoundingClientRect() : { left: window.innerWidth / 2, top: 80, width: 0, height: 0 };
    x = rect.left + rect.width / 2;
    y = rect.top + rect.height / 2;
  }

  const ring = document.createElement('span');
  ring.className = 'fx-ring';
  ring.style.left = `${x}px`;
  ring.style.top = `${y}px`;
  layer.appendChild(ring);

  if (tagText) {
    const tag = document.createElement('span');
    tag.className = 'fx-tag';
    tag.textContent = tagText;
    tag.style.left = `${x}px`;
    tag.style.top = `${y - 8}px`;
    layer.appendChild(tag);
    setTimeout(() => tag.remove(), 650);
  }

  const colors = ['#2ce68b', '#4dffaa', '#a78bfa', '#38bdf8', '#fbbf24'];
  for (let i = 0; i < 8; i++) {
    const spark = document.createElement('span');
    spark.className = 'fx-spark';
    const angle = (Math.PI * 2 * i) / 8 + (Math.random() * 0.35 - 0.17);
    const dist = 24 + Math.random() * 22;
    spark.style.left = `${x}px`;
    spark.style.top = `${y}px`;
    spark.style.setProperty('--tx', `${Math.cos(angle) * dist}px`);
    spark.style.setProperty('--ty', `${Math.sin(angle) * dist}px`);
    spark.style.setProperty('--spark-color', colors[i % colors.length]);
    layer.appendChild(spark);
    setTimeout(() => spark.remove(), 580);
  }
  setTimeout(() => ring.remove(), 520);
}

const appOrder = ['home', 'rag', 'banker', 'learn'];
const appMeta = {
  home: { pid: 'PID 101', breadcrumb: 'command-center.sys', title: 'Membuka Command Center...', tele: 'STATE: MONITOR' },
  rag: { pid: 'PID 205', breadcrumb: 'rag-graph-studio.app', title: 'Memuat RAG Graph Studio...', tele: 'ENGINE: RAG' },
  banker: { pid: 'PID 309', breadcrumb: 'banker-safety.app', title: 'Memuat Banker Safety Engine...', tele: 'ENGINE: BANKER' },
  learn: { pid: 'PID 412', breadcrumb: 'knowledge-quiz.doc', title: 'Membuka Modul Teori & Quiz...', tele: 'MODE: STUDY' }
};

let currentView = 'home';
let switchTimer = null;
let toastTimer = null;

function updateRailGlider() {
  const nav = $('#top-nav');
  const glider = $('#nav-glider');
  const active = $('.rail-btn.active', nav);
  if (!nav || !glider || !active) return;

  const navRect = nav.getBoundingClientRect();
  const btnRect = active.getBoundingClientRect();
  if (btnRect.height === 0) return;

  const offsetTop = btnRect.top - navRect.top;
  glider.style.height = `${btnRect.height}px`;
  glider.style.transform = `translate3d(0, ${offsetTop}px, 0)`;
}

window.addEventListener('resize', updateRailGlider);
window.addEventListener('load', updateRailGlider);
requestAnimationFrame(updateRailGlider);

function setView(target, options = {}) {
  if (target === 'simulator') target = options.tab === 'banker' ? 'banker' : 'rag';
  if (!appOrder.includes(target)) return;

  $$('.nav-link').forEach(b => b.classList.toggle('active', b.dataset.view === target));
  $$('.dock-item').forEach(b => b.classList.toggle('active', b.dataset.view === target));
  updateRailGlider();

  const meta = appMeta[target];
  $('#active-module-title').textContent = meta.breadcrumb;
  $('#telemetry-text').textContent = meta.tele;

  if (target === currentView) return;

  playSFX('switch');
  logKernel('CTX::SWITCH', `Berpindah proses ke ${meta.breadcrumb} (${meta.pid})`);

  const prog = $('#route-progress');
  prog.classList.remove('is-running');
  void prog.offsetWidth;
  prog.classList.add('is-running');

  const toast = $('#os-switch-toast');
  clearTimeout(toastTimer);
  $('#os-toast-pid').textContent = `KERNEL::SWITCH [${meta.pid}]`;
  $('#os-toast-title').textContent = meta.title;
  toast.classList.remove('is-active');
  void toast.offsetWidth;
  toast.classList.add('is-active');
  toastTimer = setTimeout(() => toast.classList.remove('is-active'), 500);

  const oldEl = $(`#${currentView}-view`);
  const newEl = $(`#${target}-view`);
  currentView = target;

  clearTimeout(switchTimer);
  $$('.view').forEach(v => v.classList.remove('win-enter', 'win-leave'));
  if (oldEl) {
    oldEl.classList.remove('active');
    oldEl.classList.add('win-leave');
  }

  switchTimer = setTimeout(() => {
    $$('.view').forEach(v => v.classList.remove('active', 'win-leave'));
    if (newEl) newEl.classList.add('active', 'win-enter');
    $('#app-stage').scrollTo({ top: 0, behavior: 'smooth' });
  }, 135);
}

function bindViewTriggers(root = document) {
  $$('[data-view]', root).forEach(el => {
    if (el.dataset.bound === '1') return;
    el.dataset.bound = '1';
    el.addEventListener('click', e => {
      e.preventDefault();
      let dest = el.dataset.view;
      if (dest === 'simulator') dest = el.dataset.tab === 'banker' ? 'banker' : 'rag';

      spawnMenuClickBurst(e, el, `OPEN::${dest.toUpperCase()}`);
      setView(dest, { tab: el.dataset.tab });

      if (el.dataset.scroll) {
        setTimeout(() => selectLesson(el.dataset.scroll), 200);
      }
    });
  });
}
bindViewTriggers();

/* ==========================================================================
   5. UNIFIED FULL-SCREEN VERDICT MODAL (SHARED BY RAG & BANKER)
   ========================================================================== */
let currentModalRestoreHandler = null;

function showDecisionModal({ isSafe, source, kicker, title, description, restoreText, onRestore }) {
  playSFX(isSafe ? 'safe' : 'unsafe');
  const overlay = $('#banker-decision-overlay');
  if (!overlay) return;
  overlay.classList.toggle('is-unsafe', !isSafe);
  $('#decision-source-pill').textContent = source || 'KERNEL VERDICT';
  $('#decision-kicker').textContent = kicker;
  $('#decision-title').textContent = title;
  $('#decision-description').textContent = description;

  const restoreBtn = $('#decision-restore');
  restoreBtn.textContent = restoreText || 'Coba Skenario Lain';
  currentModalRestoreHandler = onRestore || null;

  overlay.classList.remove('is-visible');
  overlay.setAttribute('aria-hidden', 'false');
  void overlay.offsetWidth;
  overlay.classList.add('is-visible');
  $('#decision-dismiss').focus({ preventScroll: true });
}

function hideDecisionModal() {
  const overlay = $('#banker-decision-overlay');
  if (!overlay) return;
  overlay.classList.remove('is-visible');
  overlay.setAttribute('aria-hidden', 'true');
}

$('#decision-dismiss').addEventListener('click', () => { playSFX('click'); hideDecisionModal(); });
$('#decision-restore').addEventListener('click', () => {
  playSFX('click');
  if (typeof currentModalRestoreHandler === 'function') currentModalRestoreHandler();
  hideDecisionModal();
});
$('#banker-decision-overlay').addEventListener('click', e => {
  if (e.target.classList.contains('decision-backdrop')) hideDecisionModal();
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') hideDecisionModal();
});

/* ==========================================================================
   6. INTERACTIVE RAG GRAPH STUDIO (DRAG NODES + CUSTOM EDGE + RECOVERY)
   ========================================================================== */
const ragSvg = $('#rag-svg');
let ragTimers = [];
let ragCurrentStep = 0;
let ragBuilderMode = false;
let ragSelectedNodeId = null;
let ragDraggingNode = null;
let ragDragMoved = false;

let ragNodes = [];
let ragEdges = [];

function initRagGraphData(scenario) {
  const multi = scenario === 'multi';
  ragNodes = [
    { id: 'P1', x: 130, y: 100, kind: 'process', label: 'P1', sub: 'PROCESS 01', instances: 0 },
    { id: 'R1', x: 340, y: 95, kind: 'resource', label: 'R1', sub: multi ? 'CPU (2 INST)' : 'CPU (1 INST)', instances: multi ? 2 : 1 },
    { id: 'P2', x: 545, y: 100, kind: 'process', label: 'P2', sub: 'PROCESS 02', instances: 0 },
    { id: 'R2', x: 340, y: 270, kind: 'resource', label: 'R2', sub: 'PRINTER (1 INST)', instances: 1 }
  ];
  if (multi) {
    ragNodes.push({ id: 'P3', x: 545, y: 270, kind: 'process', label: 'P3', sub: 'PROCESS 03', instances: 0 });
  }

  if (scenario === 'deadlock') {
    ragEdges = [
      { from: 'R1', to: 'P1', type: 'allocation', step: 0 },
      { from: 'P2', to: 'R1', type: 'request', step: 1 },
      { from: 'R2', to: 'P2', type: 'allocation', step: 2 },
      { from: 'P1', to: 'R2', type: 'request', step: 3 }
    ];
  } else if (scenario === 'multi') {
    ragEdges = [
      { from: 'R1', to: 'P1', type: 'allocation', step: 0 },
      { from: 'R1', to: 'P3', type: 'allocation', step: 0 },
      { from: 'R2', to: 'P2', type: 'allocation', step: 1 },
      { from: 'P2', to: 'R1', type: 'request', step: 1 },
      { from: 'P1', to: 'R2', type: 'request', step: 2 }
    ];
  } else {
    ragEdges = [
      { from: 'R1', to: 'P1', type: 'allocation', step: 0 },
      { from: 'P2', to: 'R1', type: 'request', step: 1 },
      { from: 'R2', to: 'P2', type: 'allocation', step: 2 }
    ];
  }
}

function getRagScenario() {
  const checked = $('input[name="rag-scenario"]:checked');
  return checked ? checked.value : 'deadlock';
}

function getRagSteps(scenario) {
  if (scenario === 'deadlock') {
    return [
      ['Langkah 1/4: Resource R1 (1 instance) dialokasikan ke P1 (R1 → P1).', 1],
      ['Langkah 2/4: Proses P2 meminta R1 yang sedang dipegang P1 (P2 → R1).', 2],
      ['Langkah 3/4: Resource R2 (1 instance) dialokasikan ke P2 (R2 → P2).', 3],
      ['Langkah 4/4: P1 meminta R2 (P1 → R2)! Siklus tertutup terbentuk → SYSTEM UNSAFE!', 4]
    ];
  }
  if (scenario === 'multi') {
    return [
      ['Langkah 1/4: R1 punya 2 instance — dipegang oleh P1 dan P3.', 1],
      ['Langkah 2/4: P2 memegang R2 sambil meminta R1 (P2 → R1).', 2],
      ['Langkah 3/4: P1 meminta R2 (P1 → R2). Terbentuk siklus P1 → R2 → P2 → R1 → P1!', 3],
      ['Langkah 4/4: P3 bebas selesai & melepas 1 instance R1 untuk P2 → Siklus terurai (SYSTEM SAFE)!', 4]
    ];
  }
  return [
    ['Langkah 1/3: Resource R1 dialokasikan ke P1 (R1 → P1).', 1],
    ['Langkah 2/3: P2 meminta R1 dan menunggu P1 selesai (P2 → R1).', 2],
    ['Langkah 3/3: R2 dipegang P2, namun P1 TIDAK meminta R2. Sistem bebas siklus (SYSTEM SAFE)!', 3]
  ];
}

function computeEdgePath(n1, n2) {
  const dx = n2.x - n1.x;
  const dy = n2.y - n1.y;
  const dist = Math.hypot(dx, dy) || 1;
  const ux = dx / dist;
  const uy = dy / dist;

  const r1 = n1.kind === 'process' ? 36 : 38;
  const r2 = n2.kind === 'process' ? 38 : 40;

  const sx = n1.x + ux * r1;
  const sy = n1.y + uy * r1;
  const ex = n2.x - ux * r2;
  const ey = n2.y - uy * r2;

  const hasReverse = ragEdges.some(e => e.from === n2.id && e.to === n1.id);
  if (hasReverse) {
    const mx = (sx + ex) / 2 - uy * 26;
    const my = (sy + ey) / 2 + ux * 26;
    return `M ${sx.toFixed(1)} ${sy.toFixed(1)} Q ${mx.toFixed(1)} ${my.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`;
  }
  return `M ${sx.toFixed(1)} ${sy.toFixed(1)} L ${ex.toFixed(1)} ${ey.toFixed(1)}`;
}

function analyzeCurrentRagGraph(visibleEdges) {
  const adj = {};
  ragNodes.forEach(n => { adj[n.id] = []; });
  visibleEdges.forEach(e => { if (adj[e.from]) adj[e.from].push(e.to); });

  const state = {};
  const cycleNodes = new Set();

  function dfs(u, stack) {
    state[u] = 1;
    stack.push(u);
    for (const v of adj[u] || []) {
      if (state[v] === 1) {
        const idx = stack.indexOf(v);
        for (let k = idx; k < stack.length; k++) cycleNodes.add(stack[k]);
      } else if (!state[v]) {
        dfs(v, stack);
      }
    }
    stack.pop();
    state[u] = 2;
  }
  ragNodes.forEach(n => { if (!state[n.id]) dfs(n.id, []); });

  const avail = {};
  ragNodes.filter(n => n.kind === 'resource').forEach(r => {
    const allocatedCount = visibleEdges.filter(e => e.from === r.id && e.type === 'allocation').length;
    avail[r.id] = Math.max(0, r.instances - allocatedCount);
  });

  const procs = ragNodes.filter(n => n.kind === 'process');
  const finished = new Set();
  let changed = true;

  while (changed) {
    changed = false;
    for (const p of procs) {
      if (finished.has(p.id)) continue;
      const reqs = visibleEdges.filter(e => e.from === p.id && e.type === 'request');
      const canRun = reqs.every(r => (avail[r.to] || 0) >= 1);
      if (canRun) {
        finished.add(p.id);
        const allocs = visibleEdges.filter(e => e.to === p.id && e.type === 'allocation');
        allocs.forEach(a => { avail[a.from] = (avail[a.from] || 0) + 1; });
        changed = true;
      }
    }
  }

  const deadlockedProcs = procs.filter(p => !finished.has(p.id)).map(p => p.id);
  return { hasCycle: cycleNodes.size > 0, isDeadlock: deadlockedProcs.length > 0, deadlockedProcs, cycleNodes };
}

function updateRagTimeline(scenario, step) {
  const hasFour = scenario === 'deadlock' || scenario === 'multi';
  const node4 = $('#rag-tl-node-4');
  const bar4 = $('#rag-tl-bar-4');
  if (node4) node4.style.display = hasFour ? '' : 'none';
  if (bar4) bar4.style.display = hasFour ? '' : 'none';

  $$('#rag-timeline .tl-node').forEach((n, idx) => {
    n.classList.remove('active', 'danger');
    if (idx <= step) {
      if (scenario === 'deadlock' && step >= 4 && idx === 4) n.classList.add('danger');
      else n.classList.add('active');
    }
  });
  $$('#rag-timeline .tl-bar').forEach((b, idx) => b.classList.toggle('active', idx < step));
}

function drawRag(step = 99, highlightDeadlock = false) {
  if (!ragSvg) return;
  const visibleEdges = ragEdges.filter(e => step > e.step);
  const analysis = highlightDeadlock ? analyzeCurrentRagGraph(visibleEdges) : { isDeadlock: false, hasCycle: false, deadlockedProcs: [], cycleNodes: new Set() };

  let markup = `
    <defs>
      <marker id="ragArrow" markerWidth="8" markerHeight="8" refX="6.5" refY="3.5" orient="auto">
        <path d="M0,0.5 L6.5,3.5 L0,6.5" fill="#16b86a"/>
      </marker>
      <marker id="ragRequest" markerWidth="8" markerHeight="8" refX="6.5" refY="3.5" orient="auto">
        <path d="M0,0.5 L6.5,3.5 L0,6.5" fill="#8b5cf6"/>
      </marker>
      <marker id="ragDanger" markerWidth="8" markerHeight="8" refX="6.5" refY="3.5" orient="auto">
        <path d="M0,0.5 L6.5,3.5 L0,6.5" fill="#ff5c6c"/>
      </marker>
    </defs>
  `;

  visibleEdges.forEach((e, idx) => {
    const n1 = ragNodes.find(n => n.id === e.from);
    const n2 = ragNodes.find(n => n.id === e.to);
    if (!n1 || !n2) return;
    const d = computeEdgePath(n1, n2);
    const isDangerEdge = analysis.isDeadlock && analysis.cycleNodes.has(n1.id) && analysis.cycleNodes.has(n2.id);
    const marker = isDangerEdge ? 'ragDanger' : e.type === 'request' ? 'ragRequest' : 'ragArrow';
    const pktColor = isDangerEdge ? '#ff5c6c' : e.type === 'request' ? '#8b5cf6' : '#16b86a';

    markup += `
      <path class="edge ${e.type === 'request' ? 'request' : ''} ${isDangerEdge ? 'highlight' : ''}"
            d="${d}" marker-end="url(#${marker})"/>
      <circle r="4" fill="${pktColor}">
        <animateMotion dur="${isDangerEdge ? '1.2s' : '2s'}" begin="${(idx * 0.18).toFixed(2)}s" repeatCount="indefinite" path="${d}"/>
      </circle>
    `;
  });

  ragNodes.forEach(n => {
    const isProc = n.kind === 'process';
    const isDeadNode = analysis.isDeadlock && (analysis.deadlockedProcs.includes(n.id) || analysis.cycleNodes.has(n.id));
    const isSelected = ragBuilderMode && ragSelectedNodeId === n.id;

    if (isProc) {
      if (isDeadNode) markup += `<circle class="node-halo" cx="${n.x}" cy="${n.y}" r="40"/>`;
      markup += `
        <g class="rag-node ${isSelected ? 'builder-selected' : ''}" data-node-id="${n.id}">
          <circle class="proc-body node-process ${isDeadNode ? 'is-deadlocked' : ''}" cx="${n.x}" cy="${n.y}" r="33"/>
          <text class="node-label" x="${n.x}" y="${n.y + 5}">${n.label}</text>
          <text class="node-sub" x="${n.x}" y="${n.y + 49}">${n.sub}</text>
        </g>
      `;
    } else {
      const w = 72;
      const h = 64;
      if (isDeadNode) markup += `<rect class="node-halo" x="${n.x - w / 2 - 6}" y="${n.y - h / 2 - 6}" width="${w + 12}" height="${h + 12}" rx="16"/>`;
      const dots = n.instances === 2
        ? `<circle cx="${n.x - 9}" cy="${n.y - 14}" r="3.8" fill="#8b5cf6"/><circle cx="${n.x + 9}" cy="${n.y - 14}" r="3.8" fill="#16b86a"/>`
        : `<circle cx="${n.x}" cy="${n.y - 14}" r="3.8" fill="#8b5cf6"/>`;

      markup += `
        <g class="rag-node ${isSelected ? 'builder-selected' : ''}" data-node-id="${n.id}">
          <rect class="node-resource ${isDeadNode ? 'is-deadlocked' : ''}" x="${n.x - w / 2}" y="${n.y - h / 2}" width="${w}" height="${h}" rx="13"/>
          ${dots}
          <text class="node-label" x="${n.x}" y="${n.y + 11}">${n.label}</text>
          <text class="node-sub" x="${n.x}" y="${n.y + h / 2 + 16}">${n.sub}</text>
        </g>
      `;
    }
  });

  ragSvg.innerHTML = markup;
}

(() => {
  if (!ragSvg) return;

  function getSvgCoords(evt) {
    const pt = ragSvg.createSVGPoint();
    pt.x = evt.touches ? evt.touches[0].clientX : evt.clientX;
    pt.y = evt.touches ? evt.touches[0].clientY : evt.clientY;
    const ctm = ragSvg.getScreenCTM();
    return ctm ? pt.matrixTransform(ctm.inverse()) : { x: 0, y: 0 };
  }

  ragSvg.addEventListener('pointerdown', e => {
    const g = e.target.closest('.rag-node');
    if (!g) return;
    const node = ragNodes.find(n => n.id === g.dataset.nodeId);
    if (!node) return;
    ragDraggingNode = node;
    ragDragMoved = false;
    ragSvg.setPointerCapture(e.pointerId);
  });

  ragSvg.addEventListener('pointermove', e => {
    if (!ragDraggingNode) return;
    const pos = getSvgCoords(e);
    const nx = Math.max(48, Math.min(632, pos.x));
    const ny = Math.max(48, Math.min(315, pos.y));
    if (Math.hypot(nx - ragDraggingNode.x, ny - ragDraggingNode.y) > 3) ragDragMoved = true;
    ragDraggingNode.x = nx;
    ragDraggingNode.y = ny;
    drawRag(ragCurrentStep === 0 ? 99 : ragCurrentStep, ragCurrentStep >= 3);
  });

  ragSvg.addEventListener('pointerup', () => {
    if (!ragDraggingNode) return;
    const clickedNode = ragDraggingNode;
    ragDraggingNode = null;

    if (!ragDragMoved && ragBuilderMode) {
      playSFX('click');
      if (!ragSelectedNodeId) {
        ragSelectedNodeId = clickedNode.id;
        $('#rag-step').textContent = `Node ${clickedNode.id} dipilih. Sekarang klik node tujuan (Process ↔ Resource).`;
        drawRag(99, false);
      } else if (ragSelectedNodeId === clickedNode.id) {
        ragSelectedNodeId = null;
        $('#rag-step').textContent = 'Pilihan node dibatalkan.';
        drawRag(99, false);
      } else {
        const src = ragNodes.find(n => n.id === ragSelectedNodeId);
        const dst = clickedNode;
        ragSelectedNodeId = null;

        if (src.kind === dst.kind) {
          $('#rag-step').textContent = '⚠ Dalam aturan RAG, panah hanya boleh menghubungkan Process ↔ Resource!';
          drawRag(99, false);
          return;
        }

        const existingIdx = ragEdges.findIndex(ed => ed.from === src.id && ed.to === dst.id);
        if (existingIdx >= 0) {
          ragEdges.splice(existingIdx, 1);
          $('#rag-step').textContent = `Panah ${src.id} → ${dst.id} dihapus. Klik "Cek Grafku" untuk menguji Deadlock.`;
          logKernel('RAG::EDIT', `Panah ${src.id} -> ${dst.id} dihapus oleh user.`);
        } else {
          if (src.kind === 'resource') {
            const used = ragEdges.filter(ed => ed.from === src.id && ed.type === 'allocation').length;
            if (used >= src.instances) {
              $('#rag-step').textContent = `⚠ ${src.id} hanya punya ${src.instances} instance (sudah terpakai semua)!`;
              drawRag(99, false);
              return;
            }
          }
          const edgeType = src.kind === 'process' ? 'request' : 'allocation';
          ragEdges.push({ from: src.id, to: dst.id, type: edgeType, step: 0 });
          $('#rag-step').textContent = `✓ Panah ${edgeType.toUpperCase()} (${src.id} → ${dst.id}) ditambahkan! Klik "Cek Grafku" untuk vonis.`;
          logKernel('RAG::EDIT', `Panah ${edgeType} ${src.id} -> ${dst.id} ditambahkan.`);
        }
        ragCurrentStep = 99;
        drawRag(99, false);
      }
    }
  });

  const builderBtn = $('#rag-builder-toggle');
  if (builderBtn) {
    builderBtn.addEventListener('click', () => {
      playSFX('click');
      ragBuilderMode = !ragBuilderMode;
      ragSelectedNodeId = null;
      builderBtn.classList.toggle('active-tool', ragBuilderMode);
      builderBtn.querySelector('span').textContent = ragBuilderMode ? '✎ Sambung Panah: ON' : '✎ Sambung Panah: OFF';
      if (ragBuilderMode) {
        clearRagTimers();
        ragCurrentStep = 99;
        drawRag(99, false);
        $('#rag-step').textContent = 'Mode Rakit Aktif: Klik 1 node asal lalu klik 1 node tujuan untuk menambah/menghapus panah!';
      } else {
        drawRag(ragCurrentStep || 0, false);
      }
    });
  }
})();

function clearRagTimers() {
  ragTimers.forEach(clearTimeout);
  ragTimers = [];
}

function setRagState(text, kind = 'neutral') {
  const el = $('#rag-state');
  if (!el) return;
  el.textContent = text;
  el.className = `state-pill ${kind}`;
}

function recoverRagDeadlock() {
  const analysis = analyzeCurrentRagGraph(ragEdges);
  if (!analysis.isDeadlock) return;

  const victimId = analysis.deadlockedProcs[analysis.deadlockedProcs.length - 1] || 'P1';
  const reqIdx = ragEdges.findIndex(e => e.from === victimId && e.type === 'request');
  let removedDesc = '';
  if (reqIdx >= 0) {
    const removed = ragEdges.splice(reqIdx, 1)[0];
    removedDesc = `Request (${removed.from} → ${removed.to})`;
  } else {
    const allocIdx = ragEdges.findIndex(e => e.to === victimId && e.type === 'allocation');
    if (allocIdx >= 0) {
      const removed = ragEdges.splice(allocIdx, 1)[0];
      removedDesc = `Allocation (${removed.from} → ${removed.to})`;
    }
  }

  ragCurrentStep = 99;
  const recBtn = $('#rag-recover-btn');
  if (recBtn) recBtn.classList.add('hidden-recover');
  drawRag(99, false);

  $('#rag-step').textContent = `🛠 RECOVERY BERHASIL: Kernel melakukan Preemption pada ${victimId} — memutus ${removedDesc}. Siklus terurai!`;
  setRagState('RECOVERED • SYSTEM SAFE ✓', 'success');
  const resBox = $('#rag-result');
  resBox.className = 'result-box success';
  resBox.innerHTML = `
    <span class="result-symbol">✓</span>
    <div>
      <b>Deadlock Berhasil Dipulihkan (Recovery)!</b>
      <p>Kernel mengintervensi proses <b>${victimId}</b> (${removedDesc} dibatalkan) sehingga Circular Wait patah dan sistem kembali SAFE.</p>
    </div>
  `;
  logKernel('KERNEL::RECOVER', `Deadlock dipulihkan lewat Preemption pada ${victimId} (${removedDesc} diputus).`);
  playSFX('safe');
}

function evaluateAndShowRagVerdict(visibleEdges, isCustom = false) {
  const result = analyzeCurrentRagGraph(visibleEdges);
  const resBox = $('#rag-result');
  const recBtn = $('#rag-recover-btn');
  drawRag(ragCurrentStep === 0 ? 99 : ragCurrentStep, true);

  if (result.isDeadlock) {
    if (recBtn) recBtn.classList.remove('hidden-recover');
    setRagState('SYSTEM UNSAFE • DEADLOCK ✕', 'danger');
    resBox.className = 'result-box danger';
    resBox.innerHTML = `
      <span class="result-symbol">✕</span>
      <div>
        <b>System Unsafe — Deadlock Terjadi!</b>
        <p>Proses tertahan permanen: <b>${result.deadlockedProcs.join(', ')}</b>. Gunakan tombol <b>Pulihkan Deadlock</b> di bawah untuk recovery!</p>
      </div>
    `;
    logKernel('RAG::VERDICT', `SYSTEM UNSAFE! Deadlock terdeteksi pada [${result.deadlockedProcs.join(', ')}].`, true);

    showDecisionModal({
      isSafe: false,
      source: isCustom ? 'CUSTOM RAG GRAPH ANALYZER' : 'MODULE 01 • RAG CYCLE DETECTOR',
      kicker: 'CIRCULAR WAIT & DEADLOCK TERDETEKSI',
      title: 'SYSTEM UNSAFE',
      description: `Proses [${result.deadlockedProcs.join(', ')}] saling mengunci dalam siklus tertutup dan tidak ada instance resource bebas untuk mengurainya (Deadlock!).`,
      restoreText: '🛠 Pulihkan Deadlock Sekarang (Preempt)',
      onRestore: () => recoverRagDeadlock()
    });
  } else if (result.hasCycle) {
    if (recBtn) recBtn.classList.add('hidden-recover');
    setRagState('SYSTEM SAFE (MULTI-INST) ✓', 'success');
    resBox.className = 'result-box success';
    resBox.innerHTML = `
      <span class="result-symbol">✓</span>
      <div>
        <b>System Safe — Siklus Terurai!</b>
        <p>Ada siklus pada graf, namun resource multi-instance berhasil dilepas oleh proses independen.</p>
      </div>
    `;
    logKernel('RAG::VERDICT', 'SYSTEM SAFE! Siklus ditemukan namun terurai oleh Multi-Instance resource.');

    showDecisionModal({
      isSafe: true,
      source: 'MULTI-INSTANCE RAG ANALYZER',
      kicker: 'ADA SIKLUS NAMUN BEBAS DEADLOCK',
      title: 'SYSTEM SAFE',
      description: 'Pembuktian Konsep OS: Siklus terdeteksi, tetapi karena R1 memiliki 2 instance dan P3 tidak terblokir, resource berhasil dilepas sehingga seluruh proses selesai!',
      restoreText: 'Kembali ke Skenario Deadlock',
      onRestore: () => {
        const deadR = $('input[name="rag-scenario"][value="deadlock"]');
        if (deadR) {
          deadR.checked = true;
          $$('.scenario-option').forEach(l => l.classList.toggle('selected', $('input', l).checked));
          resetRagUI();
        }
      }
    });
  } else {
    if (recBtn) recBtn.classList.add('hidden-recover');
    setRagState('SYSTEM SAFE • BEBAS SIKLUS ✓', 'success');
    resBox.className = 'result-box success';
    resBox.innerHTML = `
      <span class="result-symbol">✓</span>
      <div>
        <b>System Safe — Bebas Siklus</b>
        <p>Tidak ditemukan circular wait. Seluruh proses dapat memperoleh resource secara berurutan.</p>
      </div>
    `;
    logKernel('RAG::VERDICT', 'SYSTEM SAFE! Graf bebas dari siklus Deadlock.');

    showDecisionModal({
      isSafe: true,
      source: isCustom ? 'CUSTOM RAG GRAPH ANALYZER' : 'MODULE 01 • RAG CYCLE DETECTOR',
      kicker: 'TIDAK ADA CIRCULAR WAIT',
      title: 'SYSTEM SAFE',
      description: 'Graf tidak memiliki siklus tertutup dan seluruh kebutuhan proses dapat dipenuhi hingga selesai.',
      restoreText: 'Coba Skenario Multi-Instance ★',
      onRestore: () => {
        const multiR = $('input[name="rag-scenario"][value="multi"]');
        if (multiR) {
          multiR.checked = true;
          $$('.scenario-option').forEach(l => l.classList.toggle('selected', $('input', l).checked));
          resetRagUI();
        }
      }
    });
  }
}

function resetRagUI(msg) {
  clearRagTimers();
  const recBtn = $('#rag-recover-btn');
  if (recBtn) recBtn.classList.add('hidden-recover');
  const sc = getRagScenario();
  initRagGraphData(sc);
  ragCurrentStep = 0;
  updateRagTimeline(sc, 0);
  drawRag(0, false);
  $('#rag-step').textContent = msg || 'Kanvas siap. Tekan "Jalankan Simulasi" atau geser node di kanvas.';
  const res = $('#rag-result');
  res.className = 'result-box';
  res.innerHTML = '<span class="result-symbol">◎</span><div><b>Menunggu Eksekusi</b><p>Hasil deteksi siklus & status keamanan sistem akan muncul di sini.</p></div>';
  setRagState('SIAP DIJALANKAN', 'neutral');
}

function runRagAuto() {
  clearRagTimers();
  const sc = getRagScenario();
  if (!ragBuilderMode) initRagGraphData(sc);
  const steps = getRagSteps(sc);
  ragCurrentStep = 0;

  setRagState('MEMINDAI GRAF...', 'current');
  let i = 0;
  function next() {
    if (i >= steps.length) {
      evaluateAndShowRagVerdict(ragEdges, false);
      return;
    }
    playSFX('click');
    const [message, stepNum] = steps[i++];
    ragCurrentStep = stepNum;
    updateRagTimeline(sc, stepNum);
    drawRag(stepNum, stepNum >= steps.length);
    $('#rag-step').textContent = message;
    ragTimers.push(setTimeout(next, 880));
  }
  drawRag(0, false);
  next();
}

function stepRagManual() {
  clearRagTimers();
  playSFX('click');
  const sc = getRagScenario();
  const steps = getRagSteps(sc);
  if (ragCurrentStep >= steps.length) {
    resetRagUI('Graf direset ke awal. Klik "Langkah +1" lagi untuk memulai.');
    return;
  }
  const [message, stepNum] = steps[ragCurrentStep];
  ragCurrentStep = stepNum;
  updateRagTimeline(sc, stepNum);
  drawRag(stepNum, stepNum >= steps.length);
  $('#rag-step').textContent = message;
  if (ragCurrentStep >= steps.length) evaluateAndShowRagVerdict(ragEdges, false);
  else setRagState(`LANGKAH ${ragCurrentStep}/${steps.length}`, 'current');
}

$('#rag-run').addEventListener('click', runRagAuto);
$('#rag-step-btn').addEventListener('click', stepRagManual);
$('#rag-verify-custom').addEventListener('click', () => {
  clearRagTimers();
  ragCurrentStep = 99;
  evaluateAndShowRagVerdict(ragEdges, true);
});
$('#rag-reset').addEventListener('click', () => { playSFX('click'); resetRagUI(); });
$('#rag-recover-btn').addEventListener('click', e => {
  spawnMenuClickBurst(e, $('#rag-recover-btn'), 'KERNEL::RECOVER');
  recoverRagDeadlock();
});

$$('input[name="rag-scenario"]').forEach(input => {
  input.addEventListener('change', () => {
    playSFX('click');
    $$('.scenario-option').forEach(l => l.classList.toggle('selected', $('input', l).checked));
    resetRagUI(`Preset "${input.value.toUpperCase()}" dimuat. Klik Jalankan Simulasi!`);
  });
});

initRagGraphData('deadlock');
updateRagTimeline('deadlock', 0);
drawRag(0, false);

/* ==========================================================================
   7. DYNAMIC BANKER'S ALGORITHM WORKBENCH (+PROSES, UNIT DOTS & REQUEST SIM)
   ========================================================================== */
const defaultProcesses = [
  { name: 'P1', allocation: [1, 0], max: [3, 2] },
  { name: 'P2', allocation: [1, 1], max: [1, 2] },
  { name: 'P3', allocation: [1, 1], max: [2, 2] }
];

let processes = defaultProcesses.map(p => ({ name: p.name, allocation: [...p.allocation], max: [...p.max] }));
let initialAvailable = [3, 2];
let bankerState = { step: -1, sequence: [], work: [...initialAvailable], finished: [], safe: true, complete: false };
let bankerAutoTimer = null;

function stopBankerAuto() {
  if (bankerAutoTimer) { clearInterval(bankerAutoTimer); bankerAutoTimer = null; }
  const btn = $('#banker-auto');
  if (btn) btn.textContent = 'Auto-Run ▶';
}

function need(p) {
  return [p.max[0] - p.allocation[0], p.max[1] - p.allocation[1]];
}

function totalSystemResources() {
  const sumA = processes.reduce((a, p) => a + p.allocation[0], 0);
  const sumB = processes.reduce((a, p) => a + p.allocation[1], 0);
  return [Math.max(1, initialAvailable[0] + sumA), Math.max(1, initialAvailable[1] + sumB)];
}

function renderUnitDots(containerId, currentVal, totalVal) {
  const box = $(containerId);
  if (!box) return;
  const cappedTotal = Math.min(12, Math.max(currentVal, totalVal));
  let html = '';
  for (let i = 0; i < cappedTotal; i++) {
    html += `<span class="u-dot ${i < currentVal ? '' : 'empty'}"></span>`;
  }
  box.innerHTML = html;
}

function renderBanker() {
  const tbody = $('#banker-table');
  if (!tbody) return;

  $('#live-proc-counter').textContent = `${processes.length} PROSES AKTIF`;

  const reqSel = $('#req-process');
  if (reqSel) {
    const prevVal = reqSel.value || '0';
    reqSel.innerHTML = processes.map((p, idx) => `<option value="${idx}">${p.name}</option>`).join('');
    if (Number(prevVal) < processes.length) reqSel.value = prevVal;
  }

  tbody.innerHTML = processes
    .map((p, i) => {
      const n = need(p);
      const done = bankerState.finished.includes(i);
      const current =
        bankerState.sequence.length &&
        bankerState.sequence[bankerState.sequence.length - 1] === i &&
        bankerState.step >= 0 &&
        !bankerState.complete;

      let cls = done ? 'done' : current ? 'current' : '';
      let tag = done
        ? '<span class="status-tag ready">✓ SELESAI</span>'
        : current
        ? '<span class="status-tag current">↻ EKSEKUSI</span>'
        : '<span class="status-tag">MENUNGGU</span>';

      if (bankerState.complete && !bankerState.safe && !done) {
        cls = 'blocked';
        tag = '<span class="status-tag blocked">✕ TERTAHAN</span>';
      }

      return `
        <tr class="${cls}">
          <td>${p.name}</td>
          <td><input class="banker-cell-input" type="number" min="0" step="1" value="${p.allocation[0]}" data-process="${i}" data-field="allocation" data-resource="0"></td>
          <td><input class="banker-cell-input" type="number" min="0" step="1" value="${p.allocation[1]}" data-process="${i}" data-field="allocation" data-resource="1"></td>
          <td><input class="banker-cell-input" type="number" min="0" step="1" value="${p.max[0]}" data-process="${i}" data-field="max" data-resource="0"></td>
          <td><input class="banker-cell-input" type="number" min="0" step="1" value="${p.max[1]}" data-process="${i}" data-field="max" data-resource="1"></td>
          <td class="need-cell">${n[0]}</td>
          <td class="need-cell">${n[1]}</td>
          <td>${tag}</td>
        </tr>
      `;
    })
    .join('');

  $('#available-display').innerHTML = `A = ${bankerState.work[0]} <i>/</i> B = ${bankerState.work[1]}`;
  $('#available-a').value = initialAvailable[0];
  $('#available-b').value = initialAvailable[1];

  const [totA, totB] = totalSystemResources();
  $('#work-bar-a').style.width = `${Math.min(100, Math.round((bankerState.work[0] / totA) * 100))}%`;
  $('#work-bar-b').style.width = `${Math.min(100, Math.round((bankerState.work[1] / totB) * 100))}%`;
  renderUnitDots('#unit-dots-a', bankerState.work[0], totA);
  renderUnitDots('#unit-dots-b', bankerState.work[1], totB);

  const seq = $('#sequence-display');
  seq.innerHTML = bankerState.sequence.length
    ? bankerState.sequence.map((i, j) => `${j ? '<span class="sequence-arrow">→</span>' : ''}<span class="sequence-step">${processes[i].name}</span>`).join('')
    : '<span class="sequence-empty">Safe Sequence akan tersusun secara live di sini...</span>';

  $('#banker-prev').disabled = bankerState.step <= -1;
  $('#banker-next').disabled = bankerState.complete;
  $('#banker-auto').disabled = bankerState.complete;
  $('#banker-next').textContent =
    bankerState.step === -1 ? 'Mulai Analisis →' : bankerState.complete ? 'Analisis Selesai ✓' : 'Langkah Berikutnya →';
}

function setBankerMessage(html) {
  $('#banker-log-content').innerHTML = html;
}

function resetBanker() {
  stopBankerAuto();
  bankerState = { step: -1, sequence: [], work: [...initialAvailable], finished: [], safe: true, complete: false };
  const pill = $('#banker-state');
  pill.className = 'state-pill neutral';
  pill.textContent = 'BELUM DIANALISIS';
  setBankerMessage('Tekan “Mulai Analisis” atau “Auto-Run” untuk memeriksa kecukupan Need ≤ Available pada tiap proses.');
  renderBanker();
}

function applyBankerInputs() {
  stopBankerAuto();
  const nums = [...$$('.banker-cell-input'), $('#available-a'), $('#available-b')];
  for (const input of nums) {
    const v = Number(input.value);
    if (input.value.trim() === '' || !Number.isInteger(v) || v < 0) {
      $('#banker-validation').textContent = '⚠ Input harus bilangan bulat ≥ 0.';
      input.focus();
      return false;
    }
  }

  const proposed = processes.map(p => ({ name: p.name, allocation: [...p.allocation], max: [...p.max] }));
  $$('.banker-cell-input').forEach(inp => {
    proposed[Number(inp.dataset.process)][inp.dataset.field][Number(inp.dataset.resource)] = Number(inp.value);
  });

  const invalid = proposed.find(p => p.max.some((v, i) => v < p.allocation[i]));
  if (invalid) {
    $('#banker-validation').textContent = `⚠ Data ${invalid.name} tidak valid: Max tidak boleh lebih kecil dari Allocation!`;
    return false;
  }

  processes = proposed;
  initialAvailable = [Number($('#available-a').value), Number($('#available-b').value)];
  $('#banker-validation').textContent = '✓ Matriks diperbarui dan siap dianalisis.';
  resetBanker();
  return true;
}

function nextBanker() {
  if (bankerState.complete) { stopBankerAuto(); return; }
  if (bankerState.step === -1 && bankerState.sequence.length === 0) {
    if (!applyBankerInputs()) return;
  }

  playSFX('click');
  const candidates = processes
    .map((p, i) => ({ p, i, n: need(p) }))
    .filter(x => !bankerState.finished.includes(x.i) && x.n[0] <= bankerState.work[0] && x.n[1] <= bankerState.work[1]);

  if (!candidates.length) {
    stopBankerAuto();
    bankerState.complete = true;
    bankerState.safe = false;
    $('#banker-state').className = 'state-pill warning';
    $('#banker-state').textContent = 'SYSTEM UNSAFE ✕';

    const blocked = processes.filter((_, i) => !bankerState.finished.includes(i)).map(p => `${p.name} butuh Need(${need(p).join(',')})`).join('; ');
    setBankerMessage(`<strong>✕ Tidak ditemukan Safe Sequence!</strong><br>Available saat ini <code>(${bankerState.work.join(', ')})</code> tidak mencukupi proses tersisa: ${blocked}.`);
    logKernel('BANKER', 'Evaluasi selesai: SYSTEM UNSAFE (Safe sequence tidak ditemukan).', true);
    renderBanker();

    showDecisionModal({
      isSafe: false,
      source: 'MODULE 02 • BANKER SAFETY ENGINE',
      kicker: 'SAFE SEQUENCE TIDAK DITEMUKAN',
      title: 'SYSTEM UNSAFE',
      description: 'Tidak ada proses tersisa yang kebutuhan Need-nya dapat dipenuhi oleh resource Available saat ini. Sistem berisiko mengalami Deadlock!',
      restoreText: 'Muat Preset SAFE Default',
      onRestore: () => loadSafePreset()
    });
    return;
  }

  const { p, i, n } = candidates[0];
  bankerState.step++;
  bankerState.sequence.push(i);
  bankerState.finished.push(i);
  const before = [...bankerState.work];
  bankerState.work = bankerState.work.map((v, j) => v + p.allocation[j]);

  setBankerMessage(
    `<strong>Langkah ${bankerState.sequence.length}: ${p.name} dapat diselesaikan!</strong><br>` +
      `<code>Need(${n.join(', ')}) ≤ Available(${before.join(', ')})</code>.<br>` +
      `${p.name} melepas Allocation(${p.allocation.join(', ')}) → Available naik menjadi <strong>(${bankerState.work.join(', ')})</strong>.`
  );

  if (bankerState.finished.length === processes.length) {
    stopBankerAuto();
    bankerState.complete = true;
    bankerState.safe = true;
    $('#banker-state').className = 'state-pill success';
    $('#banker-state').textContent = 'SYSTEM SAFE ✓';
    const seqStr = bankerState.sequence.map(idx => processes[idx].name).join(' → ');
    setBankerMessage($('#banker-log-content').innerHTML + `<br><br><strong>✓ Semua proses tuntas!</strong> Safe Sequence: <code>${seqStr}</code>.`);
    logKernel('BANKER', `Evaluasi selesai: SYSTEM SAFE (${seqStr}).`);
    renderBanker();

    showDecisionModal({
      isSafe: true,
      source: 'MODULE 02 • BANKER SAFETY ENGINE',
      kicker: 'SELURUH PROSES TUNTAS DIEKSEKUSI',
      title: 'SYSTEM SAFE',
      description: `Safe sequence ditemukan: ${seqStr}. Kernel menjamin seluruh proses dapat selesai tanpa Deadlock.`,
      restoreText: 'Uji Preset UNSAFE',
      onRestore: () => loadUnsafePreset()
    });
  } else {
    $('#banker-state').className = 'state-pill current';
    $('#banker-state').textContent = `LANGKAH ${bankerState.sequence.length}/${processes.length}`;
    renderBanker();
  }
}

function prevBanker() {
  stopBankerAuto();
  if (bankerState.step <= -1) return;
  playSFX('click');
  const target = bankerState.sequence.slice(0, -1);
  bankerState = { step: target.length - 1, sequence: target, work: [...initialAvailable], finished: [], safe: true, complete: false };
  target.forEach(i => {
    bankerState.finished.push(i);
    bankerState.work = bankerState.work.map((v, j) => v + processes[i].allocation[j]);
  });
  if (!target.length) resetBanker();
  else {
    $('#banker-state').className = 'state-pill current';
    $('#banker-state').textContent = `LANGKAH ${target.length}/${processes.length}`;
    renderBanker();
  }
}

function toggleAutoBanker() {
  if (bankerAutoTimer) { stopBankerAuto(); return; }
  if (bankerState.complete) return;
  $('#banker-auto').textContent = 'Jeda ❚❚';
  nextBanker();
  if (!bankerState.complete) {
    bankerAutoTimer = setInterval(() => {
      if (bankerState.complete) stopBankerAuto();
      else nextBanker();
    }, 900);
  }
}

function loadSafePreset() {
  playSFX('click');
  processes = defaultProcesses.map(p => ({ name: p.name, allocation: [...p.allocation], max: [...p.max] }));
  initialAvailable = [3, 2];
  $('#banker-validation').textContent = '✓ Preset SAFE dimuat (Available A=3, B=2).';
  resetBanker();
}

function loadUnsafePreset() {
  playSFX('click');
  processes = [
    { name: 'P1', allocation: [1, 0], max: [3, 2] },
    { name: 'P2', allocation: [1, 1], max: [3, 3] },
    { name: 'P3', allocation: [1, 1], max: [2, 3] }
  ];
  initialAvailable = [0, 1];
  $('#banker-validation').textContent = '⚠ Preset UNSAFE dimuat (Available A=0, B=1). Klik Mulai Analisis!';
  resetBanker();
}

$('#banker-add-proc').addEventListener('click', () => {
  playSFX('click');
  if (processes.length >= 5) {
    $('#banker-validation').textContent = 'Maksimal 5 proses (P1–P5) agar matriks tetap ringkas.';
    return;
  }
  const nextNum = processes.length + 1;
  processes.push({ name: `P${nextNum}`, allocation: [0, 1], max: [2, 2] });
  $('#banker-validation').textContent = `✓ Proses P${nextNum} ditambahkan ke dalam tabel.`;
  logKernel('BANKER', `Proses baru P${nextNum} ditambahkan ke matriks.`);
  resetBanker();
});

$('#banker-rem-proc').addEventListener('click', () => {
  playSFX('click');
  if (processes.length <= 2) {
    $('#banker-validation').textContent = 'Minimal harus ada 2 proses untuk simulasi.';
    return;
  }
  const removed = processes.pop();
  $('#banker-validation').textContent = `Proses ${removed.name} dihapus dari tabel.`;
  resetBanker();
});

$('#banker-next').addEventListener('click', nextBanker);
$('#banker-prev').addEventListener('click', prevBanker);
$('#banker-reset').addEventListener('click', () => { playSFX('click'); resetBanker(); });
$('#banker-apply').addEventListener('click', () => { playSFX('click'); applyBankerInputs(); });
$('#banker-auto').addEventListener('click', toggleAutoBanker);
$('#preset-safe').addEventListener('click', loadSafePreset);
$('#preset-unsafe').addEventListener('click', loadUnsafePreset);

function checkSafetySimulation(simProcs, simAvail) {
  const work = [...simAvail];
  const finished = [];
  const seq = [];
  let progress = true;
  while (finished.length < simProcs.length && progress) {
    progress = false;
    for (let i = 0; i < simProcs.length; i++) {
      if (finished.includes(i)) continue;
      const nA = simProcs[i].max[0] - simProcs[i].allocation[0];
      const nB = simProcs[i].max[1] - simProcs[i].allocation[1];
      if (nA <= work[0] && nB <= work[1]) {
        work[0] += simProcs[i].allocation[0];
        work[1] += simProcs[i].allocation[1];
        finished.push(i);
        seq.push(simProcs[i].name);
        progress = true;
      }
    }
  }
  return { safe: finished.length === simProcs.length, sequence: seq };
}

$('#req-submit').addEventListener('click', () => {
  if (!applyBankerInputs()) return;
  const pIdx = Number($('#req-process').value);
  const reqA = Number($('#req-a').value);
  const reqB = Number($('#req-b').value);
  const fb = $('#req-feedback');

  if (!Number.isInteger(reqA) || !Number.isInteger(reqB) || reqA < 0 || reqB < 0 || (reqA === 0 && reqB === 0)) {
    fb.className = 'req-feedback is-shown denied';
    fb.innerHTML = '<strong>⚠ Input Request:</strong> Masukkan angka > 0 minimal pada salah satu resource.';
    return;
  }

  const target = processes[pIdx];
  const tNeed = need(target);

  if (reqA > tNeed[0] || reqB > tNeed[1]) {
    playSFX('unsafe');
    fb.className = 'req-feedback is-shown denied';
    fb.innerHTML = `<strong>✕ DITOLAK:</strong> Request ${target.name}(${reqA},${reqB}) melebihi sisa Need(${tNeed.join(',')})!`;
    return;
  }
  if (reqA > initialAvailable[0] || reqB > initialAvailable[1]) {
    playSFX('unsafe');
    fb.className = 'req-feedback is-shown denied';
    fb.innerHTML = `<strong>⏳ DITUNDA:</strong> Request (${reqA},${reqB}) melebihi Available(${initialAvailable.join(',')}).`;
    return;
  }

  const cloned = processes.map(p => ({ name: p.name, allocation: [...p.allocation], max: [...p.max] }));
  cloned[pIdx].allocation[0] += reqA;
  cloned[pIdx].allocation[1] += reqB;
  const newAvail = [initialAvailable[0] - reqA, initialAvailable[1] - reqB];

  const check = checkSafetySimulation(cloned, newAvail);
  if (check.safe) {
    playSFX('safe');
    processes = cloned;
    initialAvailable = newAvail;
    resetBanker();
    fb.className = 'req-feedback is-shown granted';
    fb.innerHTML = `<strong>✓ REQUEST DIIZINKAN:</strong> Alokasi ke ${target.name} aman! Safe sequence tetap tersedia: <code>${check.sequence.join(' → ')}</code>.`;
    logKernel('REQ::GRANT', `Request ${target.name}(+${reqA},+${reqB}) disetujui kernel.`);
  } else {
    fb.className = 'req-feedback is-shown denied';
    fb.innerHTML = `<strong>✕ KERNEL ROLLBACK (UNSAFE):</strong> Jika ${target.name} diberi (${reqA},${reqB}), Available sisa (${newAvail.join(',')}) memicu SYSTEM UNSAFE!`;
    logKernel('REQ::DENY', `Request ${target.name}(+${reqA},+${reqB}) ditolak demi mencegah Unsafe State!`, true);
    showDecisionModal({
      isSafe: false,
      source: 'RESOURCE-REQUEST AVOIDANCE',
      kicker: `REQUEST ${target.name} (+${reqA}, +${reqB}) DITOLAK`,
      title: 'SYSTEM UNSAFE',
      description: `Kernel membatalkan request ${target.name} karena alokasi tersebut akan menyisakan Available (${newAvail.join(', ')}) tanpa Safe Sequence!`,
      restoreText: 'Tutup & Pertahankan Kondisi Aman',
      onRestore: () => {}
    });
  }
});

$('#banker-copy-report').addEventListener('click', () => {
  playSFX('click');
  const check = checkSafetySimulation(processes, initialAvailable);
  const text = [
    '=== LAPORAN SIMULASI DEADLOCK-OS (BANKER ALGORITHM) ===',
    `Available Awal : A=${initialAvailable[0]}, B=${initialAvailable[1]}`,
    ...processes.map(p => `  ${p.name} -> Alloc(${p.allocation.join(',')}) | Max(${p.max.join(',')}) | Need(${need(p).join(',')})`),
    `Status Sistem  : ${check.safe ? 'SYSTEM SAFE' : 'SYSTEM UNSAFE'}`,
    check.safe ? `Safe Sequence  : ${check.sequence.join(' -> ')}` : 'Safe Sequence  : Tidak Ditemukan'
  ].join('\n');

  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(() => {
      const btn = $('#banker-copy-report');
      btn.textContent = '✓ Tersalin!';
      setTimeout(() => { btn.textContent = '📋 Salin Laporan'; }, 1600);
    });
  }
});

renderBanker();

/* ==========================================================================
   8. KNOWLEDGE BASE & QUIZ
   ========================================================================== */
const lessonKeys = ['deadlock', 'rag', 'banker', 'conditions', 'quiz'];
const lessonData = {
  deadlock: `
    <div class="eyebrow">01 / FUNDAMENTALS</div>
    <h2>Apa itu Deadlock?</h2>
    <p><strong>Deadlock</strong> adalah kebuntuan permanen ketika dua atau lebih proses saling menunggu resource yang sedang digenggam proses lain dalam rantai tersebut.</p>
    <div class="concept-callout">
      <b>Analogi Kernel:</b> Proses P1 memegang Printer sambil menunggu File yang dikunci P2, sedangkan P2 memegang File tersebut sambil menunggu Printer milik P1.
    </div>
    <div class="mini-flow">
      <span>P1 pegang R2</span><i>→</i><span>P1 minta R1</span><i>→</i><span>R1 dipegang P2</span><i>→</i><span>P2 minta R2 (Deadlock!)</span>
    </div>
    <button class="button primary" data-view="rag" type="button"><span>Buka RAG Graph Studio</span><i>→</i></button>
  `,
  rag: `
    <div class="eyebrow">02 / GRAPH MODEL</div>
    <h2>Resource Allocation Graph (RAG)</h2>
    <p>RAG memvisualisasikan relasi alokasi dan permintaan resource secara presisi:</p>
    <ul>
      <li><b>Allocation Edge (R → P):</b> Resource sedang dipinjamkan ke suatu proses.</li>
      <li><b>Request Edge (P → R):</b> Proses sedang mengantre meminta resource.</li>
      <li><b>Single vs Multi-Instance:</b> Pada resource 1 instance, siklus = pasti Deadlock. Pada multi-instance, siklus belum tentu Deadlock jika ada proses luar yang bisa melepas instance!</li>
    </ul>
    <button class="button primary" data-view="rag" type="button"><span>Uji Multi-Instance di RAG Studio</span><i>→</i></button>
  `,
  banker: `
    <div class="eyebrow">03 / DEADLOCK AVOIDANCE</div>
    <h2>Banker’s Algorithm</h2>
    <p>Algoritma penghindaran deadlock karya Edsger Dijkstra yang memeriksa apakah sistem tetap berada dalam <strong>Safe State</strong> sebelum menyetujui pinjaman resource.</p>
    <ul>
      <li><b>Need = Max − Allocation:</b> Sisa klaim maksimum proses.</li>
      <li><b>Syarat Eksekusi:</b> Proses dapat tuntas apabila <code>Need ≤ Work (Available)</code>, lalu mengembalikan <code>Allocation</code>-nya ke pool sistem.</li>
    </ul>
    <button class="button primary" data-view="banker" type="button"><span>Buka Banker Workbench</span><i>→</i></button>
  `,
  conditions: `
    <div class="eyebrow">04 / COFFMAN CONDITIONS</div>
    <h2>Empat Syarat Mutlak Deadlock</h2>
    <div class="conditions-grid">
      <div class="cond-card"><span>01</span><h3>Mutual Exclusion</h3><p>Resource tidak dapat dipakai bersama secara simultan.</p></div>
      <div class="cond-card"><span>02</span><h3>Hold and Wait</h3><p>Proses menahan resource sambil menunggu resource lainnya.</p></div>
      <div class="cond-card"><span>03</span><h3>No Preemption</h3><p>Resource tidak bisa direbut paksa oleh kernel di tengah jalan.</p></div>
      <div class="cond-card"><span>04</span><h3>Circular Wait</h3><p>Rantai tunggu antar proses membentuk siklus tertutup.</p></div>
    </div>
  `,
  quiz: `
    <div class="eyebrow">05 / INTERACTIVE EVALUATION</div>
    <h2>Mini Quiz Sistem Operasi</h2>
    <form id="quiz-form">
      <div class="quiz-question" data-q="q1">
        <b>1. Rumus menghitung matriks Need pada Banker’s Algorithm adalah...</b>
        <label><input type="radio" name="q1" value="a"><span>Allocation − Available</span></label>
        <label><input type="radio" name="q1" value="b"><span>Max − Allocation</span></label>
        <label><input type="radio" name="q1" value="c"><span>Max + Available</span></label>
      </div>
      <div class="quiz-question" data-q="q2">
        <b>2. Jika terdapat siklus pada RAG yang memiliki resource Multi-Instance, maka...</b>
        <label><input type="radio" name="q2" value="a"><span>Pasti selalu terjadi Deadlock</span></label>
        <label><input type="radio" name="q2" value="b"><span>Belum tentu Deadlock jika ada proses independen yang melepas instance resource</span></label>
        <label><input type="radio" name="q2" value="c"><span>Semua proses langsung dihapus kernel</span></label>
      </div>
      <div class="quiz-question" data-q="q3">
        <b>3. Apa makna kondisi SYSTEM UNSAFE pada Banker’s Algorithm?</b>
        <label><input type="radio" name="q3" value="a"><span>Tidak ada jaminan Safe Sequence apabila seluruh proses meminta sisa Need maksimumnya</span></label>
        <label><input type="radio" name="q3" value="b"><span>Komputer mengalami kerusakan perangkat keras</span></label>
        <label><input type="radio" name="q3" value="c"><span>Semua proses sudah selesai dieksekusi</span></label>
      </div>
      <button class="button primary" type="submit"><span>Periksa Jawaban</span><i>→</i></button>
      <div id="quiz-feedback" class="quiz-feedback"></div>
    </form>
  `
};

function selectLesson(name) {
  const valid = lessonData[name] ? name : 'deadlock';
  $$('.lesson-link').forEach(b => b.classList.toggle('active', b.dataset.lesson === valid));
  $('#learn-progress-text').textContent = `MODUL ${lessonKeys.indexOf(valid) + 1} / 5`;

  const content = $('#lesson-content');
  content.classList.remove('lesson-swap');
  void content.offsetWidth;
  content.innerHTML = lessonData[valid];
  content.classList.add('lesson-swap');
  bindViewTriggers(content);

  const form = $('#quiz-form', content);
  if (form) {
    form.addEventListener('submit', e => {
      e.preventDefault();
      const ans = { q1: 'b', q2: 'b', q3: 'a' };
      const data = new FormData(form);
      let score = 0;
      Object.keys(ans).forEach(k => {
        const ok = data.get(k) === ans[k];
        if (ok) score++;
        const card = $(`.quiz-question[data-q="${k}"]`, form);
        card.classList.toggle('is-correct', ok);
        card.classList.toggle('is-wrong', !ok);
      });
      playSFX(score === 3 ? 'safe' : 'click');
      const fb = $('#quiz-feedback', form);
      fb.classList.add('is-shown');
      fb.textContent = `Skor Kamu: ${score}/3 — ${score === 3 ? 'Luar biasa! Pemahaman konsep OS kamu sangat solid.' : 'Cek kembali kotak soal berwarna merah dan coba lagi!'}`;
    });
  }
}

$$('.lesson-link').forEach(b =>
  b.addEventListener('click', e => {
    playSFX('click');
    spawnMenuClickBurst(e, b, `MOD::0${lessonKeys.indexOf(b.dataset.lesson) + 1}`);
    selectLesson(b.dataset.lesson);
  })
);
selectLesson('deadlock');
