# Le Poems home page: the firelit library

## Intent
The home page is a single dark library room lit only by a fireplace. Each poem is a book on the
shelf. Picking a book pulls it off the shelf, opens it right there in the room, and plays the
drawn-poem animation inside its pages. The site should feel like a quiet place to wander and read.

## Goals
- One room as the whole home page: arched shelves on both sides, a stone fireplace in the centre,
  "Le Poems" and a tagline in a frame above the mantel, small navigation at the top.
- Poem books stand out from the decorative filler books (brighter spine, gilt bands, ribbon).
- Clicking a poem book: it flies to the centre, grows into a cover, the cover swings open. The back
  of the cover becomes the left page (the drawing), the right page holds the poem lines.
- The poem plays as an anime.js timeline: drawing traces itself, lines appear one by one and stay.
- Video-style controls inside the book: play/pause, restart, scrubber, time. "Close book" and
  Escape reverse the animation and put the book back on the shelf.

## Non-goals
- Real poems or real drawings (placeholders only for now).
- Sound, a separate reading page, a CMS.

## Anti-goals
- Filler books that look clickable but do nothing.
- Losing keyboard focus after the book closes.

## Approaches considered
1. **Book opens in place over the dimmed room (picked by the user).** Keeps the reader in the room.
2. Separate reading page per poem: simpler, shareable links, but breaks the room's spell.
3. Camera zoom into the shelf: most cinematic, much heavier to build and to make accessible.

## Decisions
- Plain HTML/CSS/JS + anime.js v4 (vendored), no build step, as the repo already is.
- Room drawn as one SVG (viewBox 680 x 440) scaled to fit; filler books generated in JS and lit
  by distance from the fire.
- Poem data lives in `poems.js` (title, spine colour, lines, drawing, which line triggers which
  drawing part).
- The open book behaves as a modal dialog: role `dialog`, focus moves to "Close book", focus is
  trapped, the room is inert, Escape closes, focus returns to the book's spine.
- Reduced motion: no flicker or embers; the book opens without flight and the poem shows complete.
- Narrow screens (under 700 px): the room scales down and a "On the shelf" list of poems appears
  below it, so the books can still be picked comfortably.

## Left to the builder
Exact timings, ember count, sizes of the open book.
