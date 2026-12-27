# From artwork to evidence

[AgentTrace](#agenttrace) · [SkyLens](#skylens) · [VisionInspect](#visioninspect)

The images below are saved examples. To try the controls, [run the portfolio](../README.md#run-locally) and open **Selected work**. Switch between **Artwork** and **Product**, then swipe across the image or focus it and use the arrow keys to browse. Select a project to open it. **Escape** returns to the gallery.

## AgentTrace

**Which step took the most time?** The artwork follows a [simulated timeout](https://github.com/SachitBabbar07/AgentTrace/blob/ef1ce2a8e90c38a2dd9d223b79296387bd71bcd5/apps/api/agenttrace_api/demo.py#L50-L54) during answer generation. The trace inspector shows a separate, successful support request.

| Artwork | Trace inspector |
| --- | --- |
| ![A request passes through retrieval and search before the model times out](agenttrace.png) | ![The execution timeline shows six spans with Vector search selected](../public/work/trace.webp) |

Choose **Walkthrough** and step through the 875 ms request. Vector search took 112 ms inside retrieval. **Generate answer** took 467 ms, the longest child span. Open [Evaluation](../public/work/evaluations.webp) to see how the evaluator checks claims against the supplied evidence.

[How the timeline draws each span](https://github.com/SachitBabbar07/AgentTrace/blob/ef1ce2a8e90c38a2dd9d223b79296387bd71bcd5/apps/web/src/traces.tsx#L113-L130)

## SkyLens

**How much evidence supports the estimate?** Open **Flight search** and follow the **Walkthrough** from the Delhi–Mumbai route to the market sample.

| Artwork | Flight search |
| --- | --- |
| ![A passenger plane climbs above the clouds](skylens.png) | ![A saved Delhi to Mumbai search shows the fare range and sample size for one traveller](../public/work/airfare.webp) |

The sample contains **15 comparable nonstop itineraries**. The middle half of those historical fares fell between ₹8,251 and ₹8,720, with a median of ₹8,580. Switch to [Research](../public/work/routes.webp) to inspect coverage by route and cabin.

[How the estimator calculates the range](https://github.com/SachitBabbar07/skylens-indian-airfare-intelligence/blob/18bd9a430cfa05728bd3a38af8dbea6eaa951a55/backend/app/hybrid_estimator.py#L279-L298) · [How the results display the sample](https://github.com/SachitBabbar07/skylens-indian-airfare-intelligence/blob/18bd9a430cfa05728bd3a38af8dbea6eaa951a55/frontend/src/flights/FlightResults.tsx#L71-L92)

## VisionInspect

**Where is the damage?** The [inspection camera](visioninspect.png) points at a bottle rim. In the portfolio, drag the divider right to reveal the original, then left to bring back the heatmap. Focus the slider and use the arrow keys for smaller steps.

| Original | VisionInspect overlay |
| --- | --- |
| ![A chip breaks the glass rim near the two o’clock position](../public/work/input.webp) | ![A red hotspot aligns with the chip inside the outlined inspection region](../public/work/bottle.webp) |

Compare the chip on the upper right with the strongest red patch. The rectangle encloses a wider area. The colours show how strongly each region differs from examples of intact glass.

[How the team’s detector blends the heatmap and draws the box](https://github.com/RajatBhardwaj2006/VisionInspect-Industrial-Defect-Detection-/blob/0a3a1b393f334be9dc5c5fabeb296c64d646fa61/src/detection/patchcore_v23_detector.py#L430-L459)

The original bottle image comes from MVTec AD, MVTec Software GmbH. The original and the VisionInspect overlay share the [CC BY-NC-SA 4.0 terms](../README.md#sources-and-credits).

[Portfolio gallery and walkthrough code](../src/projects.ts) · [Back to the project list](../README.md#explore-the-work)
