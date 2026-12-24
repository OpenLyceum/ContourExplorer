import { DIRECTION_LENGTH, PLOT_HEIGHT, PLOT_MARGIN, PLOT_WIDTH } from "../../ContourExplorerConstants.js";
import type { Plane } from "../../common/LabView.js";
import { direction, type Point } from "../../common/model/ContourMath.js";

/** Clear space (px) kept between the canvas edge and the grip on u, or the end of the gradient arrow. */
const GRIP_INSET = PLOT_MARGIN / 2;
const TIP_INSET = 8;

/** The fraction (at most 1) of the way from `start` to `end` that stays `inset` px inside the canvas. */
function visibleFraction([x, y]: Point, [endX, endY]: Point, inset: number): number {
  const along = (start: number, delta: number, extent: number) =>
    delta === 0 ? 1 : ((delta < 0 ? inset : extent - inset) - start) / delta;
  return Math.min(1, along(x, endX - x, PLOT_WIDTH), along(y, endY - y, PLOT_HEIGHT));
}

function between([x, y]: Point, [endX, endY]: Point, fraction: number): Point {
  return [x + (endX - x) * fraction, y + (endY - y) * fraction];
}

/** Shorten the displayed arrow u along its own direction when the grip would leave the canvas. */
export function visibleDirectionTip(plane: Plane, point: Point, angle: number): Point {
  const [u, v] = direction(angle);
  const start = plane.project(point);
  const tip = plane.project([point[0] + DIRECTION_LENGTH * u, point[1] + DIRECTION_LENGTH * v]);
  return between(start, tip, visibleFraction(start, tip, GRIP_INSET));
}

/**
 * The canvas tip of ∇f, and the foot of its projection on the line of u. Where either would leave
 * the canvas both are shortened by the same factor, so they can still be compared with each other;
 * `toScale` is then false.
 */
export function gradientArrow(
  plane: Plane,
  [x, y]: Point,
  [gx, gy]: Point,
  angle: number,
  scale: number,
): { tip: Point; foot: Point; toScale: boolean } {
  const [u, v] = direction(angle);
  const slope = gx * u + gy * v;
  const start = plane.project([x, y]);
  const tip = plane.project([x + gx * scale, y + gy * scale]);
  const foot = plane.project([x + slope * scale * u, y + slope * scale * v]);
  const fraction = Math.min(visibleFraction(start, tip, TIP_INSET), visibleFraction(start, foot, TIP_INSET));
  return { tip: between(start, tip, fraction), foot: between(start, foot, fraction), toScale: fraction === 1 };
}
