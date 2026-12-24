import { Range } from "scenerystack/dot";
import { EXTENT, SLICE_HALF, TANGENT_REACH } from "../../ContourExplorerConstants.js";
import { direction, gradient, height, type Point, type Surface } from "./ContourMath.js";

const ANGLE_STEP = 5;
const RADIUS_STEPS = 24;
/** Least distance from f(p) to either end of the range, so a flat slice still has room. */
const MIN_HALF_RANGE = 0.5;
const PADDING = 0.05;

/** Whether a point is on the square |x|, |y| ≤ EXTENT that the surface is drawn over. */
export function insideSquare([x, y]: Point): boolean {
  return Math.abs(x) <= EXTENT && Math.abs(y) <= EXTENT;
}

/**
 * The vertical range of the slice graph at a probe. It covers the slices in every direction and
 * the steepest tangent, so it does not depend on u: turning u changes the drawn slope and never
 * the scale.
 */
export function sliceRange(surface: Surface, probe: Point): Range {
  const center = height(surface, probe);
  const half = Math.max(MIN_HALF_RANGE, TANGENT_REACH * Math.hypot(...gradient(surface, probe)));
  let low = center - half;
  let high = center + half;
  for (let angle = 0; angle < 360; angle += ANGLE_STEP) {
    const [u, v] = direction(angle);
    for (let i = 1; i <= RADIUS_STEPS; i++) {
      const t = (SLICE_HALF * i) / RADIUS_STEPS;
      const point: Point = [probe[0] + t * u, probe[1] + t * v];
      if (insideSquare(point)) {
        const value = height(surface, point);
        low = Math.min(low, value);
        high = Math.max(high, value);
      }
    }
  }
  const padding = PADDING * (high - low);
  return new Range(low - padding, high + padding);
}
