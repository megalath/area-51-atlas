# Contributing to Area 51 Atlas

[Try the live walkthrough](https://s4-atlas-94fc7ee5.vercel.app/) · [Visitor guide](docs/visitor-guide.md) · [Local setup](README.md#run-locally)

A useful contribution can be as small as a corrected timestamp, a clearer caption, or a way to reproduce a slow location change on a phone.

## Report a problem or suggest a correction

[Open an issue](https://github.com/megalath/area-51-atlas/issues) and include a link to the exact view. Press **L** in a panorama or use **Copy view link** in Help.

- **Bugs** — Tell us what you did, what you expected, and what happened. Include your device and browser. For a loading issue, name both locations and say whether a second visit was faster.
- **Research** — Link the original interview, document, or drawing. Give a page, time, or figure number. Explain what the source establishes and which parts are still uncertain. If accounts disagree, preserve both versions.
- **Artwork** — Include a before-and-after view from the same camera, the source of the change, and the license for any new assets. Link to film references by timestamp. Keep commercial footage, audio, and production assets out of the repository.

## Make a change

Fork the repository, clone your fork, and create a branch from `main`. Use Node.js 24 or newer. Run `npm ci` and `npm run dev` from the repository root, then open <http://localhost:3000/>.

The site uses TypeScript, Vite, and Three.js. The web build uses the assets in [public/](public/). Only changes to the rendered sets require the separate [scene production tools](docs/production.md).

| Area | Where to start |
| --- | --- |
| Panoramas and navigation | [Locations and hotspots](src/route.ts), [camera poses](tools/studio/stops.json), [shared views](src/links.ts) |
| Free Walk | [Places and actions](src/walk/places.ts), [input](src/walk/controls.ts), [navigation](src/walk/navigation.ts) |
| Sport Model and test flight | [3D viewer](src/studio/), [diameters](src/diameters.ts), [flight path](src/studio/flightPath.ts) |
| S4 film notes | [Scene text](src/film.ts), [cameras](src/filmRoute.ts), [interview pairs](src/review.ts), [film times](src/filmTimes.ts) |
| Guided tour | [Chapters, camera cues, and captions](src/guide/chapters.ts) |
| Research | [Sources](src/evidence.ts), [specifications](src/research/specs.ts), [method](src/research/method.ts) |

For a research edit, change the source data first. Run `npm run guides` to update the Markdown guides and evidence JSON. If the printable guides change, run `npm run print` with Chromium installed. It also regenerates the text. Check that each citation leads to the intended passage.

Both `npm run dev` and `npm run build` regenerate the [media catalog](tools/catalog.mjs) and [film thumbnails](tools/film.mjs). Review generated changes with `git status` before committing. Local renders and test screenshots belong in the ignored `.studio/` and `test-results/` directories.

### How locations load

The viewer starts with a single image containing all six directions. It requests sharper detail for the current view and cancels unfinished transfers when you move on. A close-up such as the crane lettering can use a small crop of the original image. The panoramic tour also works in Canvas 2D when WebGL 2 is unavailable.

Walk loads a compact mesh first, then adds detail as bandwidth allows. Data Saver skips speculative downloads and the optional mesh upgrade. On supported devices, a WebAssembly renderer in a worker can run Walk, the Sport Model, and the flight without WebGL 2. See [panorama loading](src/tour.ts), [mesh refinement](src/walk/refinement.ts), and [Walk’s memory limits](src/walk/standby.ts) for details.

## Check a change

For code or asset changes, run the tests and production build. The build includes the TypeScript check. Run `npm run check` for type checking alone.

```sh
npm test
npm run build
```

For a browser change, build first, then run a focused Playwright check. This example covers the panoramic tour, location switching, film notes, and shared model and research links.

```sh
npx playwright install chromium
npm run test:browser -- published-links panoramas switches share-model share-reader
```

The [browser suite](tests/visit.mjs) starts its own preview of `dist/`. Set `CHROMIUM` to the path of an existing Chromium executable if you prefer. The focused checks above work with the bundled assets. Running the entire suite without test names also exercises the [optional night panoramas and comparison views](docs/production.md#rebuilding-a-comparison), which require additional renders.

For a VR change, `npm run test:headset` emulates a Quest 3 and checks both eyes, navigation, and return to Walk. Physical comfort and frame pacing need a real headset.

### Test a running site

Stop the development server and run `npm run preview -- --host 127.0.0.1`. Run the checks below in a second terminal. They use `http://127.0.0.1:3000/` by default. Set `APP` to the site root to test a deployed build instead.

| Command | What it checks |
| --- | --- |
| `npm run test:release` | A fresh desktop and phone visit, including boarding the craft |
| `npm run test:playback` | The narrated tour across chapter changes |
| `npm run test:engines` | Shared links in Chromium, Firefox, and WebKit. Install the other engines with `npx playwright install firefox webkit`, or select one with `npm run test:engines -- chromium` |
| `npm run bench` | First load and movement between locations. Create the `.studio/` directory first if it’s missing |
| `npm run bench:film` | Opening the film notes and advancing through each scene |

When reporting performance, compare the same route, browser, viewport, and network settings. For example, `RATE=3.5 RTT=145 STAY=470 npm run bench:film` uses 3.5 Mbps, 145 ms latency, and 470 ms between stops. The report in `.studio/film-performance.json` includes transfer sizes and the first frame after each scene accepts input.

## Share your work

Open a pull request against `main`. Explain what changed, link the relevant view or issue, and list the checks you ran. For a visual change, include desktop and phone screenshots when possible. For a performance change, include the measurements before and after.

## Publish a build or make an offline copy

- **Static site** — Run `npm run build` and serve `dist/` over HTTP. For your own host, set `SITE_ORIGIN` to its public HTTPS root when building to give the social preview image an absolute URL. Vercel supplies a production domain automatically. [vercel.json](vercel.json) sets the cache and indexing headers.
- **Offline copy** — Run `npm run portable` to create `.studio/Area-51-Atlas.html`. It includes the media, models, and guides. External citations still need an internet connection. With `SITE_ORIGIN` set, copied links point to that host. Otherwise the local file shares a location code.
