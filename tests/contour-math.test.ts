import { describe, expect, it } from "vitest";
import {
  classify,
  contourLevels,
  contourSegments,
  criticalPoints,
  direction,
  directionalDerivative,
  gradient,
  height,
  sampleGrid,
  surfaces,
} from "../src/common/model/ContourMath.js";
import { ContourModel } from "../src/common/model/ContourModel.js";

describe("contour probes", () => {
  it("gives the saddle's uphill, downhill, and level directions", () => {
    const point = [1, 1] as const;
    expect(height("saddle", point)).toBe(0);
    expect(gradient("saddle", point)).toEqual([2, -2]);
    expect(directionalDerivative("saddle", point, 45)).toBeCloseTo(0, 12);
    expect(directionalDerivative("saddle", point, 315)).toBeCloseTo(Math.sqrt(8), 12);
    expect(directionalDerivative("saddle", point, 135)).toBeCloseTo(-Math.sqrt(8), 12);
  });

  it("has zero slope at the saddle center in every direction", () => {
    for (const angle of [0, 45, 90, 167, 270, 360]) {
      expect(directionalDerivative("saddle", [0, 0], angle)).toBeCloseTo(0, 12);
    }
    expect(height("saddle", [0.1, 0])).toBeGreaterThan(0);
    expect(height("saddle", [0, 0.1])).toBeLessThan(0);
  });

  it("uses unit directions and the bowl gradient", () => {
    expect(Math.hypot(...direction(17))).toBeCloseTo(1, 12);
    expect(gradient("bowl", [2, -1])).toEqual([4, -2]);
    expect(directionalDerivative("bowl", [2, -1], 90)).toBeCloseTo(-2, 12);
  });
});

describe("surface library", () => {
  it("pairs every surface with its gradient", () => {
    for (const surface of surfaces) {
      for (const point of [
        [0.3, -0.7],
        [-1.1, 0.4],
        [1.6, 1.2],
      ] as const) {
        const h = 1e-6;
        const [gx, gy] = gradient(surface, point);
        const dx = (height(surface, [point[0] + h, point[1]]) - height(surface, [point[0] - h, point[1]])) / (2 * h);
        const dy = (height(surface, [point[0], point[1] + h]) - height(surface, [point[0], point[1] - h])) / (2 * h);
        expect(gx).toBeCloseTo(dx, 5);
        expect(gy).toBeCloseTo(dy, 5);
      }
    }
  });

  it("finds and classifies critical points", () => {
    const kinds = (surface: (typeof surfaces)[number]) =>
      criticalPoints(surface, 2.35).map(({ point, kind }) => ({
        x: Math.round(point[0] * 100) / 100 + 0,
        y: Math.round(point[1] * 100) / 100 + 0,
        kind,
      }));
    expect(kinds("bowl")).toEqual([{ x: 0, y: 0, kind: "minimum" }]);
    expect(kinds("saddle")).toEqual([{ x: 0, y: 0, kind: "saddle" }]);
    expect(kinds("hill")).toEqual([{ x: 0, y: 0, kind: "maximum" }]);
    expect(kinds("monkey")).toEqual([{ x: 0, y: 0, kind: "degenerate" }]);
    expect(kinds("valley")).toEqual([{ x: 1, y: 1, kind: "minimum" }]);
    const hills = criticalPoints("twoHills", 2.35)
      .map(({ kind }) => kind)
      .sort((a, b) => a.localeCompare(b));
    expect(hills).toEqual(["maximum", "maximum", "saddle"]);
    const at = (surface: (typeof surfaces)[number], kind: string) =>
      kinds(surface)
        .filter((point) => point.kind === kind)
        .map(({ x, y }) => [x, y])
        .sort(([a = 0, b = 0], [c = 0, d = 0]) => a - c || b - d);
    expect(at("twoHills", "maximum")).toEqual([
      [-0.96, 0.59],
      [0.98, 0.01],
    ]);
    expect(at("twoHills", "saddle")).toEqual([[-0.12, 0.34]]);
    expect(at("waves", "maximum")).toEqual([[1.57, 0]]);
    expect(at("waves", "minimum")).toEqual([[-1.57, 0]]);
    expect(at("waves", "saddle")).toEqual([
      [0, -1.57],
      [0, 1.57],
    ]);
    // 2 sin x cos y: maxima and minima at (±π/2, 0), saddles at (0, ±π/2).
    expect(classify("waves", [Math.PI / 2, 0])).toBe("maximum");
    expect(classify("waves", [0, Math.PI / 2])).toBe("saddle");
  });

  it("traces level curves by marching squares", () => {
    const grid = sampleGrid("bowl", 2, 80);
    const segments = contourSegments(grid, 2, 1);
    expect(segments.length).toBeGreaterThan(40);
    for (const [a, b] of segments) {
      expect(Math.hypot(...a)).toBeCloseTo(1, 2);
      expect(Math.hypot(...b)).toBeCloseTo(1, 2);
    }
    expect(contourLevels(0, 9, 9)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
  });

  it("traces a cell crossed on all four edges, and a level equal to grid values", () => {
    const crossed = contourSegments(
      [
        [1, -1],
        [-1, 1],
      ],
      1,
      0,
    );
    expect(crossed).toHaveLength(2);
    const ends = crossed.flat().map(([x, y]) => `${x + 0},${y + 0}`);
    expect(new Set(ends)).toEqual(new Set(["0,-1", "1,0", "0,1", "-1,0"]));
    // f = x sampled at −1, 0, 1: the level 0 runs through grid points and is drawn once.
    const row = [-1, 0, 1];
    const through = contourSegments([row, row, row], 1, 0);
    expect(through).toHaveLength(2);
    expect(through.flat().every(([x]) => x === 0)).toBe(true);
  });
});

describe("steepest-ascent guess", () => {
  it("measures u against ∇f, reveals the gradient, and asks again on a new surface", () => {
    const model = new ContourModel();
    expect(model.committedProperty.value).toBe(false);
    // Bowl at (1, 1): ∇f points along 45°.
    model.angleProperty.value = 45;
    model.checkGuess();
    expect(model.guessProperty.value).toBeCloseTo(0, 6);
    expect(model.revealProperty.value).toBe(true);
    model.angleProperty.value = 225;
    model.checkGuess();
    expect(model.guessProperty.value).toBeCloseTo(180, 6);
    model.surfaceProperty.value = "saddle";
    expect(model.committedProperty.value).toBe(false);
    expect(model.revealProperty.value).toBe(false);
    model.dispose();
  });

  it("drops the verdict when the probe or u moves, but leaves Reveal unlocked", () => {
    const model = new ContourModel();
    for (const property of [model.xProperty, model.yProperty, model.angleProperty]) {
      model.checkGuess();
      expect(model.guessProperty.value).not.toBeNull();
      property.value += 0.5;
      expect(model.guessProperty.value).toBeNull();
      expect(model.committedProperty.value).toBe(true);
      expect(model.revealProperty.value).toBe(true);
    }
    model.reset();
    expect(model.committedProperty.value).toBe(false);
    model.dispose();
  });

  it("judges what the readouts show: whole degrees, and ∇f = (0, 0) as flat", () => {
    const model = new ContourModel();
    model.angleProperty.value = 45 + 10.3;
    model.checkGuess();
    expect(model.guessProperty.value).toBe(10);
    model.surfaceProperty.value = "waves";
    model.xProperty.value = 1.57;
    model.yProperty.value = 0;
    model.checkGuess();
    expect(model.guessProperty.value).toBeNaN();
    model.dispose();
  });
});
