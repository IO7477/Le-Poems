/* ==========================================================
   POEMS ON THE SHELF
   ----------------------------------------------------------
   Each poem becomes one bright book on the shelf.

   title  : shown on the spine tooltip, the cover and the page
   color  : spine and cover colour
   shelf  : where the book stands: { side: 'left' | 'right', row: 0-4, slot: 0-1 }
   art    : the drawing, as SVG markup for a 400 x 500 page.
            Wrap each set of strokes in <g class="ink" data-part="name">.
   lines  : the poem. "draw" names the part of the drawing that
            traces itself when that line appears (or null).
   ========================================================== */

const placeholderArt = `
  <g class="ink" data-part="frame">
    <path d="M40,40 L360,40 L360,460 L40,460 Z" />
    <path d="M40,40 L360,460" class="thin" />
    <path d="M360,40 L40,460" class="thin" />
  </g>
  <text class="art-label" x="200" y="256" text-anchor="middle">[ drawing goes here ]</text>
`;

const placeholderLines = [
  { text: '[ poem line 1 ]', draw: 'frame' },
  { text: '[ poem line 2 ]', draw: null },
  { text: '[ poem line 3 ]', draw: null },
  { text: '[ poem line 4 ]', draw: null },
];

export const poems = [
  {
    id: 'poem-1',
    title: '[ poem title 1 ]',
    color: '#9c3b2e',
    shelf: { side: 'left', row: 1, slot: 0 },
    art: placeholderArt,
    lines: placeholderLines,
  },
  {
    id: 'poem-2',
    title: '[ poem title 2 ]',
    color: '#2f5a46',
    shelf: { side: 'right', row: 2, slot: 0 },
    art: placeholderArt,
    lines: placeholderLines,
  },
  {
    id: 'poem-3',
    title: '[ poem title 3 ]',
    color: '#3b4a8a',
    shelf: { side: 'left', row: 3, slot: 1 },
    art: placeholderArt,
    lines: placeholderLines,
  },
];
