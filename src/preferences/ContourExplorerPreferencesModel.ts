/**
 * ContourExplorerPreferencesModel.ts
 *
 * Model for the simulation-specific preferences shown in Preferences →
 * Simulation. Each preference Property takes its initial value from the
 * corresponding query parameter in contourExplorerQueryParameters.
 *
 * Both preferences act on the Explore screen: whether ∇f waits for an uphill
 * guess, and whether the contour map is shaded by height.
 */
import { BooleanProperty } from "scenerystack/axon";
import type { Tandem } from "scenerystack/tandem";
import ContourExplorerNamespace from "../ContourExplorerNamespace.js";
import contourExplorerQueryParameters from "./contourExplorerQueryParameters.js";

export class ContourExplorerPreferencesModel {
  /** Whether Explore keeps ∇f hidden until the student checks an uphill guess. */
  public readonly predictFirstProperty: BooleanProperty;

  /** Whether Explore shades the contour map by height. */
  public readonly showColorMapProperty: BooleanProperty;

  public constructor(tandem?: Tandem) {
    this.predictFirstProperty = new BooleanProperty(
      contourExplorerQueryParameters.predictFirst,
      tandem ? { tandem: tandem.createTandem("predictFirstProperty") } : undefined,
    );
    this.showColorMapProperty = new BooleanProperty(
      contourExplorerQueryParameters.showColorMap,
      tandem ? { tandem: tandem.createTandem("showColorMapProperty") } : undefined,
    );
  }

  public reset(): void {
    this.predictFirstProperty.reset();
    this.showColorMapProperty.reset();
  }
}

ContourExplorerNamespace.register("ContourExplorerPreferencesModel", ContourExplorerPreferencesModel);
