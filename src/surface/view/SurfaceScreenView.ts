import { Multilink } from "scenerystack/axon";
import { roundSymmetric } from "scenerystack/dot";
import { StringUtils } from "scenerystack/phetcommon";
import { DragListener, Node, Rectangle } from "scenerystack/scenery";
import type { ScreenViewOptions } from "scenerystack/sim";
import { Utterance } from "scenerystack/utterance-queue";
import Colors from "../../ContourExplorerColors.js";
import {
  AXIS_TRIAD,
  DIRECTION_LENGTH,
  SURFACE_MESH as MESH,
  SURFACE_PITCH as PITCH,
  SURFACE_RELIEF as RELIEF,
  SURFACE_SLICE as SLICE,
  SLICE_HALF,
  TANGENT_REACH,
  SURFACE_VIEW as VIEW,
  YAW_PER_PIXEL,
} from "../../ContourExplorerConstants.js";
import {
  arrow,
  comboBox,
  computed,
  dot,
  format,
  LabView,
  line,
  localizeDecimals,
  PlotCanvas,
  pair,
  plotLabel,
  slider,
} from "../../common/LabView.js";
import {
  contourLevels,
  direction,
  directionalDerivative,
  formula,
  height,
  type Point,
  surfaces,
} from "../../common/model/ContourMath.js";
import { type ContourModel, EXTENT } from "../../common/model/ContourModel.js";
import { insideSquare, sliceRange } from "../../common/model/SliceMath.js";
import { surfaceData } from "../../common/model/SurfaceData.js";
import { orthographic } from "../../common/Projection.js";
import { StringManager } from "../../i18n/StringManager.js";

type Point3 = readonly [number, number, number];

export class SurfaceScreenView extends LabView {
  public constructor(model: ContourModel, options?: ScreenViewOptions) {
    const manager = StringManager.getInstance();
    const { controls: s, responses } = manager.getExploreA11yStrings();
    const { screenSummary, controls: t } = manager.getSurfaceA11yStrings();
    const { surfaceProperty, xProperty, yProperty, angleProperty, yawProperty } = model;
    const screenProperties = [surfaceProperty, xProperty, yProperty, angleProperty, yawProperty] as const;
    const point = (): Point => [xProperty.value, yProperty.value];
    const plain = (markup: string) => markup.replace(/<sup>([^<]*)<\/sup>/g, "^($1)").replace(/<[^>]+>/g, "");
    const formulaLine = computed(
      [surfaceProperty],
      () => `f(x, y) = ${localizeDecimals(formula(surfaceProperty.value))}`,
    );
    const coordinates = computed(
      [surfaceProperty, xProperty, yProperty],
      () => `(x, y) = ${pair(point())}    f = ${format(height(surfaceProperty.value, point()))}`,
    );
    const slope = computed(
      [surfaceProperty, xProperty, yProperty, angleProperty],
      () => `D<sub>u</sub>f = ${format(directionalDerivative(surfaceProperty.value, point(), angleProperty.value))}`,
    );
    const details = computed(
      [formulaLine, coordinates, slope, angleProperty],
      () =>
        `${plain(formulaLine.value)}. ${coordinates.value}. ${s.angleStringProperty.value} ${format(angleProperty.value)}°. ${plain(slope.value)}. ${t.sliceStringProperty.value}.`,
    );

    const plot = new PlotCanvas(screenProperties, (context, colors) => {
      const surface = surfaceProperty.value;
      const data = surfaceData(surface);
      const middle = (data.floor + data.ceiling) / 2;
      const zScale = RELIEF / Math.max(1e-9, data.ceiling - data.floor);
      // Use the same linear height scale for the mesh, probe, slice and tangent.
      const z = (value: number) => (value - middle) * zScale;
      const project = orthographic(yawProperty.value, PITCH, VIEW.scale, [VIEW.originX, VIEW.originY]);
      const at = ([px, py]: Point, value: number) => project([px, py, z(value)] as Point3);
      const step = (2 * EXTENT) / MESH;
      const quads: { depth: number; corners: Point[]; value: number }[] = [];
      for (let j = 0; j < MESH; j++) {
        for (let i = 0; i < MESH; i++) {
          const x0 = -EXTENT + i * step;
          const y0 = -EXTENT + j * step;
          const cell: Point[] = [
            [x0, y0],
            [x0 + step, y0],
            [x0 + step, y0 + step],
            [x0, y0 + step],
          ];
          const projected = cell.map((p) => at(p, height(surface, p)));
          quads.push({
            depth: projected.reduce((sum, p) => sum + p.depth, 0) / 4,
            corners: projected.map((p) => p.point),
            value: height(surface, [x0 + step / 2, y0 + step / 2]),
          });
        }
      }
      // Painter's algorithm: far quads first.
      quads.sort((a, b) => a.depth - b.depth);
      const above = Colors.highShadeColorProperty.value;
      const below = Colors.lowShadeColorProperty.value;
      for (const quad of quads) {
        const weight = Math.min(1, Math.abs(quad.value - middle) / Math.max(1e-9, (data.ceiling - data.floor) / 2));
        const fill = (quad.value >= middle ? above : below).withAlpha(0.25 + 0.55 * weight).toCSS();
        line(context, quad.corners, colors.grid, 0.6, fill);
      }
      // The slice of the surface along u through the probe, and the tangent line of slope Dᵤf.
      const [x, y] = point();
      const [u, v] = direction(angleProperty.value);
      const along = (tValue: number): Point => [x + tValue * u, y + tValue * v];
      const samples = Array.from({ length: 121 }, (_, i) => -SLICE_HALF + (2 * SLICE_HALF * i) / 120);
      const g = samples
        .filter((tValue) => insideSquare(along(tValue)))
        .map((tValue) => [tValue, height(surface, along(tValue))] as const);
      line(
        context,
        g.map(([tValue, value]) => at(along(tValue), value).point),
        colors.ink,
        3,
      );
      const f0 = height(surface, [x, y]);
      const d = directionalDerivative(surface, [x, y], angleProperty.value);
      const reach = TANGENT_REACH;
      // u itself, level at the height of the probe; the tangent leaves it by the slope Dᵤf.
      const directionTip = at(along(DIRECTION_LENGTH), f0).point;
      arrow(context, at([x, y], f0).point, directionTip, colors.ink, 2);
      plotLabel(context, "u", [directionTip[0] + 5, directionTip[1] + 12], colors.ink);
      arrow(
        context,
        at(along(-reach), f0 - reach * d).point,
        at(along(reach), f0 + reach * d).point,
        colors.alternate,
        2.5,
      );
      dot(context, at([x, y], f0).point, colors.probe, 6);
      // The x, y and z directions of the view, turning with it.
      const triad = orthographic(yawProperty.value, PITCH, AXIS_TRIAD.length, [AXIS_TRIAD.originX, AXIS_TRIAD.originY]);
      const labels = orthographic(yawProperty.value, PITCH, AXIS_TRIAD.length + 12, [
        AXIS_TRIAD.originX,
        AXIS_TRIAD.originY,
      ]);
      for (const [name, axis] of [
        ["x", [1, 0, 0]],
        ["y", [0, 1, 0]],
        ["z", [0, 0, 1]],
      ] as const) {
        const [endX, endY] = triad(axis).point;
        arrow(context, [AXIS_TRIAD.originX, AXIS_TRIAD.originY], [endX, endY], colors.ink, 1.5);
        const [labelX, labelY] = labels(axis).point;
        context.textAlign = "center";
        plotLabel(context, name, [labelX, labelY + 4], colors.ink);
        context.textAlign = "start";
      }
      plotLabel(context, `${t.viewStringProperty.value}`, [14, 22], colors.ink);

      // The slice as a graph of g(t) = f(p + t u): its slope at t = 0 is Dᵤf.
      const tangentEnds = [f0 - reach * d, f0 + reach * d] as const;
      // Fixed while u turns, so slopes can be compared by eye.
      const { min: low, max: high } = sliceRange(surface, [x, y]);
      const sx = (tValue: number) =>
        SLICE.left + ((SLICE.right - SLICE.left) * (tValue + SLICE_HALF)) / (2 * SLICE_HALF);
      const sy = (value: number) => SLICE.bottom - ((SLICE.bottom - SLICE.top) * (value - low)) / (high - low);
      for (const value of contourLevels(low, high, 5)) {
        const tickY = sy(value);
        line(
          context,
          [
            [SLICE.left, tickY],
            [SLICE.right, tickY],
          ],
          colors.grid,
          1,
        );
        context.textAlign = "right";
        plotLabel(context, format(value), [SLICE.left - 5, tickY + 4], colors.ink);
        context.textAlign = "start";
      }
      line(
        context,
        [
          [SLICE.left, SLICE.top],
          [SLICE.left, SLICE.bottom],
          [SLICE.right, SLICE.bottom],
        ],
        colors.ink,
        1,
      );
      line(
        context,
        [
          [sx(0), SLICE.top],
          [sx(0), SLICE.bottom],
        ],
        colors.grid,
        1,
      );
      line(
        context,
        g.map(([tValue, value]) => [sx(tValue), sy(value)] as Point),
        colors.ink,
        2.5,
      );
      line(
        context,
        [
          [sx(-reach), sy(tangentEnds[0])],
          [sx(reach), sy(tangentEnds[1])],
        ],
        colors.alternate,
        2.5,
      );
      dot(context, [sx(0), sy(f0)], colors.probe, 5);
      plotLabel(context, t.sliceStringProperty.value, [SLICE.left, SLICE.top - 22], colors.ink);
      plotLabel(context, "f(p + t u)", [SLICE.left + 6, SLICE.top - 4], colors.ink);
      plotLabel(context, format(-SLICE_HALF), [SLICE.left - 6, SLICE.bottom + 16], colors.ink);
      plotLabel(context, "0", [sx(0) - 4, SLICE.bottom + 16], colors.ink);
      plotLabel(context, format(SLICE_HALF), [SLICE.right - 6, SLICE.bottom + 16], colors.ink);
      plotLabel(context, "t", [SLICE.right + 4, SLICE.bottom - 4], colors.ink);
    });
    // Pointer-only: Dragging sideways on the 3D view turns it; the view-angle slider owns the keyboard path.
    const turn = new Rectangle(0, 0, SLICE.left - 15, 420, { fill: "transparent", cursor: "ew-resize" });
    let startX = 0;
    let startYaw = 0;
    const turnListener = new DragListener({
      start: (event) => {
        startX = plot.globalToLocalPoint(event.pointer.point).x;
        startYaw = yawProperty.value;
      },
      drag: (event) => {
        // The near side of the surface follows the pointer: a larger yaw moves it left.
        const dragged = plot.globalToLocalPoint(event.pointer.point).x - startX;
        yawProperty.value = yawProperty.range.constrainValue(roundSymmetric(startYaw - dragged * YAW_PER_PIXEL));
      },
    });
    turn.addInputListener(turnListener);
    plot.addChild(turn);
    plot.addDisposable(turnListener, turn);
    const listParent = new Node();
    super(
      {
        title: manager.getScreenNames().surfaceStringProperty,
        summary: screenSummary,
        details,
        plot,
        listParent,
        controls: [
          comboBox(
            surfaceProperty,
            surfaces.map((surface) => ({
              value: surface,
              label: computed([], () => `f = ${localizeDecimals(formula(surface))}`),
              name: computed([], () => `f = ${localizeDecimals(plain(formula(surface)))}`),
            })),
            listParent,
            s.surfaceStringProperty,
          ),
          slider(s.xStringProperty, xProperty, 0.05, 0.01),
          slider(s.yStringProperty, yProperty, 0.05, 0.01),
          slider(s.angleStringProperty, angleProperty, 5, 1, "°"),
          slider(t.yawStringProperty, yawProperty, 5, 1, "°"),
        ],
        readouts: [formulaLine, coordinates, slope],
        reset: () => model.reset(),
      },
      options,
    );

    const surfaceUtterance = new Utterance();
    const probeUtterance = new Utterance();

    const onSurfaceChange = (surface: typeof surfaceProperty.value) => {
      surfaceUtterance.alert = StringUtils.fillIn(responses.surfaceChangedStringProperty.value, {
        formula: localizeDecimals(plain(formula(surface))),
      });
      this.addAccessibleContextResponse(surfaceUtterance);
    };
    surfaceProperty.lazyLink(onSurfaceChange);

    const probeMultilink = Multilink.lazyMultilink([xProperty, yProperty, angleProperty], (x, y, angle) => {
      probeUtterance.alert = StringUtils.fillIn(responses.probeWithSlopeStringProperty.value, {
        x: format(x),
        y: format(y),
        height: format(height(surfaceProperty.value, [x, y])),
        slope: format(directionalDerivative(surfaceProperty.value, [x, y], angle)),
      });
      this.addAccessibleContextResponse(probeUtterance);
    });

    this.addDisposable({
      dispose: () => {
        surfaceProperty.unlink(onSurfaceChange);
        probeMultilink.dispose();
      },
    });
  }
}
