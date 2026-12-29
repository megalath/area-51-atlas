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

Omit `--only` to render the complete [production list](../tools/studio/production.py). The three test flight backgrounds, open arch and floor opening are alternate plates. All navigable stops require six faces. The production script renders with overscan, combines common rays in the overlap and writes the WebP faces, compact 3 × 2 atlas, depth image and thumbnails. The catalog step creates the intermediate forward views and records available assets. Run it again after any manual change.

Keep the alternate plate and its base view at the same perspective and scale. For each of the two opening animations, the renderer joins the active front to the perimeter of its inactive view so the rest of the room stays continuous. To rerun this step after changing either base camera, render the matching alternate at the same pose and use `python tools/studio/stitch.py arch fold`. Check the hatch from the front and while panning over both shoulders. A front-facing crop alone can hide a seam.

Each fast panorama packs six 448 × 448 views. The outermost texel shares a color with its neighbor on the same sightline. An 8 px guard band around each face keeps WebP chroma filtering inside the correct view. The packed image is 1392 × 928. To rebuild just these images from completed exposures, use `python tools/studio/stitch.py hatch --base-only`. Use `EDGES=1 node --test tests/stitch.test.mjs` to inspect the largest edge differences.

## Interactive model

```sh
python tools/studio/publish.py
python tools/studio/publish.py --flight
node tools/model.mjs
python tools/studio/preview.py s4 --threads 4 --probes
python tools/studio/under.py --threads 4
npm run reflections
```

The final command renders the dusk panorama for the moving observer below the disc. Its 4096 × 1536 crop covers the sky and the upper 45 degrees of ground. The shader reprojects the receding concrete using the same slope as the apron. The cones and disc remain live geometry.

The first two commands export the inspection geometry, closed flight hull and SVG profile data. The next steps compress the geometry and capture the environment lighting for the live material shaders. The inspector and print edition read the same profile.

## Walk

Build the lighting library against the local Embree 4 headers and shared library. The example assumes a system installation on Linux. Adjust include and library paths for your distribution. The resulting `bounce.so` is only used while baking the stage.

```sh
mkdir -p .studio/live
g++ -O3 -std=c++17 -fPIC -fopenmp -shared tools/walk/bounce.cpp -lembree4 -o .studio/live/bounce.so
python tools/walk/color.py
for scene in bay coach angel groom oxcart
do
  python tools/walk/landscape.py "$scene" || exit 1
done
for scene in bay work coach angel groom oxcart
do
  python tools/walk/collect.py "$scene" || exit 1
  python tools/walk/bake.py "$scene" --threads 4 --quality 8 || exit 1
  python tools/walk/encode.py "$scene" || exit 1
  node tools/walk/pack.mjs "$scene" || exit 1
done
python tools/walk/charts.py bay
python tools/walk/charts.py work
python tools/walk/nav.py
```

The collector reuses the modeled sets. Baking computes diffuse lighting, floor maps and reflection probes. Navigation adds walkable collision plans. The bay also includes the gallery and lower deck. Keep materials, chunk order and camera coordinates synchronized.

Each `*-quick.bin` is playable by itself. Its matching `.bin` encodes extra vertices, references to vertices in the first mesh and the complete triangle list. A content ID prevents a mismatched refinement from replacing a working scene. Publish both files together. The shader uses the compact geometry for constrained devices in motion and can switch to full geometry at rest.

## Release checks

```sh
npm run cover
npm run credits
npm run print
npm run build
ATLAS_RELEASE=1 npm test
npm run test:browser
```

The print and reflection stages need Chromium. The site and PDF guides pull from the same evidence files. The web release needs only the contents of `dist/`. Exclude intermediate renders, the Python environment, development sources, test screenshots and cached third-party inputs. For subsequent deployments, check the [release instructions](../README.md#check-a-change) against a clean browser profile.
