# Contour Explorer — Implementation Notes

How the code is organised and why. The mathematics, ranges and defaults are in [model.md](model.md).

## Architecture

Two screens, `src/explore/` and `src/surface/`, each with its own instance of one model class.

- `src/common/model/ContourModel.ts`: surface, probe \(x, y\), angle, `revealProperty`, `criticalProperty`, `yawProperty` (Surface screen only), and the Explore guess (`guessProperty`, `committedProperty`, `checkGuess()`).
- `src/common/model/ContourMath.ts`: pure functions — the surface library, `direction`, `directionalDerivative`, `classify`, `criticalPoints`, `contourLevels`, `sampleGrid`, `contourSegments`.
- `src/common/model/SurfaceData.ts`: `surfaceData(surface)` computes everything that does not depend on the probe — grid, percentile range, full height range, levels, contour segments, critical points, `gradientScale` — once per surface and caches it in a module-level `Map`.
- `src/common/LabView.ts`: shared screen shell, `PlotCanvas`, `Plane` and control helpers. `src/common/Projection.ts`: orthographic projection.
- Views: `ExploreScreenView.ts` (colour map, contours, probe, u grip, guess panel) and `SurfaceScreenView.ts` (mesh, slice, slice graph on the same canvas).

## Key design decisions

- **`LabView.ts` is shared with CirculationLab** and `Projection.ts` with CirculationLab and DoubleIntegralBuilder; keep the copies identical apart from the prefix.
- **Per-surface cache.** Sampling 101² points, marching nine levels and running Newton from 169 seeds is too slow to repeat per frame; only the probe's own level curve is traced live (`contourSegments` on the cached grid).
- **Fixed gradient scale per surface** (`0.9 / p75(|∇f|)`), not per probe, so the arrow's length shows how steep the surface is there.
- **The guess lives in `ContourModel`**, not in the shared `Prediction`/`GatedNode` files the other math sims use: the answer is an angle, judged with `atan2(|u × ∇f|, u · ∇f)` (accurate near 0° and 180°, where `acos` is not), and the reveal is a checkbox enabled by `committedProperty`. A surface change clears the guess and the reveal in the constructor's `lazyLink`.
- **u starts at 0°** so the default state is not already the answer.
- **The Hessian is differenced from the analytic gradient**, so no surface needs hand-written second derivatives.

## Query parameters and preferences

Declared and documented in `src/preferences/contourExplorerQueryParameters.ts`; both are
`public` and both are live Preferences → Simulation checkboxes. `main.ts` builds one
`ContourExplorerPreferencesModel` and passes it positionally to `ExploreScreen`; Reset All does
not touch preferences.

| Parameter | Type (default) | Effect in `ExploreScreenView` |
|---|---|---|
| `predictFirst` | boolean (`true`) | Off: the Reveal checkbox is enabled without a checked guess and the guess prompt, Check button and feedback are hidden. Turning it back on with no guess checked clears the reveal. `ContourModel` is unchanged. |
| `showColorMap` | boolean (`true`) | Off: `paintColorMap` is skipped, leaving the contour lines alone. The Surface screen's mesh shading is unaffected. |

## Rendering

- Colour map: one opaque rectangle per cell, blended with the panel background and enlarged by 0.7 px, so antialiased cell edges leave no seams.
- The u arrow tip is pulled in along its own direction (`visibleDirectionTip`) so the grip stays on the 590 × 420 canvas.
- Surface: a 26 × 26 quad mesh projected with `orthographic(yaw, 32, 52, [190, 250])`, painter-sorted, then the slice and tangent. The slice graph uses the right part of the same canvas (`SURFACE_SLICE`), and its vertical range includes the tangent's ends so the tangent is never clipped.

## Accessibility

- Explore: drag anywhere on the plot (or Tab to it and use the arrow keys, 0.05, Shift 0.01) to move the probe. The grip on u's tip is pointer only; the angle slider is the keyboard path.
- Surface: horizontal drag on the 3D part of the canvas turns the view at 0.4° per pixel (pointer only); the view-angle slider is the keyboard path.
- Explore announces surface changes, reveal on/off (with the derivative readout), critical points shown, and probe moves as context responses. The live `details` text carries the formula, probe, angle, derivatives (as `?` until revealed) and critical points.

## Testing

- `tests/contour-math.test.ts`: saddle uphill/downhill/level directions and zero slope at the centre; unit directions; every analytic gradient against finite differences; critical points and their classification; marching squares; the steepest-ascent guess (angle measured, gradient revealed, cleared on a new surface).
- `tests/explore-preferences.test.ts`: both preferences start from their query parameters, `predictFirst` gates the Reveal checkbox live, and the plot repaints on `showColorMap`.
- `tests/browser/plot-keyboard.spec.ts`: keyboard operation of the plot in a real browser.
