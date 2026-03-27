/* ══════════════════════════════════════════════════════
   OCEAN DEPTHS — script.js  (Competition Edition v2)
   ══════════════════════════════════════════════════════
   Fixes & Enhancements:
   ✓ Text overlapping — narrative bar is now a fixed bottom strip
   ✓ Sound auto-starts on "BEGIN DESCENT" click (user gesture)
   ✓ AudioContext.resume() called correctly on toggle & dive
   ✓ Depth progress bar across top of viewport
   ✓ Scanlines + vignette injected dynamically
   ✓ Zone body class for hadal deep-dark vignette
   ✓ Glitch text on section titles (subtle, timed)
   ✓ Section-entrance stagger animations
   ✓ Impact counter flash on increment
   ✓ Parallax surface light
   ✓ Narrative bar shows only for active zone, hides when leaving
   ═══════════════════════════════════════════════════════ */

'use strict';

/* ─────────────────────────────────────────
   1. LOADING SCREEN
───────────────────────────────────────── */
const loadingScreen = document.getElementById('loadingScreen');
const loadingBar    = document.getElementById('loadingBar');
let loadProgress    = 0;

const loadInterval = setInterval(() => {
  loadProgress += Math.random() * 14 + 4;
  if (loadProgress >= 100) {
    loadProgress = 100;
    clearInterval(loadInterval);
    setTimeout(onLoadComplete, 500);
  }
  loadingBar.style.width = loadProgress + '%';
}, 100);

function onLoadComplete() {
  loadingScreen.classList.add('hidden');
  document.getElementById('depthMeter').classList.add('visible');
  document.getElementById('pressureGauge').classList.add('visible');
  document.getElementById('soundToggle').classList.add('visible');

  injectEnhancementElements();
  initGrain();
  initWaveCanvas();
  initBubbles();
  initBioluminescence();
  initParticles('particlesTwilight', 28, 'rgba(0,140,255,0.5)', 2);
  initParticles('midnightParticles', 18, 'rgba(0,60,180,0.4)', 1.5);
  initParticles('hadalParticles',    12, 'rgba(0,40,140,0.35)', 1);
  initParticles('endingParticles',   20, 'rgba(0,80,200,0.3)', 1);
  initFlashlight();
  initDepthLoop();
  initGlitchTitles();
  initSectionStagger();
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll(); // initial pass
}

/* ─────────────────────────────────────────
   INJECT ENHANCEMENT ELEMENTS
───────────────────────────────────────── */
function injectEnhancementElements() {
  // Depth progress bar — thin glowing strip at top
  const pb = document.createElement('div');
  pb.id = 'depthProgressBar';
  document.body.prepend(pb);

  // Scanlines overlay
  const sl = document.createElement('div');
  sl.id = 'scanlines';
  document.body.appendChild(sl);

  // Depth-reactive vignette
  const vg = document.createElement('div');
  vg.id = 'vignette';
  document.body.appendChild(vg);
}

/* ─────────────────────────────────────────
   GLITCH TITLES — subtle, fires on visible
───────────────────────────────────────── */
function initGlitchTitles() {
  document.querySelectorAll('.section-title').forEach(el => {
    // Store plain text for the pseudo-elements
    el.dataset.text = el.innerText;
  });
}

function activateGlitch(titleEl) {
  if (titleEl.classList.contains('glitch-active')) return;
  titleEl.classList.add('glitch-active');
}

/* ─────────────────────────────────────────
   SECTION STAGGER — stagger child reveals
───────────────────────────────────────── */
function initSectionStagger() {
  // Add entrance animation delays to creature cards
  document.querySelectorAll('.creature-card').forEach((card, i) => {
    card.style.transitionDelay = (0.3 + i * 0.1) + 's';
  });
  // Add entrance animation delays to impact cards
  document.querySelectorAll('.impact-card').forEach((card, i) => {
    card.style.transitionDelay = (0.2 + i * 0.12) + 's';
    card.style.transition = 'border-color .3s, transform .3s, box-shadow .3s, opacity .7s ease, transform .7s ease';
    card.style.opacity = '0';
    card.style.transform = 'translateY(20px)';
  });
}

/* ─────────────────────────────────────────
   2. GRAIN CANVAS — cinematic film texture
───────────────────────────────────────── */
function initGrain() {
  const canvas = document.getElementById('grainCanvas');
  const ctx    = canvas.getContext('2d');
  let   W, H;

  function resize() {
    W = canvas.width  = window.innerWidth;
    H = canvas.height = window.innerHeight;
  }
  resize();
  window.addEventListener('resize', resize);

  function drawGrain() {
    const img  = ctx.createImageData(W, H);
    const data = img.data;
    for (let i = 0; i < data.length; i += 4) {
      const v = (Math.random() * 255) | 0;
      data[i]   = v;
      data[i+1] = v;
      data[i+2] = v;
      data[i+3] = 17;
    }
    ctx.putImageData(img, 0, 0);
    requestAnimationFrame(drawGrain);
  }
  drawGrain();
}

/* ─────────────────────────────────────────
   3. CUSTOM CURSOR
───────────────────────────────────────── */
const cursor      = document.getElementById('cursor');
const cursorTrail = document.getElementById('cursorTrail');
let mX = 0, mY = 0, tX = 0, tY = 0;

document.addEventListener('mousemove', e => {
  mX = e.clientX; mY = e.clientY;
  cursor.style.transform = `translate(${mX - 5}px, ${mY - 5}px)`;
});

(function animateTrail() {
  tX += (mX - tX) * 0.14;
  tY += (mY - tY) * 0.14;
  cursorTrail.style.transform = `translate(${tX - 14}px, ${tY - 14}px)`;
  requestAnimationFrame(animateTrail);
})();

// Expand cursor on all interactables
document.querySelectorAll('button, a, .creature-card, .anglerfish-lure, #sonarBg').forEach(el => {
  el.addEventListener('mouseenter', () => cursor.classList.add('expanded'));
  el.addEventListener('mouseleave', () => cursor.classList.remove('expanded'));
});

/* ─────────────────────────────────────────
   4. WEB AUDIO — depth-adaptive ambient sound
   Synthesised entirely via Web Audio API.
   No external files. Auto-starts on user gesture.
───────────────────────────────────────── */
let audioCtx     = null;
let masterGain   = null;
let noiseSource  = null;
let noiseFilter  = null;
let lfoNode      = null;
let lfoGain      = null;
let heartbeatOsc = null;
let soundEnabled = false;

const soundToggle  = document.getElementById('soundToggle');
const soundIconOn  = document.getElementById('soundIconOn');
const soundIconOff = document.getElementById('soundIconOff');

function buildAudio() {
  if (audioCtx) return; // already built
  audioCtx   = new (window.AudioContext || window.webkitAudioContext)();
  masterGain = audioCtx.createGain();
  masterGain.gain.value = 0;
  masterGain.connect(audioCtx.destination);

  // White-noise buffer (4 seconds, looped)
  const bufLen = audioCtx.sampleRate * 4;
  const buffer = audioCtx.createBuffer(1, bufLen, audioCtx.sampleRate);
  const data   = buffer.getChannelData(0);
  for (let i = 0; i < bufLen; i++) data[i] = Math.random() * 2 - 1;

  noiseSource = audioCtx.createBufferSource();
  noiseSource.buffer = buffer;
  noiseSource.loop   = true;

  // Low-pass filter — frequency shifts with depth
  noiseFilter = audioCtx.createBiquadFilter();
  noiseFilter.type = 'lowpass';
  noiseFilter.frequency.value = 800;

  // LFO creates wave-like undulation
  lfoNode = audioCtx.createOscillator();
  lfoGain = audioCtx.createGain();
  lfoNode.frequency.value = 0.08;
  lfoGain.gain.value = 200;
  lfoNode.connect(lfoGain);
  lfoGain.connect(noiseFilter.frequency);
  lfoNode.start();

  noiseSource.connect(noiseFilter);
  noiseFilter.connect(masterGain);
  noiseSource.start();

  // Heartbeat oscillator — pulses in the Hadal zone
  heartbeatOsc = audioCtx.createOscillator();
  const hbGain = audioCtx.createGain();
  heartbeatOsc.type = 'sine';
  heartbeatOsc.frequency.value = 60;
  hbGain.gain.value = 0;
  heartbeatOsc.connect(hbGain);
  hbGain.connect(masterGain);
  heartbeatOsc.start();
  heartbeatOsc._gainNode = hbGain;
}

function startSound() {
  buildAudio();
  if (audioCtx.state === 'suspended') audioCtx.resume();
  soundEnabled = true;
  masterGain.gain.setTargetAtTime(0.3, audioCtx.currentTime, 0.6);
  soundIconOn.style.display  = 'block';
  soundIconOff.style.display = 'none';
}

function stopSound() {
  if (!audioCtx) return;
  soundEnabled = false;
  masterGain.gain.setTargetAtTime(0, audioCtx.currentTime, 0.6);
  soundIconOn.style.display  = 'none';
  soundIconOff.style.display = 'block';
}

soundToggle.addEventListener('click', () => {
  if (!soundEnabled) { startSound(); } else { stopSound(); }
});

// Update audio characteristics based on current depth (0–11034m)
function updateAudio(depth) {
  if (!audioCtx || !soundEnabled) return;
  const t = audioCtx.currentTime;

  // Filter cutoff: high (oceanic) at surface → very deep rumble at hadal
  const freq = 800 - (depth / 11034) * 720;
  noiseFilter.frequency.setTargetAtTime(Math.max(80, freq), t, 0.9);

  // Volume dips to whisper in hadal
  const vol = depth > 8000 ? 0.11 : 0.3;
  masterGain.gain.setTargetAtTime(vol, t, 1.3);

  // LFO slows as you descend
  lfoNode.frequency.setTargetAtTime(Math.max(0.02, 0.08 - depth / 200000), t, 1);

  // Heartbeat emerges in hadal
  if (heartbeatOsc && heartbeatOsc._gainNode) {
    const hbVol = depth > 8000 ? 0.55 : 0;
    heartbeatOsc._gainNode.gain.setTargetAtTime(hbVol, t, 2);
  }
}

/* ─────────────────────────────────────────
   5. WAVE CANVAS — surface section
───────────────────────────────────────── */
function initWaveCanvas() {
  const canvas = document.getElementById('waveCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  canvas.width  = window.innerWidth;
  canvas.height = 200;

  let offset = 0;
  const waves = [
    { amp:22, freq:0.011, speed:0.018, y:110, alpha:0.14 },
    { amp:15, freq:0.017, speed:0.030, y:135, alpha:0.22 },
    { amp: 8, freq:0.024, speed:0.050, y:158, alpha:0.33 },
  ];

  (function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    waves.forEach(w => {
      ctx.beginPath();
      ctx.moveTo(0, canvas.height);
      for (let x = 0; x <= canvas.width; x += 2) {
        const y = w.y + Math.sin(x * w.freq + offset * w.speed * 60) * w.amp;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(canvas.width, canvas.height);
      ctx.closePath();
      const g = ctx.createLinearGradient(0, 80, 0, canvas.height);
      g.addColorStop(0, `rgba(0,180,255,${w.alpha})`);
      g.addColorStop(1, 'rgba(0,60,160,0)');
      ctx.fillStyle = g;
      ctx.fill();
    });
    offset++;
    requestAnimationFrame(draw);
  })();

  window.addEventListener('resize', () => { canvas.width = window.innerWidth; });
}

/* ─────────────────────────────────────────
   6. BUBBLES
───────────────────────────────────────── */
function initBubbles() {
  const c = document.getElementById('bubblesContainer');
  if (!c) return;
  for (let i = 0; i < 30; i++) {
    const b = document.createElement('div');
    b.className = 'bubble';
    const s = Math.random() * 16 + 4;
    b.style.cssText = `
      width:${s}px; height:${s}px;
      left:${Math.random()*100}%;
      bottom:${Math.random()*20}%;
      animation-duration:${Math.random()*8+5}s;
      animation-delay:${Math.random()*7}s;
      opacity:${Math.random()*.45+.15};
    `;
    c.appendChild(b);
  }
}

/* ─────────────────────────────────────────
   7. BIOLUMINESCENCE
───────────────────────────────────────── */
function initBioluminescence() {
  const c = document.getElementById('bioluminescence');
  if (!c) return;
  const colours = ['#00ffff','#00ff99','#8844ff','#0099ff','#ff00ee','#00d4ff'];
  for (let i = 0; i < 52; i++) {
    const d   = document.createElement('div');
    d.className = 'bio-dot';
    const s   = Math.random() * 7 + 2;
    const col = colours[Math.floor(Math.random() * colours.length)];
    d.style.cssText = `
      width:${s}px; height:${s}px;
      left:${Math.random()*100}%;
      top:${Math.random()*100}%;
      background:${col};
      box-shadow:0 0 ${s*3}px ${col};
      animation-duration:${Math.random()*3.5+1}s;
      animation-delay:${Math.random()*4}s;
    `;
    c.appendChild(d);
  }
}

/* ─────────────────────────────────────────
   8. GENERIC PARTICLES
───────────────────────────────────────── */
function initParticles(id, count, colour, maxSize) {
  const c = document.getElementById(id);
  if (!c) return;
  for (let i = 0; i < count; i++) {
    const p = document.createElement('div');
    p.className = 'particle';
    const s = Math.random() * maxSize + 0.8;
    p.style.cssText = `
      width:${s}px; height:${s}px;
      left:${Math.random()*100}%;
      background:${colour};
      box-shadow:0 0 ${s*2}px ${colour};
      animation-duration:${Math.random()*14+8}s;
      animation-delay:${Math.random()*12}s;
      opacity:${Math.random()*.5+.2};
    `;
    c.appendChild(p);
  }
}

/* ─────────────────────────────────────────
   9. FLASHLIGHT — Midnight + Abyssal zones
───────────────────────────────────────── */
function initFlashlight() {
  const fl = document.getElementById('flashlight');
  document.addEventListener('mousemove', e => {
    fl.style.left = (e.clientX - 190) + 'px';
    fl.style.top  = (e.clientY - 190) + 'px';
  });

  const midnight = document.getElementById('sec-midnight');
  const abyssal  = document.getElementById('sec-abyssal');

  (function updateFlashlight() {
    const inMidnight = midnight.getBoundingClientRect().top < window.innerHeight &&
                       midnight.getBoundingClientRect().bottom > 0;
    const inAbyssal  = abyssal.getBoundingClientRect().top < window.innerHeight &&
                       abyssal.getBoundingClientRect().bottom > 0;
    fl.style.opacity = (inMidnight || inAbyssal) ? '1' : '0';
    requestAnimationFrame(updateFlashlight);
  })();
}

/* ─────────────────────────────────────────
   10. DEPTH & PRESSURE HUD
───────────────────────────────────────── */
const depthValueEl  = document.getElementById('depthValue');
const depthBarFill  = document.getElementById('depthBarFill');
const pressureArc   = document.getElementById('pressureArc');
const pressureValEl = document.getElementById('pressureValue');
const MAX_DEPTH     = 11034;

let currentDepth = 0;
let targetDepth  = 0;

function initDepthLoop() {
  (function loop() {
    currentDepth += (targetDepth - currentDepth) * 0.04;
    const d   = Math.round(currentDepth);
    const pct = d / MAX_DEPTH;

    depthValueEl.textContent           = d.toLocaleString() + 'm';
    depthBarFill.style.height          = (pct * 100) + '%';
    pressureArc.style.strokeDashoffset = 220 - 220 * pct;
    pressureValEl.textContent          = Math.round(1 + d / 10);

    updateAudio(d);
    requestAnimationFrame(loop);
  })();
}

/* ─────────────────────────────────────────
   11. SCROLL ENGINE
   - Updates depth target
   - Reveals section children
   - Fires narrative typing
   - Handles surface light parallax
   - Dims inactive sections
   - Updates depth progress bar
   - Triggers zone body class
   - Triggers ending sequence
───────────────────────────────────────── */
const sections        = document.querySelectorAll('.section');
const winH            = () => window.innerHeight;
const narrativesFired = new Set();
const impactFired     = { done: false };
const endingFired     = { done: false };
let   trenchAnimDone  = false;

const REVEAL_SELECTORS = [
  '.section-badge', '.section-title', '.section-body',
  '.creature-cards', '.pressure-display', '.anglerfish-zone',
  '.vent-scene', '.sonar-sweep', '.trench-depth-display',
  '.impact-grid', '.impact-statement',
].join(',');

function onScroll() {
  const scrollY = window.scrollY;
  const docH    = document.documentElement.scrollHeight;
  const scrollPct = scrollY / (docH - winH());
  targetDepth   = scrollPct * MAX_DEPTH;

  // Update top progress bar
  const pb = document.getElementById('depthProgressBar');
  if (pb) pb.style.width = (scrollPct * 100) + '%';

  sections.forEach(section => {
    const r      = section.getBoundingClientRect();
    const centre = r.top + r.height / 2;
    const inView = r.top < winH() * 0.82 && r.bottom > 0;
    const active = centre > winH() * 0.2 && centre < winH() * 0.8;

    // Dim inactive sections for cinematic focus
    section.classList.toggle('dimmed', !active);

    // Hadal vignette effect
    if (active) {
      if (section.id === 'sec-hadal') {
        document.body.classList.add('zone-hadal');
      } else {
        document.body.classList.remove('zone-hadal');
      }
    }

    if (inView) {
      // Reveal content children
      section.querySelectorAll(REVEAL_SELECTORS).forEach(el => el.classList.add('visible'));

      // Glitch titles when they enter view
      const titleEl = section.querySelector('.section-title');
      if (titleEl) activateGlitch(titleEl);

      // Reveal impact cards with stagger
      if (section.id === 'sec-impact') {
        section.querySelectorAll('.impact-card').forEach((card, i) => {
          setTimeout(() => {
            card.style.opacity = '1';
            card.style.transform = 'translateY(0)';
          }, i * 120);
        });
      }
    }

    if (active) {
      // Narrative bar — show only for the active zone, hide when leaving
      const nId  = 'narr-' + section.id.replace('sec-', '');
      const nBar = document.getElementById(nId);

      if (nBar) {
        // Hide all other narrative bars
        document.querySelectorAll('.narrative-bar').forEach(b => {
          if (b !== nBar) b.classList.remove('active');
        });

        if (!narrativesFired.has(nId)) {
          narrativesFired.add(nId);
          nBar.classList.add('active');
          typeNarrative(nBar);
        } else {
          nBar.classList.add('active');
        }
      }

      // Trench counter
      if (section.id === 'sec-hadal' && !trenchAnimDone) {
        trenchAnimDone = true;
        animateCounter(document.getElementById('trenchCounter'), 11034, 2000);
      }

      // Midnight pressure ring
      if (section.id === 'sec-midnight') {
        const pc = document.getElementById('pressureCircle');
        if (pc && pc.style.strokeDashoffset !== '110') {
          pc.style.transition = 'stroke-dashoffset 2.4s ease';
          pc.style.strokeDashoffset = '110';
        }
      }

      // Impact counters
      if (section.id === 'sec-impact' && !impactFired.done) {
        impactFired.done = true;
        section.querySelectorAll('.impact-number').forEach(el => {
          const target = parseInt(el.dataset.target, 10);
          animateCounterWithFlash(el, target, 1800);
        });
      }

      // Ending sequence
      if (section.id === 'sec-ending' && !endingFired.done) {
        endingFired.done = true;
        triggerEnding();
      }
    } else if (!active) {
      // Hide narrative bar when zone leaves active range
      const nId  = 'narr-' + section.id.replace('sec-', '');
      const nBar = document.getElementById(nId);
      if (nBar) nBar.classList.remove('active');
    }
  });

  // Surface-light parallax
  const sl = document.querySelector('.surface-light');
  if (sl) sl.style.transform = `translateX(-50%) translateY(${scrollY * 0.3}px)`;
}

/* ─────────────────────────────────────────
   12. NARRATIVE TYPING SYSTEM
───────────────────────────────────────── */
function typeNarrative(barEl) {
  const span = barEl.querySelector('.narr-text');
  if (!span) return;
  const text = span.dataset.text || '';
  span.textContent = '';
  let i = 0;
  const interval = setInterval(() => {
    span.textContent = text.slice(0, i);
    i++;
    if (i > text.length) clearInterval(interval);
  }, 36);
}

/* ─────────────────────────────────────────
   13. CREATURE CARD TILT + TOOLTIP
───────────────────────────────────────── */
document.querySelectorAll('.creature-card').forEach(card => {
  card.addEventListener('mousemove', e => {
    const r = card.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width  - 0.5;
    const y = (e.clientY - r.top)  / r.height - 0.5;
    card.style.transform = `translateY(-6px) rotateY(${x * 14}deg) rotateX(${-y * 14}deg)`;
  });
  card.addEventListener('mouseleave', () => {
    card.style.transform = 'translateY(0) rotateY(0) rotateX(0)';
  });
  card.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ') card.classList.toggle('focused');
  });
});

/* ─────────────────────────────────────────
   14. ANGLERFISH HOVER — fish swims in
───────────────────────────────────────── */
const anglerWrapper = document.getElementById('anglerWrapper');
const anglerBody    = document.getElementById('anglerBody');

if (anglerWrapper) {
  anglerWrapper.addEventListener('mouseenter', () => {
    anglerBody.style.opacity   = '1';
    anglerBody.style.transform = 'translateX(0)';
    spawnPrey(anglerWrapper);
  });
  anglerWrapper.addEventListener('mouseleave', () => {
    anglerBody.style.opacity   = '0';
    anglerBody.style.transform = 'translateX(-20px)';
  });
}

function spawnPrey(parent) {
  for (let i = 0; i < 6; i++) {
    const p = document.createElement('div');
    Object.assign(p.style, {
      position: 'absolute',
      width: '4px', height: '4px',
      background: 'rgba(150,255,100,0.9)',
      borderRadius: '50%',
      top:  (Math.random() * 80 - 40) + 'px',
      left: (Math.random() * 120 - 60) + 'px',
      transition: `all ${0.4 + Math.random() * 0.4}s ease`,
      pointerEvents: 'none',
      boxShadow: '0 0 6px rgba(150,255,100,0.8)',
    });
    parent.appendChild(p);
    requestAnimationFrame(() => {
      p.style.top  = '0px';
      p.style.left = '10px';
      p.style.opacity = '0';
    });
    setTimeout(() => p.remove(), 950);
  }
}

/* ─────────────────────────────────────────
   15. SONAR — click to pulse + reveal
───────────────────────────────────────── */
const sonarBg     = document.getElementById('sonarBg');
const hiddenItems = ['sh1','sh2','sh3'];
let   sonarClicked = false;

if (sonarBg) {
  sonarBg.addEventListener('click', () => {
    sonarBg.classList.remove('pulsing');
    void sonarBg.offsetWidth; // force reflow
    sonarBg.classList.add('pulsing');

    if (!sonarClicked) {
      sonarClicked = true;
      hiddenItems.forEach((id, i) => {
        const el = document.getElementById(id);
        if (el) setTimeout(() => el.classList.add('revealed'), i * 260);
      });
    } else {
      sonarClicked = false;
      hiddenItems.forEach(id => {
        const el = document.getElementById(id);
        if (el) el.classList.remove('revealed');
      });
    }
  });

  document.querySelectorAll('.sonar-blip').forEach(blip => {
    const label = blip.dataset.label;
    if (label) blip.setAttribute('title', label);
  });
}

/* ─────────────────────────────────────────
   16. IMPACT NUMBER COUNTERS
   With flash effect on each significant tick
───────────────────────────────────────── */
function animateCounter(el, target, duration) {
  const start = performance.now();
  (function step(now) {
    const elapsed = now - start;
    const pct     = Math.min(elapsed / duration, 1);
    const val     = Math.round(target * (1 - Math.pow(1 - pct, 3)));
    el.textContent = val.toLocaleString();
    if (pct < 1) requestAnimationFrame(step);
  })(start);
}

function animateCounterWithFlash(el, target, duration) {
  const start = performance.now();
  let lastVal = 0;
  (function step(now) {
    const elapsed = now - start;
    const pct     = Math.min(elapsed / duration, 1);
    const val     = Math.round(target * (1 - Math.pow(1 - pct, 3)));
    el.textContent = val.toLocaleString();

    // Flash on every ~10% jump
    if (val - lastVal >= Math.max(1, Math.floor(target * 0.1))) {
      lastVal = val;
      el.classList.add('flash');
      setTimeout(() => el.classList.remove('flash'), 150);
    }

    if (pct < 1) requestAnimationFrame(step);
  })(start);
}

/* ─────────────────────────────────────────
   17. CINEMATIC ENDING SEQUENCE
───────────────────────────────────────── */
function triggerEnding() {
  const el1    = document.getElementById('el1');
  const el2    = document.getElementById('el2');
  const divEl  = document.querySelector('.ending-divider');
  const el3    = document.getElementById('el3');
  const el4    = document.getElementById('el4');
  const act    = document.getElementById('endingActions');
  const hbWrap = document.getElementById('heartbeatWrap');
  const hbLine = document.getElementById('hbLine');

  const delays = [0, 950, 1700, 2600, 3500, 4400];

  setTimeout(() => el1   && el1.classList.add('show'),   delays[0]);
  setTimeout(() => el2   && el2.classList.add('show'),   delays[1]);
  setTimeout(() => divEl && divEl.classList.add('show'), delays[2]);
  setTimeout(() => el3   && el3.classList.add('show'),   delays[3]);
  setTimeout(() => el4   && el4.classList.add('show'),   delays[4]);
  setTimeout(() => act   && act.classList.add('show'),   delays[5]);

  // EKG heartbeat line draw
  setTimeout(() => {
    if (hbWrap) hbWrap.classList.add('visible');
    if (hbLine) hbLine.classList.add('animate');
  }, delays[3]);
}

/* ─────────────────────────────────────────
   18. DIVE + RESURFACE BUTTONS
───────────────────────────────────────── */
const diveBtn = document.getElementById('diveBtn');
if (diveBtn) {
  diveBtn.addEventListener('click', () => {
    const twilight = document.getElementById('sec-twilight');
    if (twilight) twilight.scrollIntoView({ behavior: 'smooth' });

    // Auto-start sound — this is a direct user gesture, browser allows it
    startSound();
  });
}

const resurfaceBtn = document.getElementById('resurfaceBtn');
if (resurfaceBtn) {
  resurfaceBtn.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });

    // Reset all animated state for a fresh experience
    trenchAnimDone   = false;
    endingFired.done = false;
    impactFired.done = false;
    narrativesFired.clear();

    document.querySelectorAll('.ending-line,.ending-big,.ending-sub,.ending-divider,.ending-actions')
      .forEach(el => el.classList.remove('show'));
    document.querySelectorAll('.sonar-hidden')
      .forEach(el => el.classList.remove('revealed'));
    document.querySelectorAll('.narrative-bar')
      .forEach(el => el.classList.remove('active'));
    document.querySelectorAll('.section-title')
      .forEach(el => el.classList.remove('glitch-active'));
    document.querySelectorAll('.impact-card')
      .forEach((card, i) => {
        card.style.opacity = '0';
        card.style.transform = 'translateY(20px)';
      });

    sonarClicked = false;
    document.body.classList.remove('zone-hadal');

    // Reset pressure circle
    const pc = document.getElementById('pressureCircle');
    if (pc) {
      pc.style.transition = 'none';
      pc.style.strokeDashoffset = '440';
    }
  });
}
