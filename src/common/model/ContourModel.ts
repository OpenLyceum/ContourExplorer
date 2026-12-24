import { BooleanProperty, NumberProperty, Property, StringUnionProperty } from "scenerystack/axon";
import { Range, roundSymmetric } from "scenerystack/dot";
import type { TModel } from "scenerystack/joist";
import { FLAT_COMPONENT } from "../../ContourExplorerConstants.js";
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
   * Explore: the angle in whole degrees between u and ∇f when the student checked their guess at the
   * steepest way up (NaN where ∇f reads as 0), or null when there is no result for the current
   * surface, probe and u: moving any of them clears it.
   */
  public readonly guessProperty = new Property<number | null>(null);
  /** Whether a guess has been checked on this surface, which unlocks Reveal. A new surface asks again. */
  public readonly committedProperty = new BooleanProperty(false);
  public readonly properties = [
    this.surfaceProperty,
    this.xProperty,
    this.yProperty,
    this.angleProperty,
    this.revealProperty,
    this.criticalProperty,
    this.yawProperty,
    this.guessProperty,
    this.committedProperty,
  ] as const;

  public constructor() {
    const clearGuess = () => {
      this.guessProperty.value = null;
    };
    for (const property of [this.xProperty, this.yProperty, this.angleProperty]) {
      property.lazyLink(clearGuess);
    }
    this.surfaceProperty.lazyLink(() => {
      clearGuess();
      this.committedProperty.value = false;
      this.revealProperty.value = false;
    });
  }

  /** Judges u as a guess at the direction of steepest ascent, and reveals ∇f. */
  public checkGuess(): void {
    const [gx, gy] = gradient(this.surfaceProperty.value, [this.xProperty.value, this.yProperty.value]);
    const flat = Math.abs(gx) < FLAT_COMPONENT && Math.abs(gy) < FLAT_COMPONENT;
    const [u, v] = direction(this.angleProperty.value);
    // atan2 of |u × ∇f| and u · ∇f stays accurate near 0° and 180°, where acos does not.
    // Rounded, so the verdict is judged on the same whole degrees the student reads.
    this.guessProperty.value = flat
      ? Number.NaN
      : roundSymmetric((Math.atan2(Math.abs(u * gy - v * gx), u * gx + v * gy) * 180) / Math.PI);
    this.committedProperty.value = true;
    this.revealProperty.value = true;
  }

  public reset(): void {
    for (const property of this.properties) {
      property.reset();
    }
  }

  public dispose(): void {
    for (const property of this.properties) {
      property.dispose();
    }
  }
}
