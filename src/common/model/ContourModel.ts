import { BooleanProperty, DerivedProperty, NumberProperty, Property, StringUnionProperty } from "scenerystack/axon";
import { Range } from "scenerystack/dot";
import type { TModel } from "scenerystack/joist";
import { direction, gradient, type Surface, surfaces } from "./ContourMath.js";

export { EXTENT } from "../../ContourExplorerConstants.js";

/**
 * The probe (x, y), the direction angle of u, and the chosen surface, shared in shape by both
 * screens (each has its own instance). The Surface screen also turns its 3D view with `yawProperty`.
 */
export class ContourModel implements TModel {
  public readonly surfaceProperty = new StringUnionProperty<Surface>("bowl", { validValues: surfaces });
  public readonly xProperty = new NumberProperty(1, { range: new Range(-2.3, 2.3) });
  public readonly yProperty = new NumberProperty(1, { range: new Range(-2.3, 2.3) });
  // u starts off the gradient (45° at the default probe on the bowl), so the uphill guess is a real one.
  public readonly angleProperty = new NumberProperty(0, { range: new Range(0, 360) });
  public readonly revealProperty = new BooleanProperty(false);
  public readonly criticalProperty = new BooleanProperty(false);
  public readonly yawProperty = new NumberProperty(-35, { range: new Range(-90, 90) });
  /**
   * Explore: the angle in degrees between u and ∇f when the student checked their guess at the
   * steepest way up (NaN where ∇f = 0), or null before they commit. ∇f can be revealed only once
   * they have; a new surface asks again.
   */
  public readonly guessProperty = new Property<number | null>(null);
  public readonly committedProperty = new DerivedProperty([this.guessProperty], (guess) => guess !== null);
  public readonly properties = [
    this.surfaceProperty,
    this.xProperty,
    this.yProperty,
    this.angleProperty,
    this.revealProperty,
    this.criticalProperty,
    this.yawProperty,
    this.guessProperty,
  ] as const;

  public constructor() {
    this.surfaceProperty.lazyLink(() => {
      this.guessProperty.value = null;
      this.revealProperty.value = false;
    });
  }

  /** Judges u as a guess at the direction of steepest ascent, and reveals ∇f. */
  public checkGuess(): void {
    const [gx, gy] = gradient(this.surfaceProperty.value, [this.xProperty.value, this.yProperty.value]);
    const magnitude = Math.hypot(gx, gy);
    const [u, v] = direction(this.angleProperty.value);
    // atan2 of |u × ∇f| and u · ∇f stays accurate near 0° and 180°, where acos does not.
    this.guessProperty.value =
      magnitude < 1e-9 ? Number.NaN : (Math.atan2(Math.abs(u * gy - v * gx), u * gx + v * gy) * 180) / Math.PI;
    this.revealProperty.value = true;
  }

  public reset(): void {
    for (const property of this.properties) {
      property.reset();
    }
  }

  public dispose(): void {
    this.committedProperty.dispose();
    for (const property of this.properties) {
      property.dispose();
    }
  }
}
