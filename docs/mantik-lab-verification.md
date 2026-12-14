# Mantık Lab verification: experiments 8–13

Run `npm ci`, `npm run test:lab`, then `npm run build`. The audit names each experiment and check so an unexpected result can be traced to one bench feature.

## Eleven checks run on each experiment

1. Check the IC part numbers, input and output labels, and handout LED designators.
2. Check the numbered signal pins and output drivers against a separate reference fixture.
3. Compare every binary vector with an arithmetic, Boolean, or state-machine model.
4. Test every input combination containing an unplugged input, including both prior latch states.
5. Run switching sequences, testing latch hold/reset and the forbidden NOR state where relevant.
6. Treat every breadboard strip and rail segment as a node; follow every jumper and check that each expected net is connected and distinct.
7. Check VCC and GND isolation, 5 V supply, each DIP's power pins, and notch orientation.
8. Confirm the independent continuity check detects both a removed signal jumper and a deliberately shorted pair of power rails. These are software-only negative tests.
9. Confirm the input, GND and +5 V holes are on separate strips, and the probe uses an open hole on the correct strip.
10. Confirm that the example shown above the board and on the printout produces the stated output.
11. Check the switch-free bench drawing: every input uses one wire between free holes, matches its chosen rail for all combinations, and never joins +5 V to GND.

The physical plan uses movable input wires, not slide switches. Each input card shows its starting hole and the exact 0/GND and 1/+5 V target holes. The two choices move the wire in the 2D and 3D views; the printable plan shows the wires for its example. **Planda göster** jumps to the corresponding holes. In the wire list, **Uç 1** and **Uç 2** move to each individual end. **Örneği dene** loads one known input combination per page. **Yazdır** keeps the board and the input/probe coordinates together. The digital model is not a meter and does not certify a physical build.

## Before using a physical board

- Compare the row letters, notch and pin numbers with the actual breadboard and ICs. Check rail splits and wire continuity with power off. Connect each input wire to only one rail before energizing the board; an unplugged input is not 0.
- Use a logic probe with a common ground for the first output checks. The handout's 390 Ω output LED branches are shown for reference; do not assume an unbuffered TTL/LS or CD4001 output can drive them.
- Deney 11 follows the printed A/B junction. Do not drive the two sides separately. Confirm the junction with the instructor if independent selection is expected.
- Deney 12 preserves the printed Q/Q′ labels. Simultaneous release of its forbidden state has no guaranteed result. Deney 13 is transparent while Clk is high, not edge-triggered.

## Release check

- **79/79 lab tests passed**, including the 66 audit checks above. The independent models cover 198 input/prior-state combinations. The rail and jumper checks found no opens or shorts in the six generated plans and caught both injected faults on every plan.
- The six pages were exercised in touch-sized 320 px and 390 px browser viewports and at 1280 px. This included loading known results, jumping to both ends of a jumper, and checking WebGL and the one-page print plan.
- The wider CircuitPlan suite retains three failing tests for original marketing/static pages intentionally omitted from this lab fork. The same three fail on the prior version. They do not test experiments 8–13.

The pin fixture is based on the earlier verified handout transcription. These checks verify the digital model and the generated plans; no physical breadboard or actual phone was tested.
