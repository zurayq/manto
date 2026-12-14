
# Mantık Lab

An independent educational adaptation of [CircuitPlan](https://github.com/boraiks/circuitplan.com)
at e8f20493eeba91e41ca26cb449b6672ad5773287. Original copyright (C) 2026 boraiks.
Modifications: the bilingual-identifiable Turkish lab interface, transcribed experiments 8–13,
laboratory SVG map, logical truth tables and latch state, route and Vercel build packaging.
AGPL-3.0-only. The original name and logo are not used for this application. Exact corresponding
source is offered in the footer at `/source.tar.gz`; preserve that link on any network deployment.
No original lab PDF, user data, secrets, hosted API, analytics or paid services are bundled.

## Run and deploy
- To open the included built site on your computer, run `node preview.mjs` and open http://127.0.0.1:4173. No download of dependencies is needed for this preview.
- For source development and rebuilding, use Node >=22.18 and run `npm ci`.
- `npm run dev` serves the Vite development site.
- `npm run test:lab` runs the core lab checks and ten separate accuracy checks for each experiment. See [Mantık Lab verification](docs/mantik-lab-verification.md).
- `npm run build` type-checks and builds `web/dist` with the static home, six experiment pages, source and license.
- On Vercel use the repository root and the included `vercel.json`. Start with Preview; check all six deep links and both views before assigning a production domain. No keys are required.

## Accuracy notes

Source: user-provided 2026–27 Mantıksal Tasarım ve Uygulamaları lab handout, printed pp. 9–14.
Both map and 3D consume the same CircuitPlan Placement, and the upstream independent placement
validator runs before either is shown. The manual's 390 Ω LED branches are represented as drawn.
Pin-14/7 power, decoupling and tied unused inputs are explicitly added in the physical plan.

- No. 11: the printed A/B junction is treated as one input; never attach opposing rails to it.
  The manual lists nine LEDs and resistors, but eight branches are drawn. It is not presented
  as a conventional independently-selectable demultiplexer.
- No. 12: Q/Q′ markings and their resulting polarity follow the source drawing. Redundant set/reset
  (both asserted) is called out, and an unknown state is represented as such.
- No. 13: gating is level-sensitive; with the labels as drawn and Clk high, Q′ follows D. At
  Clk low it holds. This is not an edge-triggered flip-flop.
- Output LED branches may exceed what 74xx/74LS or CD4001 can safely source at 5 V.
  The site explicitly recommends skipping those branches during initial probe-based verification
  or using suitable indicator buffering. Simulation is Boolean only, not SPICE or hardware certification.

Upstream CLI utilities, parts and tests are retained for Corresponding Source. The shipped site
does not expose the upstream photo upload, shortener, examples outside the six experiments,
community, sponsors page, or telemetry. No cloud API is necessary.
