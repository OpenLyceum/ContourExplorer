# Implementation Notes — Contour Explorer

## Architecture & File Map

The simulation follows the standard SceneryStack bootstrap chain (`src/main.ts` imports `src/brand.ts` → `src/splash.ts` → `src/assert.ts` → `src/init.ts` first) and registers two screens that share a common model class (`ContourModel`, instantiated independently per screen):

| Screen package | Screen | View | Keyboard help |
|---|---|---|---|
| `src/explore/` | `ExploreScreen.ts` | `ExploreScreenView.ts` | `ExploreKeyboardHelpContent.ts` |
| `src/surface/` | `SurfaceScreen.ts` | `SurfaceScreenView.ts` | `SurfaceKeyboardHelpContent.ts` |

### Core & Shared Modules

- `src/ContourExplorerConstants.ts`: Hoisted layout dimensions (`SCREEN_VIEW_MARGIN`, `PANEL_CORNER_RADIUS`, `PLOT_WIDTH = 590`, `PLOT_HEIGHT = 420`, `PLOT_MARGIN`, `PANEL_MIN_WIDTH`, `PANEL_GAP`, `TITLE_TO_PLOT_GAP`), 3D surface & slice layout constants (`SURFACE_MESH = 26`, `SURFACE_PITCH = 32`, `SURFACE_VIEW`, `SURFACE_SLICE`, `SLICE_HALF = 2`, `SURFACE_RELIEF = 2.2`, `YAW_PER_PIXEL = 0.4`), and contour-grid constants (`EXTENT = 2.35`, `GRID = 100`, `CONTOUR_LEVEL_COUNT = 9`).
- `src/ContourExplorerColors.ts`: `ProfileColorProperty` color definitions supporting default and Projector Mode profiles.
- `src/ContourExplorerNamespace.ts`: Simulation namespace registration.
- `src/common/model/ContourMath.ts`: Pure math library—7 surfaces (`surfaces`, `formula`, `height`, `gradient`), `direction`, `directionalDerivative`, Hessian `classify`, Newton `criticalPoints`, `contourLevels`, `sampleGrid`, and marching-squares `contourSegments`.
- `src/common/model/SurfaceData.ts`: Lazy per-surface memoized cache (`surfaceData`) storing the sampled height grid, percentile range (`low`, `high`), full 3D height bounds (`floor`, `ceiling`), contour levels and marching-squares segments, critical points, and fixed `gradientScale`.
- `src/common/model/ContourModel.ts`: Reactive Axon model owning `surfaceProperty`, `xProperty`, `yProperty`, `angleProperty`, `revealProperty`, `criticalProperty`, and `yawProperty`.
- `src/common/LabView.ts`: Shared screen shell and widget helpers kept in sync with `CirculationLab` (`LabView`, `PlotCanvas`, `Plane`, `computed`, `format`, `slider`, `checkbox`, `comboBox`, `button`, `choice`, `addPointDrag`, and canvas primitives `line`, `arrow`, `dot`, `plotLabel`).
- `src/common/LabScreenSummaryContent.ts`: Extracted `ScreenSummaryContent` subclass used by `LabView`.
- `src/common/Projection.ts`: Orthographic 3D projection (`orthographic`) shared with `CirculationLab` and `DoubleIntegralBuilder`.
- `src/common/ContourExplorerButtonOptions.ts`, `src/common/ContourExplorerPanel.ts`, `src/common/ContourExplorerScreenIcons.ts`: Shared styling, panel wrapper, and screen icons.

## Rendering Details

- **Explore screen (`ExploreScreenView.ts`):**
  - Paints the height color map cell-by-cell (`paintColorMap`), blending each cell’s color with `panelBackgroundColorProperty` via `Color.interpolateRGBA` and painting opaque slightly overlapping rectangles (`+0.7` px) so adjacent cells leave no antialiasing seams.
  - Draws cached marching-squares contours from `surfaceData`, then computes the live probe level curve via `contourSegments(data.grid, EXTENT, height(surface, point))` and its perpendicular tangent line.
  - Clamps the displayed direction arrow tip (`visibleDirectionTip`) to an inset box inside the `590 × 420` canvas so the tip drag grip remains accessible even when the probe sits near a border.
- **Surface screen (`SurfaceScreenView.ts`):**
  - Builds a `26 × 26` quad mesh, projects corners via `orthographic(yaw, 32, 52, [190, 250])`, and depth-sorts quads (painter’s algorithm) before drawing the 3D slice curve, tangent arrow, and probe dot.
  - Draws the 1D slice plot \(g(t) = f(\mathbf{p} + t\mathbf{u})\) directly on the right side of the same `PlotCanvas` (`SURFACE_SLICE = { left: 395, right: 575, top: 70, bottom: 330 }`), including the tangent segment endpoints in the vertical auto-scaling bounds so the tangent never clips outside the axes.

## Interactive Handles & Keyboard Navigation

| Screen | Direct pointer interaction | Keyboard interaction |
|---|---|---|
| **Explore** | Drag anywhere on the plot (`addPointDrag`) to move the probe `(x, y)`; drag the pointer-only `Circle` grip at the tip of `u` to rotate direction angle `θ` | Tab to the plot target to move `(x, y)` with arrow keys (`0.05` step; Shift `0.01`), or use the surface combo box, `x`/`y`/angle sliders, and Reveal / Critical points checkboxes |
| **Surface** | Drag horizontally across the 3D view (`x < SLICE.left - 15`) to rotate yaw (`YAW_PER_PIXEL = 0.4`) | Use the surface combo box and the `x`, `y`, direction angle, and view-angle sliders |

## Accessibility, Localization & Preferences

- **PDOM structure:** `LabView` wraps `title`, `plot`, `panel`, `reset`, and `listParent` inside an inner `content` `Node` with `pdomOrder: [config.plot, panel, reset]` rather than setting `pdomOrder` on `ScreenView`.
- **Summaries & keyboard help:** Live screen descriptions pass through `LabScreenSummaryContent`; each screen pairs with its own `*KeyboardHelpContent.ts`.
- **Localization:** Dynamic locale switching via `src/i18n/StringManager.ts` and `src/i18n/strings_en.json`, `src/i18n/strings_es.json`, and `src/i18n/strings_fr.json`.
- **Preferences & query parameters:** `src/main.ts` enables Projector Mode, Interactive Highlights, and Dynamic Locale. Simulation-specific scaffolding lives in `src/preferences/ContourExplorerPreferencesModel.ts`, `src/preferences/ContourExplorerPreferencesNode.ts`, and `src/preferences/contourExplorerQueryParameters.ts` (currently no custom preferences or public query parameters).

## Disposal & Memory Management

- `ContourModel` stores all seven Axon properties in `readonly properties` and disposes each in `dispose()`.
- `PlotCanvas` unlinks model, color, and locale dependencies on disposal.
- `addPointDrag`, the Explore direction `grip` (`Circle` + `DragListener`), and the Surface yaw overlay (`Rectangle` + `DragListener`) register their listeners and child nodes with `plot.addDisposable(...)`. Note that `ExploreScreenView` creates a `Multilink` syncing the direction grip to `(x, y, angle)` on the long-lived screen view.

## Tooling & Testing

- **Runtime & stack:** Node `>=26`, TypeScript 7, Biome, Vite 8, SceneryStack 3, Knip (`npm run check:unused`), and dependency-cruiser (`npm run check:architecture`).
- **Unit & model tests (Vitest + happy-dom):**
  - `tests/setup.ts`: test environment setup.
  - `tests/contour-math.test.ts`: verifies saddle/bowl directional derivatives, analytic gradients against finite differences across all 7 surfaces, critical-point detection and Hessian classification, `contourLevels`, and marching-squares accuracy.
  - `tests/memory-leak.test.ts` (with `tests/helpers/memoryLeak.ts`): verifies GC reclamation and disposal idempotency for `ContourModel`.
- **Policy & architecture tests:** `tests/architecture.node-test.ts` and `tests/biome-plugins.node-test.ts` (`npm run test:architecture`).
- **Browser, soak & fuzz tests (Playwright / Vitest):**
  - `tests/browser/plot-keyboard.spec.ts` (`npm run test:browser`): Playwright keyboard tests on plot controls.
  - `tests/soak/headless.soak.ts` (with `tests/helpers/headlessSoak.ts`) and `tests/soak/browser.spec.ts` (`npm run test:soak`).
  - `tests/fuzz/fuzz.spec.ts` (`npm run test:fuzz`, `test:fuzz:quick`, `test:fuzz:long`).
