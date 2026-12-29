# Area 51 Atlas

**Live tour** · [s4-atlas-94fc7ee5.vercel.app](https://s4-atlas-94fc7ee5.vercel.app/)

This open-source 3D tour takes you from Groom Lake into a reconstruction of the S-4 hangar Bob Lazar described. Climb the yellow stairs, enter the Sport Model, and look out from each of its three seats. Open the notes at any stop to see which details come from records, interviews, or the artists’ choices.

[![The silver Sport Model beside the yellow boarding stairs in the reconstructed S-4 hangar. Open the walkthrough.](public/share.jpg)](https://s4-atlas-94fc7ee5.vercel.app/)

[Guided tour · 2:52](https://s4-atlas-94fc7ee5.vercel.app/#guide) · [Enter the craft](https://s4-atlas-94fc7ee5.vercel.app/#cabin) · [Visitor guide](docs/visitor-guide.md)

## Explore the atlas

The walkthrough runs in a desktop or mobile browser without an account. Drag or swipe to look around, scroll or pinch to zoom, and follow the white arrows between 28 panoramic stops. Press **?** for controls or **L** to copy a link to your view.

| Start here | What to try |
| --- | --- |
| [Groom Lake, 1955](https://s4-atlas-94fc7ee5.vercel.app/#angel) | Find the U-2 on the dry lake bed, then visit the A-12 OXCART hangar a decade later. |
| [Free Walk](https://s4-atlas-94fc7ee5.vercel.app/#walk/stairs) | Climb Work Stand 41 and enter the hatch. Move with **WASD** or tap the floor. |
| [Sport Model cutaway](https://s4-atlas-94fc7ee5.vercel.app/#model/cutaway) | Rotate the hull, separate the decks, and compare four published diameters. |
| [S4 film notes](https://s4-atlas-94fc7ee5.vercel.app/#s4) | Explore 25 scenes inspired by *S4: The Bob Lazar Story*. [Compare interviews](https://s4-atlas-94fc7ee5.vercel.app/#s4/review) with Lazar and director Luigi Vendittelli. |

## What the evidence supports

Declassified records document U-2 and A-12 testing at Groom Lake. **Lazar’s account of S-4 and the Sport Model remains unverified.** The atlas is an independent reconstruction. Its floor plans, camera views, and flight sequence illustrate how the accounts might fit together.

The model uses a diameter of **52 feet**. The ruler also lets you try 40 feet, 52 feet 9 inches, and 52.8 feet. [Trace the estimates to their sources](https://s4-atlas-94fc7ee5.vercel.app/#research/sport-model/scale) to see how several published figures can come from one recollection.

| Research guide | Files |
| --- | --- |
| Groom Lake & S-4 | [Facility specification](docs/facility.md) · [Illustrated PDF](public/specs/facility.pdf) |
| The Sport Model | [Craft specification](docs/sport-model.md) · [Illustrated PDF](public/specs/sport-model.pdf) |
| Sources and disagreements | [Annotated source register](docs/sources.md) · [Evidence data (JSON)](public/specs/evidence.json) |

## Run locally

Use **Node.js 24 or newer** and npm. The repository includes the rendered scenes, 3D models, and audio. You can run the site without Blender, API keys, or a Vercel account.

```sh
git clone https://github.com/megalath/area-51-atlas.git
cd area-51-atlas
npm ci
npm run dev
```

Open <http://localhost:3000/> when Vite prints the address. Startup takes a moment while it prepares thumbnails. To preview the production site, stop the development server, run `npm run build`, then `npm run preview`. Both servers use port 3000. The build writes the static site to `dist/`.

## Contribute

[Open an issue](https://github.com/megalath/area-51-atlas/issues) with a link to the view you’re discussing. For a source correction, include the relevant page or timestamp. For a bug, include your device, browser, and steps to reproduce it.

The [contributing guide](CONTRIBUTING.md) covers the TypeScript and Three.js code, source updates, and tests. The [scene production guide](docs/production.md) explains how to rebuild the artwork.

## License and credits

The project code is available under the [MIT License](LICENSE). The [credits and third-party licenses](https://s4-atlas-94fc7ee5.vercel.app/credits.html) list the software, fonts, terrain data, and scenery used in the atlas. The project uses original renders and generated narration and sound effects. It includes no footage or audio from the films.
