# Purl Orbit

**A personal stitch planner that turns a week of asteroid flybys into a pattern for a sweater you already own.** Built for Fly.io Hack-mas 2026.

[Try the interactive week](https://moluy1307.github.io/purl-orbit/) · [Watch the 29-second demo](https://moluy1307.github.io/purl-orbit/demo.html) · [Download the chart from the demo](pattern.svg)

[![A cranberry sweater with seven stitched motifs and a control for the number of stitches](preview.png)](https://moluy1307.github.io/purl-orbit/)

### Try this in under a minute

1. Start with 224 stitches. Choose Midnight mint and scroll to December 30. The closest visitor that day was 5693 (1993 EA).
2. Mark its 47-stitch panel as stitched. Pull the limit down to 88.
3. All six unfinished panels change. December 30 stays intact. You have **41 stitches left to work**.
4. Open the lettered chart, save it as SVG or print it with row directions. Use duplicate stitch to embroider just the center band on 63 × 21 existing stitches. The sweater around it is a mockup.

### What runs on the Sprite

The agent calls [NASA NeoWs](https://api.nasa.gov/) through a [Fly Sprites Custom API connector](https://docs.fly.io/sprites/sprites-2/connectors), selects the closest Earth encounter per UTC day, and fits motifs to a personal stitch limit. A closer pass sits nearer the hem. Approach speed changes the color order. Blank days stay blank.

The planner uses multiple-choice knapsack over six motif sizes per occupied day. It maximizes a hand-designed detail score weighted toward closer passes. Completed panels count against the limit before optimization. Even a revised NASA feed cannot silently change them. There is no language model or paid inference at runtime.

The agent emits a portable HTML workshop. It includes the same planner for instant adjustments and works offline. The public demo is a snapshot, so visitors never hit the connector or consume API calls. The private Sprite can sleep.

### Reproduce locally

Node 22+ and no package install. The sample is a projection of the public feed retrieved through the Sprite on December 26, 2026. It contains seven dates, counts and selected public observations.

```sh
node --test test.mjs
node agent.mjs --sample --out local.html
```

Open `local.html`. To pick up a project on another device, choose **Save progress**. Transfer that JSON file to the device running the agent. The file contains the week, palette index, limit and completed public observations.

```sh
node agent.mjs --sample --resume purl-orbit-2026-12-26.json --stitches 88 --out resumed.html
```

### Run a new week on a Fly Sprite

Use a Sprite you control. Check your plan and usage first. The web demo requires no Fly account.

1. In the Fly dashboard, add a Custom API connector named `purl-orbit` for `https://api.nasa.gov`. Select Custom header and use `X-Api-Key`. Put a NASA API key in the dashboard only. Restrict the connector to your intended Sprite. See [NASA's demo access and limits](https://api.nasa.gov/).
2. From the repository directory run the following commands, replacing `YOUR_SPRITE`. Creating the working directory as the Sprite user ensures it can write its own cache.

```sh
fly sprites exec -s YOUR_SPRITE -- mkdir -p /home/sprite/purl
fly sprites file push -s YOUR_SPRITE agent.mjs planner.js view.html workshop.js test.mjs sample.json /home/sprite/purl/
fly sprites exec -s YOUR_SPRITE -- node --test /home/sprite/purl/test.mjs
fly sprites exec -s YOUR_SPRITE -- node /home/sprite/purl/agent.mjs --week 2026-12-26 --stitches 224 --out /home/sprite/purl/week.html
fly sprites file pull -s YOUR_SPRITE /home/sprite/purl/week.html week.html
```

3. Open `week.html`. Omit `--week` to start today in UTC. Set `--stitches` between 7 and 350. To revisit a project, upload its saved JSON to the same Sprite, replace `--week DATE` with `--resume /path/to/project.json` and choose a new output filename.

The Sprite discovers the gateway internally, validates its host and route, and requests only the seven-day feed. Each UTC week is cached for six hours. Use `--refresh` for an explicit update. If that fails, a prior snapshot is labeled stale and the command exits with status 2. Without a valid snapshot, the build stops. No private key, account identifier or connector URL belongs in the public artifact.

### Evidence from this build

| Check | Result |
| --- | --- |
| Dec 26, 2026 through Jan 1, 2027 · UTC | 38 Earth flybys and seven selected visitors |
| Sprite plan under 224 stitches | 221 stitches split 52 / 93 / 76 across three yarns |
| Saved project resumed on Sprite at 88 | 47 protected, 41 new, 20 / 40 / 28 total by yarn |
| Local and Sprite test suites | 13 passing on each, including all 344 limits and an independent enumeration of 279,936 allocations for eight sample limits |
| Browser checks | Desktop and mobile layout, finished-panel persistence, SVG and PNG exports |

The marks represent encounters, not a map of where to look in the sky. One lunar distance is approximated as 384,400 km. Material estimates are stitch counts and exclude tails. Public data courtesy of NASA's Near Earth Object Web Service. Independent project with no NASA endorsement.
