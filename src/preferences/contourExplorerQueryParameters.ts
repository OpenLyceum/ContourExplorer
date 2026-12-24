/**
 * contourExplorerQueryParameters.ts
 *
 * Sim-specific startup query parameters. This is the single place where every
 * sim-specific query parameter is declared and documented. Public-facing
 * parameters (intended for end users / sharing links) must set `public: true`.
 *
 * ── How to add a query parameter ──────────────────────────────────────────────
 * 1. Add an entry below with a `type`, `defaultValue`, and (if user-facing)
 *    `public: true`. Add `isValidValue` to bound numeric ranges.
 * 2. If it should also be user-editable at runtime, surface it as a preference
 *    in ContourExplorerPreferencesModel (initialize that Property from this query parameter).
 *
 * Usage: append e.g. `?predictFirst=false&showColorMap=false` to the sim URL.
 */
import { logGlobal } from "scenerystack/phet-core";
import { QueryStringMachine } from "scenerystack/query-string-machine";
import ContourExplorerNamespace from "../ContourExplorerNamespace.js";

const contourExplorerQueryParameters = QueryStringMachine.getAll({
  /**
   * Whether the Explore screen asks the student to aim u straight uphill and
   * press Check before ∇f can be revealed. On by default: guessing the steepest
   * direction from the contours alone is the point of the screen. Turn it off
   * for a lecture demo or a worked example, where the Reveal checkbox should
   * work from the start. Also editable in Preferences → Simulation.
   */
  predictFirst: {
    type: "boolean",
    defaultValue: true,
    public: true,
  },

  /**
   * Whether the Explore screen shades its contour map by height (one hue above
   * the middle level, another below). On by default. Turn it off to leave the
   * contour lines alone, as on a printed topographic map, so students must
   * read uphill from the values on the contours instead of the colour (the
   * line spacing gives only the steepness). Also editable in Preferences → Simulation.
   */
  showColorMap: {
    type: "boolean",
    defaultValue: true,
    public: true,
  },
});

ContourExplorerNamespace.register("contourExplorerQueryParameters", contourExplorerQueryParameters);

// Log query parameters (for the console / PhET-iO).
logGlobal("phet.chipper.queryParameters");

export default contourExplorerQueryParameters;
