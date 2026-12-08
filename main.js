import { animate, createTimeline, stagger, svg, utils } from './vendor/anime.esm.min.js';

/* ==========================================================
   1. YOUR POEM GOES HERE
   ----------------------------------------------------------
   text : one line of the poem
   draw : which part of the drawing appears with this line
          (the data-part name of a <g class="ink"> in index.html),
          "window" for a glowing .window element, or null
   hold : how long the line stays on screen (milliseconds)
   ========================================================== */
const poem = [
  { text: '[ poem line 1 ]', draw: 'frame', hold: 1500 },
  { text: '[ poem line 2 ]', draw: null,    hold: 1500 },
  { text: '[ poem line 3 ]', draw: null,    hold: 0 }, // last line stays
];

/* ==========================================================
   2. Elements
   ========================================================== */
const $ = (s) => document.querySelector(s);
const intro = $('#intro');
const film = $('#film');
const poemBox = $('#poem');
const ending = $('#ending');
const controls = $('#controls');
const scrubber = $('#scrubber');
const timeLabel = $('#time');
const toggleBtn = $('#toggleBtn');
const toggleIcon = $('#toggleIcon');

const ICON_PAUSE = 'M7 5h4v14H7zM13 5h4v14h-4z';
const ICON_PLAY = 'M8 5v14l11-7z';
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* Split a string into <span class="word"> elements */
function splitWords(el, text) {
  el.textContent = '';
  text.split(' ').forEach((w, i, arr) => {
    const span = document.createElement('span');
    span.className = 'word';
    span.textContent = i < arr.length - 1 ? w + ' ' : w;
    el.appendChild(span);
  });
  return el.querySelectorAll('.word');
}

/* Build one stacked line per poem line */
const lineEls = poem.map((p) => {
  const line = document.createElement('p');
  line.className = 'line';
  poemBox.appendChild(line);
  return { el: line, words: splitWords(line, p.text) };
});

/* Make every brush stroke "drawable" (starts fully hidden) */
const strokes = {};
document.querySelectorAll('.ink').forEach((g) => {
  strokes[g.dataset.part] = svg.createDrawable(g.querySelectorAll('path'));
});

/* ==========================================================
   3. Intro title animation (plays on page load)
   ========================================================== */
const title = $('#title');
const titleChars = [...title.textContent].map((c) => {
  const s = document.createElement('span');
  s.className = 'ch';
  s.textContent = c === ' ' ? ' ' : c;
  return s;
});
title.textContent = '';
titleChars.forEach((s) => title.appendChild(s));

if (!reduceMotion) {
  animate(titleChars, {
    opacity: [0, 1], y: [40, 0], rotate: [-8, 0],
    delay: stagger(70, { start: 300 }), duration: 1100, ease: 'outExpo',
  });
  animate(['.eyebrow', '.byline', '#startBtn'], {
    opacity: [0, 1], y: [12, 0],
    delay: stagger(150, { start: 900 }), duration: 900, ease: 'outQuad',
  });
}

/* ==========================================================
   4. The film: one timeline, played like a video
   ========================================================== */
const tl = createTimeline({
  autoplay: false,
  defaults: { ease: 'outQuad' },
  onUpdate: syncControls,
  onComplete: syncControls,
});

// film fades in
tl.add(film, { opacity: [0, 1], duration: 900 }, 0);

let t = 1200; // cursor in milliseconds
poem.forEach((p, i) => {
  const { words } = lineEls[i];

  // a) the drawing for this line
  if (p.draw === 'window') {
    tl.add('.window', { opacity: [0, 1, 0.6, 1], duration: 1400, ease: 'inOutSine' }, t + 600);
  } else if (p.draw && strokes[p.draw]) {
    tl.add(strokes[p.draw], {
      draw: ['0 0', '0 1'],
      duration: 1800, delay: stagger(280), ease: 'inOutSine',
    }, t);
  }

  // b) words drift in like ink soaking into paper
  const inStart = t + 400;
  const inDur = 700 + (words.length - 1) * 110;
  tl.add(words, {
    opacity: [0, 1], y: [14, 0], filter: ['blur(6px)', 'blur(0px)'],
    delay: stagger(110), duration: 700,
  }, inStart);

  // c) fade out (except the last line)
  const isLast = i === poem.length - 1;
  if (!isLast) {
    const outStart = inStart + inDur + p.hold;
    tl.add(words, {
      opacity: [1, 0], y: [0, -10], filter: ['blur(0px)', 'blur(4px)'],
      delay: stagger(35), duration: 500, ease: 'inQuad',
    }, outStart);
    t = outStart + 350;
  } else {
    t = inStart + inDur + 1200;
  }
});

// ending card
tl.add(ending, { opacity: [0, 1], y: [10, 0], duration: 900 }, t);

/* ==========================================================
   5. Video-style controls
   ========================================================== */
function fmt(ms) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

let scrubbing = false;
function syncControls() {
  if (!scrubbing) scrubber.value = Math.round(tl.progress * 1000);
  timeLabel.textContent = fmt(tl.currentTime);
  const playing = !tl.paused && tl.progress < 1;
  toggleIcon.setAttribute('d', playing ? ICON_PAUSE : ICON_PLAY);
  toggleBtn.setAttribute('aria-label', playing ? 'Pause' : 'Play');
  ending.classList.toggle('show', tl.progress > 0.97);
}

function togglePlay() {
  if (tl.progress >= 1) tl.restart();
  else if (tl.paused) tl.play();
  else tl.pause();
  syncControls();
}

toggleBtn.addEventListener('click', togglePlay);
$('#restartBtn').addEventListener('click', () => { tl.restart(); syncControls(); });
$('#replayBtn').addEventListener('click', () => { tl.restart(); syncControls(); });
$('#moreBtn').addEventListener('click', (e) => e.preventDefault());

let wasPlaying = false;
scrubber.addEventListener('pointerdown', () => { scrubbing = true; wasPlaying = !tl.paused; tl.pause(); });
scrubber.addEventListener('input', () => { tl.seek((scrubber.value / 1000) * tl.duration); syncControls(); });
scrubber.addEventListener('change', () => { scrubbing = false; if (wasPlaying) tl.play(); syncControls(); });

document.addEventListener('keydown', (e) => {
  if (controls.hidden || e.target === scrubber) return;
  if (e.code === 'Space') { e.preventDefault(); togglePlay(); }
  if (e.key === 'r' || e.key === 'R') { tl.restart(); syncControls(); }
});

/* ==========================================================
   6. Start button: title card out, film in
   ========================================================== */
$('#startBtn').addEventListener('click', () => {
  film.style.visibility = 'visible';
  controls.hidden = false;

  if (reduceMotion) {
    // no motion: show the finished piece straight away
    intro.style.display = 'none';
    tl.seek(tl.duration);
    syncControls();
    return;
  }

  animate(intro, {
    opacity: [1, 0], y: [0, -24], duration: 700, ease: 'inQuad',
    onComplete: () => { intro.style.display = 'none'; tl.play(); },
  });
});
