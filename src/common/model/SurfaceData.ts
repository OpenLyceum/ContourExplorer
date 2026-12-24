import { CONTOUR_LEVEL_COUNT, EXTENT, GRID } from "../../ContourExplorerConstants.js";
import {
  type CriticalPoint,
  contourLevels,
  contourSegments,
  criticalPoints,
  customLevels,
  gradient,
  type Point,
  type Surface,
  sampleGrid,
} from "./ContourMath.js";

/** Where its contour allows, a label stays this far (model units) from the map's edge and from the axes. */
const LABEL_EDGE_GAP = 0.2;
const LABEL_AXIS_GAP = 0.3;

type ContourLabel = { readonly level: number; readonly point: Point };

/** One value label per level, on its contour and as far as possible from the labels already placed. */
function contourLabels(levels: readonly number[], contours: readonly [Point, Point][][]): ContourLabel[] {
  const labels: ContourLabel[] = [];
  for (const [index, level] of levels.entries()) {
    const all = (contours[index] ?? []).map(([start]) => start);
    const inner = all.filter(([x, y]) => Math.max(Math.abs(x), Math.abs(y)) < EXTENT - LABEL_EDGE_GAP);
    const offAxes = inner.filter(([x, y]) => Math.min(Math.abs(x), Math.abs(y)) > LABEL_AXIS_GAP);
    let best: Point | null = null;
    let bestClearance = -1;
    for (const point of [offAxes, inner, all].find((points) => points.length > 0) ?? []) {
      const clearance = Math.min(
        2 * EXTENT,
        ...labels.map((label) => Math.hypot(label.point[0] - point[0], label.point[1] - point[1])),
      );
      if (clearance > bestClearance) {
        best = point;
        bestClearance = clearance;
      }
    }
    if (best) {
      labels.push({ level, point: best });
    }
  }
  return labels;
}

/** Everything about a surface that does not depend on the probe, computed once. */
export type SurfaceData = {
  grid: number[][];
  low: number;
  high: number;
  /** The height range of the full 3D surface. */
  floor: number;
  ceiling: number;
  levels: readonly number[];
  /** The spacing of the levels, or null when they are uneven. */
  levelStep: number | null;
  contours: [Point, Point][][];
  labels: ContourLabel[];
  critical: CriticalPoint[];
  /** Model units of arrow per unit of |∇f|, fixed per surface so arrow length shows magnitude. */
  gradientScale: number;
};

const cache = new Map<Surface, SurfaceData>();

export function surfaceData(surface: Surface): SurfaceData {
  const cached = cache.get(surface);
  if (cached) {
    return cached;
  }
  const grid = sampleGrid(surface, EXTENT, GRID);
  const values = grid.flat().sort((a, b) => a - b);
  const quantile = (q: number) => values[Math.floor(q * (values.length - 1))] ?? 0;
  // Levels cover the bulk of the values, so a steep rim does not starve the interesting middle.
  const custom = customLevels(surface);
  const levels = custom ?? contourLevels(quantile(0.01), quantile(0.9), CONTOUR_LEVEL_COUNT);
  const contours = levels.map((level) => contourSegments(grid, EXTENT, level));
  const slopes = grid
    .flatMap((row, j) =>
      row.map((_, i) => {
        const [a, b] = gradient(surface, [-EXTENT + (2 * EXTENT * i) / GRID, -EXTENT + (2 * EXTENT * j) / GRID]);
        return Math.hypot(a, b);
      }),
    )
    .sort((a, b) => a - b);
  const typical = slopes[Math.floor(0.75 * (slopes.length - 1))] ?? 1;
  const data = {
    grid,
    low: quantile(0.01),
    high: quantile(0.9),
    floor: quantile(0),
    ceiling: quantile(1),
    levels,
    levelStep: custom ? null : (levels[1] ?? 1) - (levels[0] ?? 0),
    contours,
    labels: contourLabels(levels, contours),
    critical: criticalPoints(surface, EXTENT),
    gradientScale: 0.9 / Math.max(typical, 1e-6),
  };
  cache.set(surface, data);
  return data;
}
