# GPU Server Configurator

A 3D tool for planning GPU servers. Pick a chassis, add or remove graphics cards, risers, CPUs, RAM and power supplies, and see total VRAM, TOPS, power, rough cost and estimated token speed for local LLMs.

![Screenshot](docs/screenshot.png)

## Features

- **15 servers:** Fujitsu PRIMERGY, Dell PowerEdge, HPE ProLiant, Lenovo ThinkSystem, Supermicro and Gigabyte
- **46 graphics cards:** NVIDIA, AMD and Intel, including older data center cards
- **Inside or outside the chassis:** a card that doesn't fit is refused with the reason, and cards can also go on an external frame using riser cables and slot splitting
- **Model settings:** quant, context up to 1M, KV cache, N-gram table placement and offloading to RAM
- **Several models at once:** assign each model to the cards you choose
- **Comparisons:** every server with the same card, and every model on the same hardware
- **llama.cpp command:** a `llama-server` line that matches your settings

## Run it

There is nothing to install or build. Open `index.html` in a browser, or serve the folder from any web server:

```bash
python3 -m http.server 8080
```

Everything is local: no CDN, tracking or external requests, so it also works on an air-gapped network. Settings are kept only in the browser's `localStorage`.

**GitHub Pages:** Settings → Pages → Deploy from a branch → `main` / root.

## How reliable are the numbers?

Token speeds are **estimates**, not measurements. They are calculated from memory bandwidth and fitted to published V100 and P40 tests:

| Test | Published | Estimate |
|---|---|---|
| V100, Qwen3 32B Q4 | 31.7 | 31.1 |
| P40, Qwen3 32B Q4 | 12.4 | 12.3 |
| 2× V100, gpt-oss-120b | 74.7 | 65.1 |

- Expect about ±30% on other cards, and more when a model spills into RAM.
- Card counts, PSUs and memory channels are based on vendor documents. Supported cards depend on the chassis version, risers and BIOS, so check the documentation for your exact model before buying.
- Prices are US prices from December 2026 and will go out of date.
- The 3D model is schematic.

## Files

| File | Contents |
|---|---|
| `js/cards.js` | Graphics cards |
| `js/servers.js` | Servers, slots, risers and CPU lists |
| `js/models.js` | LLM models and quant sizes |
| `js/state.js` | Default settings and presets |
| `js/rules.js` | Which card fits where, and power |
| `js/performance.js` | Token speed and memory |
| `js/ui.js` | Panels and buttons |
| `js/scene.js` | three.js scene |
| `js/main.js` | Startup |
| `vendor/` | three.js and the Geist font |

## Add a card or a server

To add a card, add a line to the `G` object in `js/cards.js`:

```js
mycard: { n: 'Card name', v: 24, bw: 900, tops: 200, w: 250, k: 'fh', len: 267, ov: 0.12, pp: 40, usd: 1000, c: '#3f7d3a' }
```

| Field | Meaning |
|---|---|
| `n`, `c` | Name and color |
| `v` | VRAM in GB |
| `bw` | Memory bandwidth in GB/s |
| `tops` | INT8 TOPS without sparsity |
| `w` | Power in W |
| `k` | `fh` full-height, `lp` low-profile, `ext` gaming card |
| `sl`, `one` | `sl: 2` double-slot low-profile, `one: 1` single-slot full-height |
| `len` | Length in mm |
| `ef` | Usable share of the bandwidth (default 0.72) |
| `ov` | Delay per layer for MoE models, in ms |
| `pp` | Effective TFLOPS for prompt processing |
| `usd` | Price, or `null` if unknown |

To add a server, copy a similar entry in the `SV` object in `js/servers.js`. `bays()` builds 2U chassis with risers, `grid()` builds chassis with fixed GPU positions, and `row8` builds 4U chassis with 8 cards.

## Third-party components

- [three.js](https://threejs.org) r147, MIT (`vendor/three/LICENSE`)
- [Geist](https://vercel.com/font), SIL Open Font License 1.1 (`vendor/geist/LICENSE.txt`)

This is an unofficial project with no connection to the manufacturers mentioned. Product names and trademarks belong to their owners.
