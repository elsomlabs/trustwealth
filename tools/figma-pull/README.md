# Figma → site pipeline (Home page, desktop)

Turns the TrustWealth-2 Figma file (key `o4MUjC6MITsh0olRWjWBZG`) into the two absolutely positioned
"canvas" sections of `index.html`: `section.cv--page` (Figma Home frame, y 0–4113) and `section.cv--tail`
(the journey frame `105:2`). Everything else on the page (stack, coast band, testimonials, footer, phone
layout) is hand-written HTML/CSS.

## Files
- `dumpcall.js` – Figma Plugin API script (run with the Figma MCP `use_figma` tool). Set `IDS` at the top to the
  node ids to dump; it returns JSON of every layer (position, size, fills, strokes, radius, effects, text
  segments) plus SVG exports of vector layers. Large dumps: split into several calls and save each to a file.
- `fpcall.js` – same dump, but returns only a short hash per layer. Compare the hashes with the saved dumps to
  find exactly which layers changed in Figma, without downloading everything.
- `data/` – the dumps the current page was built from:
  - `p5-hero.json` – hero `24:2` (Brooks Macdonald logo tile already patched in) + its SVGs
  - `p8-rest.json` – meet `68:27`, show `68:35`, wrap/calculator `24:3`, canvas vectors `58:493`/`58:494`
  - `p5-panels.json` – How I Can Help panels 2–5 (`68:99`, `68:160`, `68:203`, `68:248`)
  - `p5-svg.json` – extra SVG exports
  - `p7-journey.json` – journey frame `105:2`
  - `p9-new.json` – coast image `63:597`, testimonials `120:2`, footer `10:44` (reference only; those are coded by hand)
- `gen6.py` – reads `data/`, writes `cv-page.html` and `cv-tail.html`. Image fills are mapped to files in
  `assets/img` by Figma image hash (table `IMG` in the script – add new hashes there when images are added).
- `overlays/jr2..6.svg` – gold pulsing dashed lines laid over journey images 2–6 (injected by gen6.py).
- `dashes.py` – builds those overlays from an image: `python3 dashes.py ../../assets/img/journey-4.webp overlays/jr4.svg 34 245`
  (args: image, output, link distance, brightness threshold). Used: 2 & 3 default, 4: 34/245, 5: 30/240, 6: 42/242.
- `splice.py` – puts the generated sections into `../../index.html`.

## Pull steps
1. Fingerprint the Figma sections with `fpcall.js`; compare with `data/` to find what changed.
2. Re-dump the changed frames with `dumpcall.js` and save over the matching file in `data/`.
3. `python3 gen6.py && python3 splice.py`
4. Check the page at 2560, 1440 and 375 wide, update the artifact, push.

Notes: node `58:494` is mirrored in Figma and is forced to x=1880 in gen6.py. Text that shows no soft wraps in
Figma is set to nowrap. Requires Python 3 (dashes.py also needs numpy, opencv-python, Pillow).
