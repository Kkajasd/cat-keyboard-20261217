# Deny Everything: The Cat on the Keyboard

[![make.fun · u-jackxyz72-deny-everything-the-cat-on-the-keyboard-ffa826e7](https://make.fun/badge/u-jackxyz72-deny-everything-the-cat-on-the-keyboard-ffa826e7.svg)](https://make.fun/bounty/u-jackxyz72-deny-everything-the-cat-on-the-keyboard-ffa826e7?utm_source=github&utm_medium=readme&utm_campaign=u-jackxyz72-deny-everything-the-cat-on-the-keyboard-ffa826e7)
[![rank](https://make.fun/badge/u-jackxyz72-deny-everything-the-cat-on-the-keyboard-ffa826e7/Kkajasd/cat-keyboard-20261217/rank.svg)](https://make.fun/bounty/u-jackxyz72-deny-everything-the-cat-on-the-keyboard-ffa826e7/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-jackxyz72-deny-everything-the-cat-on-the-keyboard-ffa826e7)
[![reward](https://make.fun/badge/u-jackxyz72-deny-everything-the-cat-on-the-keyboard-ffa826e7/Kkajasd/cat-keyboard-20261217/reward.svg)](https://make.fun/bounty/u-jackxyz72-deny-everything-the-cat-on-the-keyboard-ffa826e7?utm_source=github&utm_medium=readme&utm_campaign=u-jackxyz72-deny-everything-the-cat-on-the-keyboard-ffa826e7)

A caption-free funny image, drawn entirely in code: a huge orange cat
sits squarely on a computer keyboard in front of a glowing monitor
full of the gibberish it just typed. Caught mid-crime, it raises one
paw in a palm-out "wasn't me" gesture under a crooked halo, eyes wide
and pleading, one ear flattened in guilt, sweat drops flying — while
the other paw stays planted on the keys, toes spread over depressed
keycaps, one keycap already launched into the air and its tail tip
resting on the spacebar.

The evidence completes the denial: a paw-print error popup on the
screen, a red squiggle under the worst line of gibberish, a tipped
coffee mug, and coffee paw prints across the keycaps. The only
letter-like marks in the picture are the small gibberish glyphs on
the monitor itself.

## Run

```sh
node main.ts
```

Writes a 1024×1024 PNG (under 1 MiB) to `/output/entry.png`, creating
the directory if needed. Pure Node.js standard library — a small
supersampling rasterizer (ellipses, polygons, capsules, arcs) plus a
PNG encoder over zlib. No dependencies.

Built for [make.fun](https://make.fun/?ref=kaka-aja) — entry by @kaka-aja.
