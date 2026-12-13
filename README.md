# Stillwater: Langkawi & Perhentian

A small sailing world built with Vite, TypeScript, Three.js and Web Audio. The voyage starts at senja. Click a gold diamond on the round compass or open the sailing chart to visit seven landmarks. Arriving brings up a short original vignette in Malay and English.

The route combines two Malaysian coasts on one imagined chart. Distances, sailing speed, the island outlines and the decorated boat are artistic interpretations. The profile of Dayang Bunting and its freshwater lake are inspired by the [Langkawi Development Authority's geopark guide](https://www.lada.gov.my/en/langkawi-unesco-global-geopark/). For the setting of Perhentian Besar and Kecil, see [Tourism Malaysia's island guide](https://www.tourism.gov.my/pdf/uploads/b62f052e-4649-470f-937e-21e2b7609719.pdf#page=6).

## Run locally

Use Node 22.12 or later and a browser with WebGL 2. Hardware acceleration is recommended.

```sh
npm ci
npm run dev
```

| Control | Action |
| --- | --- |
| W / S or ↑ / ↓ | Raise or reduce sail trim. At zero, the boat coasts to a stop. |
| A / D or ← / → | Turn to port or starboard. Steering or trimming disengages autopilot. |
| Gold diamonds and chart | Set a course. Select the course banner to stop. |
| Drag and scroll | Orbit and zoom. Choose Chase to return to the boat. |
| C | Switch between Chase, Orbit and Free drone. |
| W A S D and Q / E in Free drone | Fly and descend or climb. |
| M or speaker icon | Enable or mute synthesized ambience. Audio starts on request. |
| H and Escape | Toggle the interface or dismiss an overlay. |

The time menu includes four presets, a continuous slider and an optional five-minute day cycle. The weather menu changes the wind, sail pressure, rain, swells and sound. Mobile controls appear on touchscreens.

## Build and test

```sh
npm test
npm run build
npm run preview
```

The tests exercise all directed routes between the seven destinations, all launch routes under the three weather conditions, steering override and independent drone controls. The production build runs TypeScript checks and emits static files to `dist`. Use the Vite preset on Vercel with `npm run build` and output directory `dist`. No backend, API key or external asset host is needed.

## Artwork and rendering

- The boat, flora, limestone, houses, fish pens, eagles and reef are generated in Three.js. The sail uses a wind-driven spring and procedural folds. Canvas drawing routines in `src/batik.ts` create the bunga raya, hull bands, fabric, timber and flag.
- `src/waves.glsl` displaces the water using four Gerstner waves. `src/sea.glsl` samples the reflected scene and submerged reef through distorted coordinates and adds Fresnel highlights, moving caustics, a foam wake and bioluminescence.
- The included WebP textures are ready to serve. Their offline generators are in `art/`. Running `python art/textures.py` from the project root needs NumPy, Pillow and SciPy. Compile `art/sky.cpp` with OpenMP and run it to regenerate the cloud channels in `/tmp/clouds.ppm`. Convert to `public/clouds.webp` with Pillow at quality 96.
- The fonts are Cormorant Garamond and DM Sans from Fontsource. Interface icons are from Lucide. The sunrise mark is original.
