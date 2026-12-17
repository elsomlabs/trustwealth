# Figma build tools for TrustWealth-2

Scratch branch. Not part of the live site (that is `main`).

How the pages in Figma file TrustWealth-2 (key o4MUjC6MITsh0olRWjWBZG) were built:

1. `tools/run.py`: opens each page of the site (checkout of `main`, served locally) in Playwright at 2560 wide, runs `depseudo.js` (turns ::before/::after into real elements) and `extract.js` (dumps every box, text run, image and SVG with positions) to `json/NN.json`. Uses the local `bsd.woff2` / `geist.woff2` so text wraps exactly as on the site.
2. `tools/compact.py` then `tools/final.py`: shrink the dumps into `compact2.json` (here saved as `page-data.json`). Shared sections (nav, proc, closer, foot) become `{"t":"C"}` clone markers. `final.py NN` prints one page; `dense.py NN` prints a post page as readable lines.
3. `tools/lib.js`: the builder. It is also stored in Figma in the hidden locked text layer `_builder` (x -30000). Each `use_figma` call runs:
   `const L = await figma.getNodeByIdAsync('6:2'); const api = new Function('figma', L.characters + '\nreturn { buildPage };')(figma); return await api.buildPage(P, index);`
   with the page's data typed inline as `P` (use_figma code can't be loaded from a file, and the sandbox can't reach Figma's upload URLs).
4. After building, each page frame was converted to a vertical auto-layout stack of full-width sections (nav absolute on top), and images were filled by copying image hashes onto layers named `img: <file>`.

Page index / x position: index × 3160. Still to build: 13 How To Review Your Pension Before Retirement, 14 Cookies, 15 Privacy Policy, 16 Complaints Procedure, 17 404. New pages also need the section-stacking step and the image fills.
