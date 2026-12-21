/**
 * By-hand headless soak: npm run test:soak:headless (never in CI).
 *
 * List the screens exactly as main.ts builds them. The harness in
 * tests/helpers/headlessSoak.ts (template-owned) presses every control, sets every slider,
 * steps, switches screens, flips the color profile and locale, presses Reset All, and
 * fails when listener counts, node counts or retained heap rise after every round.
 *
 * Add `actions` for what only this sim can do (record/clear, add/remove objects) and
 * `exclude` for controls that must not be pressed headless.
 */

import { StringProperty } from "scenerystack/axon";
import { Tandem } from "scenerystack/tandem";
import ContourExplorerColors from "../../src/ContourExplorerColors.js";
import { surfaces } from "../../src/common/model/ContourMath.js";
import { surfaceData } from "../../src/common/model/SurfaceData.js";
import { ExploreScreen } from "../../src/explore/ExploreScreen.js";
import { ContourExplorerPreferencesModel } from "../../src/preferences/ContourExplorerPreferencesModel.js";
import { SurfaceScreen } from "../../src/surface/SurfaceScreen.js";
import { describeHeadlessSoak } from "../helpers/headlessSoak.js";

// Pre-warm the bounded 7-surface memo table that PlotCanvas.paintCanvas populates in round 0
// in a browser; headless soak has no Display, so criticalLine would otherwise fault ~1 surface
// per round into the cache depending on when criticalProperty lands true.
for (const surface of surfaces) {
  surfaceData(surface);
}

describeHeadlessSoak({
  screens: () => [
    new ExploreScreen(new ContourExplorerPreferencesModel(), {
      name: new StringProperty("Explore"),
      tandem: Tandem.OPT_OUT,
    }),
    new SurfaceScreen({ name: new StringProperty("Surface"), tandem: Tandem.OPT_OUT }),
  ],
  tracked: () => ({ ContourExplorerColors }),
});
