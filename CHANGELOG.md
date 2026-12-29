# Changelog

## 1.0.0 · 29 December 2026

The first public release of Sachit Babbar’s interactive portfolio follows a traveller from a mountain pass to a quiet lake, where sparks from a laptop trace the flight of a paper crane.

### Explore the portfolio

- Use the [trail map](docs/trail-map.png) to jump between seven landmarks. Switch between sunshine, rain, snow and night, or turn on ambient sound.
- Follow a support request through **AgentTrace**, inspect the historical fares behind a **SkyLens** estimate and slide between the original bottle image and the **VisionInspect** heatmap. The [illustrated walkthrough](docs/project-walkthrough.md) connects each example to its source code.
- Navigate by keyboard, mouse or touch. Pause the animations at any time or use the system’s reduced-motion setting. A Canvas fallback keeps the landscape visible when WebGL is unavailable.

### Run and verify

With Node.js 24 and Chrome installed, run `npm ci` followed by `npm test`. This builds the static site and runs the Playwright suite, including axe accessibility checks, against a local preview. See the [setup guide](README.md#run-locally) for browser options.

The [GitHub Actions workflow](.github/workflows/ci.yml) checks pushes and pull requests targeting `main` in headless Chromium. Deployment is separate. The [asset credits](README.md#sources-and-credits) include the noncommercial licence for the bottle images.
