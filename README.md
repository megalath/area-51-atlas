# Area 51 Atlas

Explore 24 panoramic stops from Groom Lake to the interior of a reconstructed Sport Model. [Start in the hangar](https://s4-atlas-94fc7ee5.vercel.app/) or [take the narrated tour](https://s4-atlas-94fc7ee5.vercel.app/#guide).

[![The reconstructed Sport Model in bay 01](public/share.jpg)](https://s4-atlas-94fc7ee5.vercel.app/#hatch)

The U-2 and A-12 chapters draw on declassified records. The hillside facility, spacecraft and flight sequence interpret Bob Lazar’s public accounts. The existence of the described facility and craft remains unverified. The site plans are fictional layouts for an exhibit. The films' images, recordings and production files are absent from the project.

## Get oriented

- Drag or swipe to look around. Select the white arrows or a thumbnail to move. Scroll or pinch to zoom.
- Choose **Walk** to leave the fixed viewpoints. Use WASD or tap the floor. E interacts with nearby objects. On a phone, use the thumbstick and the action buttons. Try walking up the stairs, entering the hatch and switching on the arch. Take a seat and choose **Next seat** to compare all three sightlines. Each faces the same way, following [Lazar’s 1997 account](https://s4-atlas-94fc7ee5.vercel.app/#research/sources/B97). Use **360° view** to inspect the nearest panorama. Reopen Walk there to return to your previous position and look in the direction you chose.
- Choose **Sport Model** to orbit the exterior, cut away the hull or separate the decks. The ruler compares three published widths at a constant height. The flight player has three camera angles. Compare the hiss during lift in [1989](https://s4-atlas-94fc7ee5.vercel.app/#flight/witness@1989,3.3) and [2019](https://s4-atlas-94fc7ee5.vercel.app/#flight/witness@2019,3.3) with the [silent rise recalled in 2026](https://s4-atlas-94fc7ee5.vercel.app/#flight/witness@2026,1.2).
- Select [Walk below](https://s4-atlas-94fc7ee5.vercel.app/#flight/below@14.5,account) from Test flight. Walk to the center, then compare the 2026 account with [the visible hull](https://s4-atlas-94fc7ee5.vercel.app/#flight/below@0,hull). Drag up, use W and S or select a point on the path. The disappearance is an illustration of an unverified claim. The distances and transition are our choices.
- Use the ruler beside the compass, or open **Measure distance** in location notes. Pick two visible points, drag either end to adjust and share the result. Try [the inside of the entry passage](https://s4-atlas-94fc7ee5.vercel.app/#measure/hatch@0,-15,1.4~-16,-15,16,-15). Distances are estimates of this reconstruction. A sampled surface can change suddenly at an edge.
- Choose **Research** to see the evidence, including disagreements between versions. The information button beside a location opens its notes.
- Press **L** or use the link control to share a view. In Walk the link remembers posture, lights and position. A shared flight or guided tour opens paused. The guide’s link button remembers the chapter, time and any manual camera adjustment. Try [the change in the arch at 1:48](https://s4-atlas-94fc7ee5.vercel.app/#guide/cabin@11.9). The research reader can link to individual sections and references. No account is required to view a public link.

| Key in the panorama | Action |
| --- | --- |
| W / S | Step forward or back |
| M / G | Open Locations or Walk |
| Shift + M | Measure the model. Use Space to mark the center and Backspace to undo |
| C / R / I | Open the model, research or location notes |
| T / V | Start the guided tour or toggle ambient sound |
| H / F | Hide the interface or toggle fullscreen |
| 0 / ? / Esc | Reset the view, open help or close the active panel |

The panoramic tour runs in WebGL with a Canvas 2D fallback. Live walking needs WebGL 2. Without it, the model and flight views use illustrations. The guided tour offers timed captions, chapter selection and optional narration.

## Follow a claim

| Guide | Read | Download |
| --- | --- | --- |
| 01 · Groom Lake & S-4 | [Facility specification](docs/facility.md) | [Illustrated PDF](public/specs/facility.pdf) |
| 02 · The Sport Model | [Craft specification](docs/sport-model.md) | [Illustrated PDF](public/specs/sport-model.pdf) |
| Source register | [Annotated sources and method](docs/sources.md) | [Machine-readable evidence](public/specs/evidence.json) |

The 52 ft diameter is a working estimate. The [scale chapter](https://s4-atlas-94fc7ee5.vercel.app/#research/sport-model/scale) traces the 40 ft, 52 ft and 52 ft 9 in alternatives. Source cards include locators and links to the sections that cite them. Repetition in a model kit, drawing or later interview can trace back to a single witness.

## Run the site

Use Node.js 24 or newer with npm. The checked-in scenes, audio, guides and textures are ready for the web build.

```sh
npm ci
npm run dev
```

Open [the development site](http://localhost:3000/). For a static release, run `npm run build` and serve `dist/` over HTTP. Set `SITE_ORIGIN` to the public HTTPS root during the build to generate an absolute social preview image URL. `npm run preview` serves the built files on port 3000 after the dev server stops.

The site serves its own assets. The initial panorama uses a small six-face image with a sharper forward view. The viewer prepares nearby stops and upgrades visible faces on demand. Moving on cancels unfinished high-resolution downloads. Walk loads a compact mesh first, then adds just the missing vertices and full-resolution triangles. Changing sets pauses optional transfers and keeps completed textures available for a return visit. The two most recently visited sets can be reused. After you leave Walk, the viewer keeps just the current set for up to 45 seconds. It releases that set when you hide the tab or open another 3D tool. Devices reporting less than 4 GB of memory skip that cache. Data Saver skips speculative loads and the optional heavy walking upgrade. Assets with revision IDs are immutable under the bundled Vercel configuration. The HTML and catalog stay revalidatable.

`npm run portable` creates a self-contained `.studio/Area-51-Atlas.html`. It embeds the media and models. External references still need internet access. With `SITE_ORIGIN` set, copied links point to that host. Without one, a local file shares a location code.

## Check a change

```sh
npm test
npm run build
npx playwright install chromium
npm run test:browser
```

The browser suite starts a temporary Vite preview. Set `CHROMIUM` to an existing browser executable to use it instead of the Playwright download. Pass test names after `--` for a shorter run, for example `npm run test:browser -- panoramas switches share-model share-reader`.

With a production preview running, install the optional browsers with `npx playwright install webkit firefox` and run `npm run test:engines` for a cross-browser link check. To select one browser, use `npm run test:engines -- webkit` or substitute `firefox` or `chromium`.

`npm run test:release` checks a fresh desktop and phone session, `npm run test:playback` follows a narrated tour, and `npm run bench` measures transitions. Use `APP` to change the test origin. Benchmarks accept `RATE` in Mbps and `RTT` in milliseconds. Rendering speed depends on the device and graphics driver.

## Edit the exhibit

- [Tour routes and labels](src/route.ts) and [camera poses](tools/studio/stops.json) connect the panoramas, maps, research and 3D sets.
- [Narration and cues](src/guide/chapters.ts) drive the guided tour. The voice and ambient effects are generated sound.
- [Source entries](src/evidence.ts), [specifications](src/research/specs.ts) and [audit notes](src/research/method.ts) supply the reader, Markdown and print guides. Run `npm run guides` to regenerate the text and evidence file or `npm run print` to regenerate those and the PDFs.
- [Scene production](docs/production.md) covers the optional Blender, lighting, compression and packaging stages.
- The [MIT license](LICENSE) covers the project code. See [credits and upstream licenses](public/credits.html) for the software, fonts and CC0 resources included in the exhibit.
