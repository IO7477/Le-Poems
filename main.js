import { animate, createTimeline, stagger, svg, utils } from './vendor/anime.esm.min.js';
import { poems } from './poems.js';

const $ = (s) => document.querySelector(s);
const NS = 'http://www.w3.org/2000/svg';
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const site = $('#site');
const live = $('#live');
const veil = $('#veil');
const book = $('#book');
const cover = $('#cover');
const closeBtn = $('#closeBtn');
const toggleBtn = $('#toggleBtn');
const toggleIcon = $('#toggleIcon');
const scrubber = $('#scrubber');
const timeLabel = $('#time');
const fin = $('#fin');

const ICON_PAUSE = 'M7 5h4v14H7zM13 5h4v14h-4z';
const ICON_PLAY = 'M8 5v14l11-7z';

/* ==========================================================
   1. Shelves: filler books + poem books
   ========================================================== */
const FILLER = ['#7a2e2a', '#2f4a3a', '#3b3f6b', '#8a6a2f', '#5a3a2a', '#6e2f4a', '#b8a27a', '#41566b', '#5b3a5a'];
let seed = 42;
const rand = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;

const ROWS = {
  left: Array.from({ length: 5 }, (_, i) => ({ x: 62, y: 120 + i * 50, w: 150, h: 40 })),
  right: Array.from({ length: 5 }, (_, i) => ({ x: 468, y: 120 + i * 50, w: 150, h: 40 })),
};
const EXTRA_ROWS = [
  { x: 150, y: 66, w: 110, h: 34 },
  { x: 420, y: 66, w: 110, h: 34 },
  { x: 268, y: 58, w: 144, h: 30 },
];
const POEM_W = 13;
const slotX = (row, slot) => row.x + 30 + slot * 70;

function lightAt(x, y) {
  const d = Math.hypot(x - 340, y - 330);
  return Math.max(0.22, 1 - d / 420);
}

function fillerRow(row, reserved) {
  const { x, y, w, h } = row;
  const lit = lightAt(x + w / 2, y);
  let out = `<rect x="${x - 4}" y="${y - 2}" width="${w + 8}" height="${h + 4}" fill="#2a1d14"/>`;
  let cx = x + 2;
  while (cx < x + w - 6) {
    const hit = reserved.find((r) => cx + 14 > r.from && cx < r.to);
    if (hit) { cx = hit.to + 1; continue; }
    const bw = 6 + rand() * 8;
    const bh = h * (0.68 + rand() * 0.3);
    if (cx + bw > x + w - 1) break;
    if (reserved.some((r) => cx + bw > r.from && cx < r.to)) { cx += 2; continue; }
    const c = FILLER[Math.floor(rand() * FILLER.length)];
    out += `<rect x="${cx.toFixed(1)}" y="${(y + h - bh).toFixed(1)}" width="${bw.toFixed(1)}" height="${bh.toFixed(1)}" fill="${c}" opacity="${lit.toFixed(2)}"/>`;
    if (rand() < 0.5) out += `<rect x="${(cx + 1).toFixed(1)}" y="${(y + h - bh + 4).toFixed(1)}" width="${(bw - 2).toFixed(1)}" height="1.2" fill="#d9b56a" opacity="${(lit * 0.7).toFixed(2)}"/>`;
    cx += bw + 1;
  }
  out += `<rect x="${x - 6}" y="${y + h}" width="${w + 12}" height="5" fill="#4a3220"/>`;
  return out;
}

function buildShelves() {
  let out = '';
  for (const side of ['left', 'right']) {
    ROWS[side].forEach((row, i) => {
      const reserved = poems
        .filter((p) => p.shelf.side === side && p.shelf.row === i)
        .map((p) => ({ from: slotX(row, p.shelf.slot) - 2, to: slotX(row, p.shelf.slot) + POEM_W + 2 }));
      out += fillerRow(row, reserved);
    });
  }
  EXTRA_ROWS.forEach((row) => { out += fillerRow(row, []); });
  $('#shelves').innerHTML = out;
}

const spineEls = new Map(); // poem id -> <g>

function buildPoemBooks() {
  const layer = $('#poemBooks');
  poems.forEach((p) => {
    const row = ROWS[p.shelf.side][p.shelf.row];
    const x = slotX(row, p.shelf.slot);
    const h = row.h * 0.94;
    const y = row.y + row.h - h;

    const g = document.createElementNS(NS, 'g');
    g.setAttribute('class', 'pbook');
    g.setAttribute('role', 'button');
    g.setAttribute('tabindex', '0');
    g.setAttribute('aria-label', `Open ${p.title}`);
    g.dataset.id = p.id;
    g.innerHTML = `
      <g class="spine">
        <rect class="spine-body" x="${x}" y="${y}" width="${POEM_W}" height="${h}" rx="1" fill="${p.color}"/>
        <rect x="${x}" y="${y + 4}" width="${POEM_W}" height="1.6" fill="#e2bd6e"/>
        <rect x="${x}" y="${y + 7}" width="${POEM_W}" height="0.8" fill="#e2bd6e"/>
        <rect x="${x}" y="${y + h - 6}" width="${POEM_W}" height="1.6" fill="#e2bd6e"/>
        <rect x="${x + 3}" y="${y + 13}" width="${POEM_W - 6}" height="${h - 24}" fill="none" stroke="#e2bd6e" stroke-width=".6" opacity=".8"/>
        <path d="M${x + POEM_W - 4},${y + h} v7 l2,-2 l2,2 v-7z" fill="#c43c3c"/>
      </g>
      <rect class="ring" x="${x - 3}" y="${y - 3}" width="${POEM_W + 6}" height="${h + 6}" rx="2"/>`;
    g.addEventListener('click', () => openBook(p, g));
    g.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openBook(p, g); }
    });
    g.addEventListener('mouseenter', () => showTip(p, x, y));
    g.addEventListener('focus', () => showTip(p, x, y));
    g.addEventListener('mouseleave', hideTip);
    g.addEventListener('blur', hideTip);
    layer.appendChild(g);
    spineEls.set(p.id, g);
  });
}

function buildList() {
  const ul = $('#poemList');
  if (!poems.length) {
    $('#emptyShelf').hidden = false;
    $('#hint').textContent = 'the shelves are waiting for poems';
    return;
  }
  poems.forEach((p) => {
    const li = document.createElement('li');
    const b = document.createElement('button');
    b.type = 'button';
    b.innerHTML = `<span class="swatch" style="background:${p.color}"></span><span></span>`;
    b.lastChild.textContent = p.title;
    b.addEventListener('click', () => openBook(p, b));
    li.appendChild(b);
    ul.appendChild(li);
  });
}

/* tooltip */
const tip = $('#tip');
const tipText = $('#tipText');
const tipBg = $('#tipBg');
function showTip(p, x, y) {
  tipText.textContent = p.title;
  const w = tipText.getComputedTextLength() + 18;
  tipBg.setAttribute('width', w);
  const tx = Math.min(Math.max(x + POEM_W / 2 - w / 2, 8), 680 - w - 8);
  tip.setAttribute('transform', `translate(${tx} ${Math.max(y - 30, 48)})`);
  tip.classList.add('show');
}
function hideTip() { tip.classList.remove('show'); }

/* embers */
function startEmbers() {
  if (reduceMotion) return;
  const layer = $('#embers');
  for (let i = 0; i < 9; i++) {
    const c = document.createElementNS(NS, 'circle');
    c.setAttribute('cx', 340 + utils.random(-22, 22));
    c.setAttribute('cy', 330);
    c.setAttribute('r', utils.random(0.6, 1.6, 1));
    c.setAttribute('opacity', 0);
    layer.appendChild(c);
    const rise = () => animate(c, {
      translateY: [0, -utils.random(60, 150)],
      translateX: [0, utils.random(-18, 18)],
      opacity: [0, 0.95, 0],
      duration: utils.random(2000, 3600),
      delay: utils.random(0, 1800),
      ease: 'outSine',
      onComplete: rise,
    });
    rise();
  }
}

/* ==========================================================
   2. The open book
   ========================================================== */
let state = 'closed'; // closed | opening | open | closing
let current = null;   // { poem, trigger }
let poemTl = null;
let motionTl = null;

function bookLayout() {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  let cw = Math.min(400, (vw - 24) / 2);
  const tall = vw < 700 ? 2.3 : 1.38; // narrow screens: taller pages
  let h = Math.min(cw * tall, vh - 110);
  if (h < cw * 1.15) cw = h / 1.15;
  return { cw, h, left: (vw - cw * 2) / 2, top: (vh - h) / 2 + 22 };
}

function placeBook(L) {
  Object.assign(book.style, {
    left: `${L.left}px`, top: `${L.top}px`, width: `${L.cw * 2}px`, height: `${L.h}px`,
  });
}

/* transform that squeezes the closed cover onto the trigger's rectangle */
function fromTrigger(L, el) {
  const target = el.querySelector?.('.spine-body') || el;
  const r = target.getBoundingClientRect();
  const scaleX = Math.max(r.width / L.cw, 0.01);
  const scaleY = Math.max(r.height / L.h, 0.01);
  return {
    x: r.left - L.left - L.cw * scaleX,
    y: r.top - L.top,
    scaleX, scaleY,
  };
}

function fillBook(p) {
  $('#coverFront').style.background = p.color;
  $('#coverTitle').textContent = p.title;
  $('#bookTitle').textContent = p.title;
  $('#art').innerHTML = p.art;
  const box = $('#poemLines');
  box.textContent = '';
  p.lines.forEach((line) => {
    const el = document.createElement('p');
    line.text.split(' ').forEach((w, i, arr) => {
      const s = document.createElement('span');
      s.className = 'word';
      s.textContent = i < arr.length - 1 ? `${w} ` : w;
      el.appendChild(s);
    });
    box.appendChild(el);
  });
}

function openBook(p, trigger) {
  if (state !== 'closed') return;
  state = 'opening';
  current = { poem: p, trigger };
  hideTip();
  fillBook(p);

  const L = bookLayout();
  placeBook(L);
  book.hidden = false;
  veil.hidden = false;
  site.inert = true;
  spineEls.get(p.id)?.classList.add('is-out');

  buildPoemTimeline(p);
  live.textContent = `${p.title} is open.`;

  if (reduceMotion) {
    utils.set(book, { x: 0, y: 0, scaleX: 1, scaleY: 1 });
    utils.set(cover, { rotateY: -180 });
    utils.set(veil, { opacity: 0.7 });
    utils.set(closeBtn, { opacity: 1 });
    poemTl.seek(poemTl.duration);
    state = 'open';
    syncControls();
    closeBtn.focus();
    return;
  }

  const start = fromTrigger(L, trigger);
  utils.set(book, start);
  utils.set(cover, { rotateY: 0 });
  utils.set(closeBtn, { opacity: 0 });
  closeBtn.focus({ preventScroll: true });

  motionTl = createTimeline({
    onComplete: () => {
      state = 'open';
      poemTl.play();
    },
  });
  motionTl
    .add(veil, { opacity: [0, 0.7], duration: 700, ease: 'outQuad' }, 0)
    .add(book, { x: 0, y: 0, scaleX: 1, scaleY: 1, duration: 950, ease: 'inOutCubic' }, 0)
    .add(cover, { rotateY: [0, -180], duration: 1050, ease: 'inOutSine' }, 950)
    .add(closeBtn, { opacity: [0, 1], duration: 400, ease: 'outQuad' }, 1700);
}

function closeBook() {
  if (state !== 'open' && state !== 'opening') return;
  state = 'closing';
  motionTl?.pause();
  poemTl?.pause();
  const { poem, trigger } = current;

  const finish = () => {
    book.hidden = true;
    veil.hidden = true;
    site.inert = false;
    spineEls.get(poem.id)?.classList.remove('is-out');
    poemTl = null;
    state = 'closed';
    live.textContent = `${poem.title} is back on the shelf.`;
    // focus back to what opened it; if that is not visible (list on desktop), the spine
    const back = trigger.offsetParent !== null || trigger instanceof SVGElement ? trigger : spineEls.get(poem.id);
    back?.focus({ preventScroll: false });
  };

  if (reduceMotion) { finish(); return; }

  const L = bookLayout();
  const end = fromTrigger(L, trigger);
  motionTl = createTimeline({ onComplete: finish });
  motionTl
    .add(closeBtn, { opacity: 0, duration: 200 }, 0)
    .add(cover, { rotateY: 0, duration: 800, ease: 'inOutSine' }, 0)
    .add(book, { ...end, duration: 800, ease: 'inOutCubic' }, 750)
    .add(veil, { opacity: 0, duration: 600, ease: 'inQuad' }, 900);
}

/* ==========================================================
   3. The poem inside the book
   ========================================================== */
function buildPoemTimeline(p) {
  const art = $('#art');
  const parts = {};
  art.querySelectorAll('.ink').forEach((g) => {
    parts[g.dataset.part] = svg.createDrawable(g.querySelectorAll('path'));
  });
  const lineEls = [...document.querySelectorAll('#poemLines p')];
  lineEls.forEach((el) => utils.set(el.querySelectorAll('.word'), { opacity: 0 }));
  utils.set(fin, { opacity: 0 });

  poemTl = createTimeline({ autoplay: false, onUpdate: syncControls, onComplete: syncControls });
  let t = 0;
  p.lines.forEach((line, i) => {
    const words = lineEls[i].querySelectorAll('.word');
    if (line.draw && parts[line.draw]) {
      poemTl.add(parts[line.draw], { draw: ['0 0', '0 1'], duration: 1800, delay: stagger(260), ease: 'inOutSine' }, t);
    }
    const inStart = t + 300;
    const inDur = 700 + (words.length - 1) * 110;
    poemTl.add(words, {
      opacity: [0, 1], y: [10, 0], filter: ['blur(5px)', 'blur(0px)'],
      delay: stagger(110), duration: 700, ease: 'outQuad',
    }, inStart);
    t = inStart + inDur + 900;
  });
  poemTl.add(fin, { opacity: [0, 1], duration: 900, ease: 'outQuad' }, t);
  syncControls();
}

const fmt = (ms) => {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

let scrubbing = false;
function syncControls() {
  if (!poemTl) return;
  if (!scrubbing) scrubber.value = Math.round(poemTl.progress * 1000);
  timeLabel.textContent = fmt(poemTl.currentTime);
  const playing = !poemTl.paused && poemTl.progress < 1;
  toggleIcon.setAttribute('d', playing ? ICON_PAUSE : ICON_PLAY);
  toggleBtn.setAttribute('aria-label', playing ? 'Pause poem' : 'Play poem');
}

toggleBtn.addEventListener('click', () => {
  if (!poemTl || state !== 'open') return;
  if (poemTl.progress >= 1) poemTl.restart();
  else if (poemTl.paused) poemTl.play();
  else poemTl.pause();
  syncControls();
});
$('#restartBtn').addEventListener('click', () => {
  if (!poemTl || state !== 'open') return;
  poemTl.restart();
  syncControls();
});

let wasPlaying = false;
scrubber.addEventListener('pointerdown', () => {
  if (!poemTl) return;
  scrubbing = true; wasPlaying = !poemTl.paused; poemTl.pause();
});
scrubber.addEventListener('input', () => {
  if (!poemTl) return;
  poemTl.seek((scrubber.value / 1000) * poemTl.duration);
  syncControls();
});
scrubber.addEventListener('change', () => {
  if (!poemTl) return;
  scrubbing = false;
  if (wasPlaying && state === 'open') poemTl.play();
  syncControls();
});

/* ==========================================================
   4. Dialog behaviour: close, Escape, focus trap, resize
   ========================================================== */
closeBtn.addEventListener('click', closeBook);
veil.addEventListener('click', closeBook);

document.addEventListener('keydown', (e) => {
  if (book.hidden) return;
  if (e.key === 'Escape') { e.preventDefault(); closeBook(); return; }
  if (e.key === 'Tab') {
    const f = [...book.querySelectorAll('button, input')].filter((el) => !el.disabled);
    const first = f[0];
    const last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    else if (!book.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
  }
});

window.addEventListener('resize', () => {
  if (state === 'open') placeBook(bookLayout());
});

/* ==========================================================
   5. Start
   ========================================================== */
buildShelves();
buildPoemBooks();
buildList();
startEmbers();
if (!reduceMotion) {
  animate('.room-wrap', { opacity: [0, 1], duration: 1400, ease: 'outQuad' });
}
