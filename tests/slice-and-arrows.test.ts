import { Color, type Node } from "scenerystack/scenery";
import { describe, expect, it } from "vitest";
import Colors from "../src/ContourExplorerColors.js";
import {
  EXTENT,
  PLOT_HEIGHT,
  PLOT_WIDTH,
  SLICE_HALF,
  SURFACE_SLICE,
  TANGENT_REACH,
} from "../src/ContourExplorerConstants.js";
import { Plane, PlotCanvas } from "../src/common/LabView.js";
import { directionalDerivative, gradient, height, type Point, surfaces } from "../src/common/model/ContourMath.js";
import { ContourModel } from "../src/common/model/ContourModel.js";
import { sliceRange } from "../src/common/model/SliceMath.js";
import { surfaceData } from "../src/common/model/SurfaceData.js";
import { gradientArrow } from "../src/explore/view/mapArrows.js";
import { SurfaceScreenView } from "../src/surface/view/SurfaceScreenView.js";

const PROBES = [-2.3, -1.5, -0.5, 0, 1, 1.5, 2.3].flatMap((x) =>
  [-2.3, -1.5, -0.5, 0, 1, 1.5, 2.3].map((y): Point => [x, y]),
);

function findPlot(root: Node): PlotCanvas | null {
  if (root instanceof PlotCanvas) {
    return root;
  }
  for (const child of root.children) {
    const found = findPlot(child);
    if (found) {
      return found;
    }
  }
  return null;
}

/** Paints the plot and returns every stroked path with its style. */
function strokedPaths(plot: PlotCanvas): { points: Point[]; style: unknown }[] {
  const strokes: { points: Point[]; style: unknown }[] = [];
  let points: Point[] = [];
  const context = document.createElement("canvas").getContext("2d");
  if (!context) {
    throw new Error("no 2D context");
  }
  context.beginPath = () => {
    points = [];
  };
  context.moveTo = (x, y) => {
    points.push([x, y]);
  };
  context.lineTo = (x, y) => {
    points.push([x, y]);
  };
  context.stroke = () => {
    strokes.push({ points, style: context.strokeStyle });
  };
  plot.paintCanvas(context);
  return strokes;
}

describe("slice graph", () => {
  it("has a range that holds the slice and the tangent in every direction", () => {
    for (const surface of surfaces) {
      for (const probe of PROBES) {
        const range = sliceRange(surface, probe);
        const f0 = height(surface, probe);
        for (let angle = 0; angle < 360; angle += 7) {
          const slope = directionalDerivative(surface, probe, angle);
          expect(range.contains(f0 + TANGENT_REACH * slope)).toBe(true);
          const [u, v] = [Math.cos((angle * Math.PI) / 180), Math.sin((angle * Math.PI) / 180)];
          for (let t = 0; t <= SLICE_HALF; t += 0.1) {
            const point: Point = [probe[0] + t * u, probe[1] + t * v];
            if (Math.max(Math.abs(point[0]), Math.abs(point[1])) <= EXTENT) {
              expect(range.contains(height(surface, point))).toBe(true);
            }
          }
        }
      }
    }
  });

  it("draws its steepest tangent along the gradient", () => {
    const model = new ContourModel();
    const plot = findPlot(new SurfaceScreenView(model));
    if (!plot) {
      throw new Error("no plot");
    }
    const tangentColor = Colors.secondaryPlotColorProperty.value.toCSS();
    const drawnSlope = () => {
      // The only stroke in the tangent colour inside the graph box; the 3D tangent lies left of it.
      const tangent = strokedPaths(plot).find(
        ({ points, style }) => style === tangentColor && points.every(([x]) => x > SURFACE_SLICE.left),
      );
      const [a, b] = tangent?.points ?? [];
      if (!(a && b)) {
        throw new Error("no tangent");
      }
      return (a[1] - b[1]) / (b[0] - a[0]);
    };
    for (const [surface, x, y] of [
      ["valley", 1.5, 1.5],
      ["saddle", 1, -1.5],
      ["waves", 0.5, 1],
    ] as const) {
      model.surfaceProperty.value = surface;
      model.xProperty.value = x;
      model.yProperty.value = y;
      let best = { angle: 0, slope: Number.NEGATIVE_INFINITY };
      for (let angle = 0; angle < 360; angle += 5) {
        model.angleProperty.value = angle;
        const slope = drawnSlope();
        if (slope > best.slope) {
          best = { angle, slope };
        }
      }
      const [gx, gy] = gradient(surface, [x, y]);
      const uphill = (Math.atan2(gy, gx) * 180) / Math.PI;
      const offset = Math.abs(((best.angle - uphill + 540) % 360) - 180);
      expect(offset).toBeLessThanOrEqual(2.5);
    }
  });
});

describe("gradient arrow", () => {
  it("keeps its tip and projection on the canvas, in proportion", () => {
    const range = { min: -EXTENT, max: EXTENT };
    const model = new ContourModel();
    const domain = model.xProperty.range.copy();
    domain.setMinMax(range.min, range.max);
    const plane = new Plane(domain, domain);
    let shortened = 0;
    for (const surface of surfaces) {
      const { gradientScale } = surfaceData(surface);
      for (const probe of PROBES) {
        const slopes = gradient(surface, probe);
        const magnitude = Math.hypot(...slopes);
        for (let angle = 0; angle < 360; angle += 15) {
          const { tip, foot, toScale } = gradientArrow(plane, probe, slopes, angle, gradientScale);
          for (const [x, y] of [tip, foot]) {
            expect(x).toBeGreaterThan(0);
            expect(x).toBeLessThan(PLOT_WIDTH);
            expect(y).toBeGreaterThan(0);
            expect(y).toBeLessThan(PLOT_HEIGHT);
          }
          const start = plane.project(probe);
          const length = (end: Point) => Math.hypot(end[0] - start[0], end[1] - start[1]);
          const slope = Math.abs(directionalDerivative(surface, probe, angle));
          expect(length(foot) * magnitude).toBeCloseTo(length(tip) * slope, 3);
          shortened += toScale ? 0 : 1;
        }
      }
    }
    expect(shortened).toBeGreaterThan(0);
  });
});

describe("contour levels and labels", () => {
  it("labels every level of every surface on its own contour", () => {
    for (const surface of surfaces) {
      const { levels, labels } = surfaceData(surface);
      expect(labels.map(({ level }) => level)).toEqual(levels);
      for (const { level, point } of labels) {
        expect(Math.abs(height(surface, point) - level)).toBeLessThan(0.05);
      }
    }
  });

  it("puts contours on the floor of the valley", () => {
    const { levels, levelStep } = surfaceData("valley");
    expect(levels.filter((level) => level <= 1).length).toBeGreaterThanOrEqual(3);
    expect(levelStep).toBeNull();
    expect(surfaceData("bowl").levelStep).toBeGreaterThan(0);
  });
});

describe("projector colours", () => {
  it("separate the probe and gradient from the contours and both ends of the shading", () => {
    const projector = (property: (typeof Colors)[keyof typeof Colors]) => {
      const color = property.colorProfileMap["projector"];
      if (!color) {
        throw new Error("no projector color");
      }
      return Color.toColor(color);
    };
    const contrast = (a: Color, b: Color) => {
      const [low = 0, high = 0] = [a, b].map(luminance).sort((p, q) => p - q);
      return (high + 0.05) / (low + 0.05);
    };
    const background = projector(Colors.panelBackgroundColorProperty);
    const probe = projector(Colors.probeColorProperty);
    const slope = projector(Colors.secondaryPlotColorProperty);
    expect(contrast(probe, projector(Colors.textColorProperty))).toBeGreaterThanOrEqual(3);
    for (const hue of [Colors.highShadeColorProperty, Colors.lowShadeColorProperty]) {
      const shading = Color.interpolateRGBA(background, projector(hue), 0.46);
      expect(contrast(probe, shading)).toBeGreaterThanOrEqual(3);
      expect(contrast(slope, shading)).toBeGreaterThanOrEqual(3);
    }
  });
});

/** WCAG relative luminance. */
function luminance({ red, green, blue }: Color): number {
  const [r = 0, g = 0, b = 0] = [red, green, blue].map((channel) => {
    const value = channel / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
