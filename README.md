# Sachit Babbar · Interactive portfolio

[![Portfolio checks](https://github.com/SachitBabbar07/portfolio/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/SachitBabbar07/portfolio/actions/workflows/ci.yml)

I build tools that help people inspect what a model did and decide when to trust its output. This portfolio brings three of those projects into a landscape you can explore with a mouse, keyboard or touchscreen.

![The portfolio homepage with the red-jacketed traveller, an illustrated mountain range and weather controls](docs/desktop.png)

[Mobile](docs/phone.png) · [Night scene](docs/night.png) · [Trail map](docs/trail-map.png) · [About](docs/about.png) · [About on mobile](docs/about-phone.png) · [Release notes](CHANGELOG.md)

## Explore the work

[View the illustrated walkthrough](docs/project-walkthrough.md) to compare each project’s artwork with its product screenshots and follow the links to the code behind them.

| Project | What to try | Product view |
| --- | --- | --- |
| [AgentTrace](https://github.com/SachitBabbar07/AgentTrace) | Follow a support request through retrieval and generation. Compare the time spent in each span. | [Trace inspector](public/work/trace.webp) |
| [SkyLens](https://github.com/SachitBabbar07/skylens-indian-airfare-intelligence) | Check which Delhi–Mumbai itineraries support a historical fare estimate. | [Fare search](public/work/airfare.webp) |
| [VisionInspect](https://github.com/RajatBhardwaj2006/VisionInspect-Industrial-Defect-Detection-) | Drag the comparison slider to see where a defect detector flagged a damaged bottle rim. | [Defect heatmap](public/work/bottle.webp) |

Select **Artwork** or **Product** in the gallery to switch between illustrations and saved screenshots. Open a project for the walkthrough, repository and live demo. Press **Escape** to return to the gallery.

## Run locally

Use Node.js 24 and npm. No API keys or backend services are required.

```sh
git clone https://github.com/SachitBabbar07/portfolio.git
cd portfolio
npm ci
npm run dev
```

Open the local address printed by Vite. On Windows, use `npm.cmd` if PowerShell blocks `npm`.

| Command | Purpose |
| --- | --- |
| `npm run build` | Type-check the TypeScript and generate the static site in `dist/`. |
| `npm run preview` | Serve the latest production build locally. |
| `npm test` | Build the site and run the Playwright and axe checks against the preview server. |
| `npm run format` | Format the source, tests and configuration with Prettier. |

The [test suite](tests/) uses an installed Google Chrome by default. For Edge, set `PLAYWRIGHT_CHANNEL=msedge`. For Firefox or WebKit, install the relevant browser with `npx playwright install firefox webkit` and set `PLAYWRIGHT_BROWSER` to `firefox` or `webkit`. Run one suite at a time because the preview server uses port 4173.

## Automated checks

The [GitHub Actions workflow](.github/workflows/ci.yml) checks every push to `main` and pull request targeting `main`. It installs the locked dependencies on Node.js 24, builds the production site and runs Playwright against the local preview in headless Chromium. The suite covers navigation, keyboard and touch input, responsive layouts, motion preferences and accessibility with axe. The workflow has read-only repository access and no deployment step.

## How the landscape works

- **Navigation.** Open the trail map beside the logo to jump to any of seven landmarks. Select the hiker to reach About. The [compass pointer](src/pointer.ts) gives direction cues and yields to the system pointer for touch, pen, forced colours and reduced motion.
- **Weather.** [WebGL lighting](src/light.ts) changes the scene as visitors switch between sun, rain, snow and night. A separate [Canvas layer](src/weather.ts) draws the moving weather and birds. The scene has a Canvas 2D fallback when WebGL is unavailable.
- **Sound and motion.** [Web Audio](src/sound.ts) generates ambience after a visitor opts in, with local audio loops as a fallback. Visitors can mute the sound or pause animation. The site also respects the system’s reduced-motion preference.
- **Content.** [HTML](index.html) holds the biography, skills, education and contact links. The [project reader](src/projects.ts) pairs the case studies with their screenshots and walkthrough steps. The screenshots remain available when an external demo is offline.

[Watch the compass interaction](docs/compass.mp4) · [Watch the project animations](docs/project-motion.mp4)

## Deployment

Run `npm run build` and serve the contents of `dist/` at the root of a static HTTPS site. The assets use root-relative paths. Set `og:image` to an absolute URL once a production domain is available.

## Sources and credits

The red-jacketed traveller is a fictional character. Education and training details come from my CV.

- [AgentTrace](https://github.com/SachitBabbar07/AgentTrace) supplies trace and evaluation examples from its synthetic demo. The evaluation comparison uses 28 held-out synthetic cases. The interactive print follows the demo's `ProviderTimeout` scenario in [demo.py](https://github.com/SachitBabbar07/AgentTrace/blob/main/apps/api/agenttrace_api/demo.py). The model fails during generation after the retrieval and vector search steps succeed. The Product view shows a separate successful example.
- [SkyLens](https://github.com/SachitBabbar07/skylens-indian-airfare-intelligence) supplies the flight search and research views. The sample fare is a historical screenshot.
- [VisionInspect](https://github.com/RajatBhardwaj2006/VisionInspect-Industrial-Defect-Detection-) is a team project. The reported bottle results come from the phase 3 bottle evaluation on 83 images. They describe that run alone.
- The bottle photo in `public/work/input.webp` comes from [MVTec AD](https://www.mvtec.com/research-teaching/datasets/mvtec-ad), MVTec Software GmbH. `public/work/bottle.webp` adds the VisionInspect heatmap and region overlay. Both images are encoded as WebP and provided under [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). These images are for noncommercial use.
- Ten illustrations in `public/art/` were created with the built-in image generation tool. The [prompts](docs/art-direction.md) describe each one. The artwork is separate from the product screenshots and evaluation images in `public/work/`.
- Newsreader, DM Sans and IBM Plex Mono are locally bundled through Fontsource. Their licenses are in `public/licenses/`.
