import { Multilink, type TReadOnlyProperty } from "scenerystack/axon";
import { Range, roundSymmetric } from "scenerystack/dot";
import { StringUtils } from "scenerystack/phetcommon";
import { Circle, Color, DragListener, Node, RichText, VBox } from "scenerystack/scenery";
import type { ScreenViewOptions } from "scenerystack/sim";
import { Utterance } from "scenerystack/utterance-queue";
import Colors from "../../ContourExplorerColors.js";
import { PLOT_HEIGHT, PLOT_WIDTH } from "../../ContourExplorerConstants.js";
import {
  addPointDrag,
  arrow,
  button,
  checkbox,
  comboBox,
  computed,
  dot,
  format,
  LabView,
  line,
  localizeDecimals,
  PLOT_LABEL_FONT,
  Plane,
  PlotCanvas,
  type PlotColors,
  pair,
  plotLabel,
  slider,
} from "../../common/LabView.js";
import {
  contourSegments,
  directionalDerivative,
  formula,
  gradient,
  height,
  type Point,
  surfaces,
} from "../../common/model/ContourMath.js";
import { type ContourModel, EXTENT } from "../../common/model/ContourModel.js";
import { type SurfaceData, surfaceData } from "../../common/model/SurfaceData.js";
import { StringManager } from "../../i18n/StringManager.js";
import type { ContourExplorerPreferencesModel } from "../../preferences/ContourExplorerPreferencesModel.js";
import { gradientArrow, visibleDirectionTip } from "./mapArrows.js";

const DOMAIN = new Range(-EXTENT, EXTENT);

/** A guess within this many degrees of ∇f counts as pointing straight uphill. */
const GUESS_TOLERANCE = 10;

/** Colour key: a bar in the margin below the map, with its words on either side (px). */
const KEY = { left: 14, top: 403, width: 90, height: 11, gap: 6, steps: 40 } as const;

/** Map colour from −1 (lowest) through 0 (the middle level) to 1 (highest), blended with the background. */
function shade(amount: number): string {
  const hue = amount >= 0 ? Colors.highShadeColorProperty.value : Colors.lowShadeColorProperty.value;
  return Color.interpolateRGBA(Colors.panelBackgroundColorProperty.value, hue, 0.06 + 0.4 * Math.abs(amount)).toCSS();
}

/** A contour's value, centred on the line with a background halo so it stays readable. */
function contourLabel(context: CanvasRenderingContext2D, value: string, [x, y]: Point, colors: PlotColors): void {
  context.save();
  context.font = "bold 12px sans-serif";
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.lineJoin = "round";
  context.lineWidth = 4;
  context.strokeStyle = colors.background;
  context.strokeText(value, x, y);
  context.fillStyle = colors.ink;
  context.fillText(value, x, y);
  context.restore();
}

/** Text past the tip of ∇f, clear of the arrow and moved in where it would leave the canvas. */
function gradientLabel(
  context: CanvasRenderingContext2D,
  value: string,
  start: Point,
  [x, y]: Point,
  colors: PlotColors,
): void {
  context.font = PLOT_LABEL_FONT;
  const pointsLeftAndDown = x < start[0] && y > start[1];
  const position: Point = [
    Math.min(x + 5, PLOT_WIDTH - context.measureText(value).width - 6),
    Math.min(Math.max(y + (pointsLeftAndDown ? 19 : -8), 16), PLOT_HEIGHT - 6),
  ];
  context.lineWidth = 3;
  context.strokeStyle = colors.background;
  context.strokeText(value, ...position);
  plotLabel(context, value, position, colors.alternate);
}

export class ExploreScreenView extends LabView {
  public constructor(model: ContourModel, preferences: ContourExplorerPreferencesModel, options?: ScreenViewOptions) {
    const manager = StringManager.getInstance();
    const { controls: s, screenSummary, responses } = manager.getExploreA11yStrings();
    const { surfaceProperty, xProperty, yProperty, angleProperty, revealProperty, criticalProperty, properties } =
      model;
    const { predictFirstProperty, showColorMapProperty } = preferences;
    const point = (): Point => [xProperty.value, yProperty.value];
    const formulaLine = computed(
      [surfaceProperty],
      () => `f(x, y) = ${localizeDecimals(formula(surfaceProperty.value))}`,
    );
    const coordinates = computed(
      [surfaceProperty, xProperty, yProperty],
      () => `(x, y) = ${pair(point())}    f = ${format(height(surfaceProperty.value, point()))}`,
    );
    const derivative = computed([surfaceProperty, xProperty, yProperty, angleProperty, revealProperty], () => {
      if (!revealProperty.value) {
        return "∇f = ?     D<sub>u</sub>f = ?";
      }
      const [a, b] = gradient(surfaceProperty.value, point());
      return `∇f = ${pair([a, b])},  |∇f| = ${format(Math.hypot(a, b))}    D<sub>u</sub>f = ${format(directionalDerivative(surfaceProperty.value, point(), angleProperty.value))}`;
    });
    const criticalLine = computed([surfaceProperty, criticalProperty], () => {
      if (!criticalProperty.value) {
        return "";
      }
      const found = surfaceData(surfaceProperty.value).critical;
      return found.length === 0
        ? s.noCriticalStringProperty.value
        : found // No-break spaces keep each pair on one line of the wrapped list.
            .map(({ point: at, kind }) => `${s[`${kind}StringProperty`].value} ${pair(at).replace(/ /g, "\u00a0")}`)
            .join(" · ");
    });
    const plain = (markup: string) => markup.replace(/<sup>([^<]*)<\/sup>/g, "^($1)").replace(/<[^>]+>/g, "");
    // Predict, then reveal: the student aims u uphill and checks before ∇f can be shown.
    const feedback = computed([model.guessProperty], () => {
      const offset = model.guessProperty.value;
      if (offset === null) {
        return "";
      }
      if (Number.isNaN(offset)) {
        return s.guessFlatStringProperty.value;
      }
      const pattern = offset <= GUESS_TOLERANCE ? s.guessRightStringProperty : s.guessWrongStringProperty;
      return StringUtils.fillIn(pattern.value, { offset: format(offset, 0) });
    });
    const details = computed(
      [formulaLine, coordinates, derivative, angleProperty, criticalLine, feedback, predictFirstProperty],
      () =>
        `${plain(formulaLine.value)}. ${coordinates.value}. ${s.angleStringProperty.value} ${format(angleProperty.value)}°. ${plain(derivative.value)}. ${predictFirstProperty.value ? feedback.value : ""} ${criticalLine.value}`,
    );
    const plane = new Plane(DOMAIN, DOMAIN);
    const plot = new PlotCanvas([...properties, showColorMapProperty], (context, colors) => {
      const surface = surfaceProperty.value;
      const data = surfaceData(surface);
      if (showColorMapProperty.value) {
        ExploreScreenView.paintColorMap(context, plane, data);
        ExploreScreenView.paintColorKey(context, colors, s.keyHighStringProperty.value, s.keyLowStringProperty.value);
      }
      plane.axes(context, colors);
      ExploreScreenView.paintContours(context, plane, data, colors);
      const [x, y] = point();
      const start = plane.project([x, y]);
      const [gx, gy] = gradient(surface, [x, y]);
      const magnitude = Math.hypot(gx, gy);
      // The level curve through the probe, and its tangent line there (perpendicular to ∇f).
      for (const [a, b] of contourSegments(data.grid, EXTENT, height(surface, [x, y]))) {
        line(context, [plane.project(a), plane.project(b)], colors.probe, 3);
      }
      if (magnitude > 1e-9) {
        const [tx, ty] = [-gy / magnitude, gx / magnitude];
        context.setLineDash([6, 4]);
        line(
          context,
          [plane.project([x - 0.7 * tx, y - 0.7 * ty]), plane.project([x + 0.7 * tx, y + 0.7 * ty])],
          colors.probe,
          1.5,
        );
        context.setLineDash([]);
      }
      const directionTip = visibleDirectionTip(plane, [x, y], angleProperty.value);
      arrow(context, start, directionTip, colors.ink, 3);
      plotLabel(context, "u", [directionTip[0] + 6, directionTip[1] - 6], colors.ink);
      if (revealProperty.value && magnitude > 0) {
        const { tip, foot, toScale } = gradientArrow(plane, [x, y], [gx, gy], angleProperty.value, data.gradientScale);
        arrow(context, start, tip, colors.alternate, 3);
        context.setLineDash([3, 3]);
        line(context, [tip, foot], colors.alternate, 1.5);
        context.setLineDash([]);
        // D_u f = ∇f · u: the shadow of ∇f on the line of u, drawn to the same scale.
        line(context, [start, foot], colors.alternate, 6);
        const label = toScale ? "∇f" : `∇f (${s.notToScaleStringProperty.value})`;
        gradientLabel(context, label, start, tip, colors);
      }
      if (criticalProperty.value) {
        for (const { point: critical, kind } of data.critical) {
          const at = plane.project(critical);
          dot(context, at, kind === "saddle" ? colors.alternate : colors.ink, 6);
          plotLabel(context, s[`${kind}ShortStringProperty`].value, [at[0] + 8, at[1] + 4], colors.ink);
        }
      }
      dot(context, start, colors.probe);
      const levelText =
        data.levelStep === null
          ? `${s.levelListStringProperty.value} ${data.levels.map((level) => format(level)).join(" · ")}`
          : `${s.levelStepStringProperty.value} ${format(data.levelStep)}`;
      plotLabel(context, levelText, [14, 16], colors.ink);
    });
    addPointDrag(plot, plane, xProperty, yProperty, s.dragTargetStringProperty);
    // Pointer-only: A grip on the tip of u turns the direction; the angle slider owns the keyboard path.
    const grip = new Circle(9, {
      fill: Colors.textColorProperty,
      stroke: Colors.panelBackgroundColorProperty,
      lineWidth: 2,
      cursor: "pointer",
    });
    grip.touchArea = grip.localBounds.dilated(10);
    const gripListener = new DragListener({
      drag: (event) => {
        const local = plot.globalToLocalPoint(event.pointer.point);
        const [mx, my] = plane.unproject([local.x, local.y]);
        const degrees = (Math.atan2(my - yProperty.value, mx - xProperty.value) * 180) / Math.PI;
        angleProperty.value = angleProperty.range.constrainValue((roundSymmetric(degrees) + 360) % 360);
      },
    });
    grip.addInputListener(gripListener);
    plot.addChild(grip);
    plot.addDisposable(gripListener, grip);
    Multilink.multilink([xProperty, yProperty, angleProperty], (x, y, angle) => {
      const [px, py] = visibleDirectionTip(plane, [x, y], angle);
      grip.setTranslation(px, py);
    });
    const panelText = (value: TReadOnlyProperty<string>, bold = false) =>
      new RichText(value, {
        font: `${bold ? "bold " : ""}14px sans-serif`,
        lineWrap: 290,
        fill: Colors.textColorProperty,
      });
    const revealCheckbox = checkbox(s.revealStringProperty, revealProperty);
    // With the "predict first" preference off, Reveal works without a checked guess.
    const revealGateMultilink = Multilink.multilink(
      [model.committedProperty, predictFirstProperty],
      (committed, predictFirst) => {
        revealCheckbox.enabled = committed || !predictFirst;
        if (!revealCheckbox.enabled) {
          revealProperty.value = false;
        }
      },
    );
    const guessUtterance = new Utterance();
    const checkButton = button(s.checkGuessStringProperty, () => {
      model.checkGuess();
      // Every press gives the verdict and the values, replacing the announcement of the reveal itself.
      guessUtterance.alert = `${feedback.value} ${plain(derivative.value)}.`;
      checkButton.addAccessibleContextResponse(guessUtterance);
    });
    checkButton.accessibleHelpText = s.gateRevealStringProperty;
    const prompt = panelText(s.guessPromptStringProperty, true);
    prompt.accessibleParagraph = s.guessPromptStringProperty;
    const guessBox = new VBox({
      spacing: 8,
      align: "left",
      visibleProperty: predictFirstProperty,
      children: [prompt, checkButton, panelText(feedback)],
    });
    const listParent = new Node();
    super(
      {
        title: manager.getScreenNames().exploreStringProperty,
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
          guessBox,
          revealCheckbox,
          checkbox(s.criticalStringProperty, criticalProperty),
        ],
        readouts: [formulaLine, coordinates, derivative, panelText(criticalLine)],
        reset: () => model.reset(),
      },
      options,
    );

    const surfaceUtterance = new Utterance();
    const revealUtterance = new Utterance();
    const criticalUtterance = new Utterance();
    const probeUtterance = new Utterance();
    const angleUtterance = new Utterance();

    const onSurfaceChange = (surface: typeof surfaceProperty.value) => {
      surfaceUtterance.alert = StringUtils.fillIn(responses.surfaceChangedStringProperty.value, {
        formula: localizeDecimals(plain(formula(surface))),
      });
      this.addAccessibleContextResponse(surfaceUtterance);
    };
    surfaceProperty.lazyLink(onSurfaceChange);

    const onRevealChange = (revealed: boolean) => {
      revealUtterance.alert = revealed
        ? StringUtils.fillIn(responses.gradientRevealedStringProperty.value, {
            derivative: plain(derivative.value),
          })
        : responses.gradientHiddenStringProperty.value;
      this.addAccessibleContextResponse(revealUtterance);
    };
    revealProperty.lazyLink(onRevealChange);

    const onCriticalChange = (shown: boolean) => {
      criticalUtterance.alert = shown
        ? StringUtils.fillIn(responses.criticalShownStringProperty.value, {
            summary: criticalLine.value,
          })
        : responses.criticalHiddenStringProperty.value;
      this.addAccessibleContextResponse(criticalUtterance);
    };
    criticalProperty.lazyLink(onCriticalChange);

    const probeMultilink = Multilink.lazyMultilink([xProperty, yProperty], (x, y) => {
      const fValue = format(height(surfaceProperty.value, [x, y]));
      probeUtterance.alert = revealProperty.value
        ? StringUtils.fillIn(responses.probeWithSlopeStringProperty.value, {
            x: format(x),
            y: format(y),
            height: fValue,
            slope: format(directionalDerivative(surfaceProperty.value, [x, y], angleProperty.value)),
          })
        : StringUtils.fillIn(responses.probeHeightStringProperty.value, {
            x: format(x),
            y: format(y),
            height: fValue,
          });
      this.addAccessibleContextResponse(probeUtterance);
    });

    // The slider speaks the angle itself, so turning u adds only the slope, and only once revealed.
    const onAngleChange = (angle: number) => {
      if (revealProperty.value) {
        angleUtterance.alert = StringUtils.fillIn(responses.directionSlopeStringProperty.value, {
          slope: format(directionalDerivative(surfaceProperty.value, point(), angle)),
        });
        this.addAccessibleContextResponse(angleUtterance);
      }
    };
    angleProperty.lazyLink(onAngleChange);

    this.addDisposable({
      dispose: () => {
        surfaceProperty.unlink(onSurfaceChange);
        revealProperty.unlink(onRevealChange);
        criticalProperty.unlink(onCriticalChange);
        probeMultilink.dispose();
        angleProperty.unlink(onAngleChange);
        revealGateMultilink.dispose();
        guessBox.dispose();
      },
    });
  }

  /** The level curves, each carrying its value once. */
  private static paintContours(
    context: CanvasRenderingContext2D,
    plane: Plane,
    data: SurfaceData,
    colors: PlotColors,
  ): void {
    for (const segments of data.contours) {
      for (const [a, b] of segments) {
        line(context, [plane.project(a), plane.project(b)], colors.ink, 1);
      }
    }
    for (const { level, point: at } of data.labels) {
      contourLabel(context, format(level), plane.project(at), colors);
    }
  }

  /**
   * Cells shaded by height: one hue above the middle level, another below, stronger toward the
   * extremes. Each cell is blended with the background and painted opaque, so overlapping cell
   * edges leave no seams.
   */
  private static paintColorMap(context: CanvasRenderingContext2D, plane: Plane, data: SurfaceData): void {
    const { grid, low, high } = data;
    const middle = low < 0 && high > 0 ? 0 : (low + high) / 2;
    const n = grid.length - 1;
    const step = (2 * EXTENT) / n;
    for (let j = 0; j < n; j++) {
      for (let i = 0; i < n; i++) {
        const value = ((grid[j]?.[i] ?? 0) + (grid[j + 1]?.[i + 1] ?? 0)) / 2;
        const amount =
          value >= middle
            ? Math.min(1, (value - middle) / Math.max(1e-9, high - middle))
            : -Math.min(1, (middle - value) / Math.max(1e-9, middle - low));
        const [left, top] = plane.project([-EXTENT + i * step, -EXTENT + (j + 1) * step]);
        const [right, bottom] = plane.project([-EXTENT + (i + 1) * step, -EXTENT + j * step]);
        context.fillStyle = shade(amount);
        context.fillRect(left, top, right - left + 0.7, bottom - top + 0.7);
      }
    }
  }

  /** The colours of the map from low to high, so uphill can be read without its contour values. */
  private static paintColorKey(context: CanvasRenderingContext2D, colors: PlotColors, high: string, low: string): void {
    const { left, top, width, height: thickness, gap, steps } = KEY;
    plotLabel(context, low, [left, top + thickness - 1], colors.ink);
    const barLeft = left + context.measureText(low).width + gap;
    for (let i = 0; i < steps; i++) {
      context.fillStyle = shade((2 * i) / (steps - 1) - 1);
      context.fillRect(barLeft + (width * i) / steps, top, width / steps + 0.7, thickness);
    }
    plotLabel(context, high, [barLeft + width + gap, top + thickness - 1], colors.ink);
  }
}
