# Scene production

The web application ships with its compiled 3D assets. Use these steps when changing the sets, lenses, lighting or geometry. Run commands from the repository root. Keep a copy of published assets when comparing results. The production steps replace files under `public/`.

## Studio environment

The reference build used Python 3.13, the Blender Python module, Linux, a C++17 compiler, OpenMP, Embree 4, Node.js 24 and Chromium. A single Cycles process can use several GB. Render scenes sequentially. The high-resolution EXRs and lighting intermediates can consume tens of GB under the ignored `.studio/` directory.

```sh
npm ci
python3.13 -m venv .studio/venv
source .studio/venv/bin/activate
python -m pip install -r tools/studio/requirements.txt
python tools/studio/supplies.py
```

The supplies script downloads the CC0 materials, skies and props named in [the manifest](../tools/studio/supplies.py) from Poly Haven. [The terrain builder](../tools/studio/environment.py) downloads USGS 3DEP elevation tiles on the first outdoor render. Only the distant landscape uses those samples. The studio looks for Liberation fonts in `/usr/share/fonts/truetype/liberation`. Set `STUDIO_FONTS` to the directory containing the TTF files to override that path.

## Panoramas

[Camera records](../tools/studio/stops.json) use metres with Z up. A positive bearing turns clockwise from +Y. Six faces use front, right, back, left, up and down order. Test a camera before overwriting a published stop.

```sh
DRAFT=1 PROOF=hatch-review python tools/studio/preview.py s4 --threads 4 --bundle hatch:f:960:5
```

This places a low-sample proof in `.studio/sheets/hatch-review/`. The four fields select a stop, sides, nominal width and maximum samples. Use `PROOF` whenever working on drafts.

```sh
python tools/studio/production.py --only stairs,hatch --threads 4
npm run catalog
```

Omit `--only` to render the complete [production list](../tools/studio/production.py). Each stop requires six views. Cycles renders a little extra around each edge. The stitcher blends the overlap, writes the WebP views and builds the preview from the same colors. The capture step also packs a lower-resolution depth map for the ruler and parallax. The catalog step records available assets, makes preview cards and generates one sheet of small pictures for the film menu.

The [panorama layout](../tools/studio/atlas.json) allocates 1136 × 1136 pixels to the initial forward view and 368 × 368 to each of the five other directions. Each edge has an 8 px guard band. The complete preview is 1920 × 1152. To rebuild a preview from completed exposures, use `python tools/studio/stitch.py hatch --base-only`. Use `EDGES=1 node --test tests/stitch.test.mjs` to measure how well neighboring edges agree.

### Rebuilding a comparison

| Views | Shared camera or change |
|---|---|
| `arch`, `clear`, `blue` | Only the forward face changes at `cabin`. Bake the cabin first. |
| `fold` | Forward face of `reactor` with the cover slid open. Bake the reactor first. |
| `night-*` | All six faces change at nine positions listed in [lighting.json](../tools/studio/lighting.json). |
| `tripods`, `cabinet` | Six faces with the optics of `cabin` and `lab` respectively. |
| `lean` | A separate [standing position](../tools/studio/lean.json) at the hatch. The flag is on the lower face. |
| `bays` | The lab door opens into a separate walkable set with open partitions. |
| `test`, `witness`, `flank` | Wide backgrounds for the interactive test flight. |

After a camera change, regenerate its alternatives. To repeat the edge match after a full render, use `python tools/studio/stitch.py arch clear blue fold`. Inspect the hatch from both shoulders and check that the arch perimeter stays in place through all four states. For the hazy views, the stitcher compares the two depth passes and scatters light only on rays reaching the hangar. Walk uses the same opening, a masked filter in the software renderer and the existing mip chain in WebGL. The headset path approximates haze with a contrast change to avoid an extra render for each eye. The moving marks use a common layout for [panoramas](../src/markings.ts), WebGL and software Walk.

[Scene links](../src/filmRoute.ts) encode where the viewer stands and where they look. The [scene notes](../src/film.ts) link to individual exchanges. [Film times](../src/filmTimes.ts) refer to a separate index of the feature. Verify a new detail against the cited speaker and record any modeling choices in the [specifications](../src/research/specs.ts). The site serves original renders. It needs no access to a streaming account.

## Interactive model

```sh
python tools/studio/publish.py
python tools/studio/publish.py --flight
node tools/model.mjs
python tools/studio/preview.py s4 --threads 4 --probes
python tools/studio/under.py --threads 4
npm run reflections
```

The `under.py` command renders the dusk panorama for the moving observer below the disc. Its 4096 × 1536 crop covers the sky and the upper 45 degrees of ground. The shader reprojects the receding concrete using the same slope as the apron. The cones and disc remain live geometry.

The first two commands export the inspection geometry, closed flight hull and SVG profile data. The next steps compress the geometry and capture the environment lighting for the live material shaders. The inspector and print edition read the same profile.

## Walk

Build the lighting library against the local Embree 4 headers and shared library. The example assumes a system installation on Linux. Adjust include and library paths for your distribution. The resulting `bounce.so` is only used while baking the stage.

```sh
mkdir -p .studio/live
g++ -O3 -std=c++17 -fPIC -fopenmp -shared tools/walk/bounce.cpp -lembree4 -o .studio/live/bounce.so
python tools/walk/color.py
python tools/studio/preview.py night --threads 4 --probes
for scene in bay evening coach angel groom oxcart
do
  python tools/walk/landscape.py "$scene" || exit 1
done
for scene in bay evening bays work coach entry angel groom oxcart
do
  python tools/walk/collect.py "$scene" || exit 1
  python tools/walk/bake.py "$scene" --threads 4 --quality 8 || exit 1
  case "$scene" in
    bay|evening|work) python tools/walk/charts.py "$scene" --threads 4 || exit 1 ;;
  esac
  python tools/walk/encode.py "$scene" || exit 1
  node tools/walk/pack.mjs "$scene" || exit 1
done
python tools/walk/nav.py
```

The two probe renders in this guide produce the day and evening reflections. Rebuild both after edits to the hangar. The evening renderer shares its floor plan with the day renderer. The open partitions and lab each have their own navigation mesh. After editing [Walk’s rasterizer](../tools/walk/raster/), run `sh tools/walk/raster/build.sh` with Zig 0.14 or a compatible Clang and wasm-ld available.

The collector reuses the modeled sets. Baking computes diffuse lighting, floor maps and reflection probes. Navigation adds walkable collision plans. The bay also includes the gallery and lower deck. Keep materials, chunk order and camera coordinates synchronized.

Each `*-quick.bin` is playable by itself. Its matching `.bin` encodes extra vertices, references to vertices in the first mesh and the complete triangle list. A content ID prevents a mismatched refinement from replacing a working scene. Publish both files together. The shader uses the compact geometry for constrained devices in motion and can switch to full geometry at rest.

## Release checks

```sh
npm run cover
npm run credits
npm run print
npm run build
ATLAS_RELEASE=1 npm test
EDGES=1 node --test tests/stitch.test.mjs
npm run test:browser
npm run test:headset
```

The print and reflection stages need Chromium. The site and PDF guides pull from the same evidence files. The web release needs only the contents of `dist/`. Exclude intermediate renders, the Python environment, development sources, test screenshots and cached third-party inputs. For subsequent deployments, check the [instructions for testing a running site](../CONTRIBUTING.md#test-a-running-site) against a clean browser profile.
