/**
 * ContourExplorerPreferencesNode.ts
 *
 * Custom preferences UI shown in Preferences → Simulation. Controls are bound
 * to ContourExplorerPreferencesModel Properties (whose initial values come from
 * contourExplorerQueryParameters).
 */
import type { Property, TReadOnlyProperty } from "scenerystack/axon";
import { Text, VBox } from "scenerystack/scenery";
import { PhetFont } from "scenerystack/scenery-phet";
import { Checkbox } from "scenerystack/sun";
import type { Tandem } from "scenerystack/tandem";
import ContourExplorerColors from "../ContourExplorerColors.js";
import ContourExplorerNamespace from "../ContourExplorerNamespace.js";
import { StringManager } from "../i18n/StringManager.js";
import type { ContourExplorerPreferencesModel } from "./ContourExplorerPreferencesModel.js";

export class ContourExplorerPreferencesNode extends VBox {
  public constructor(preferencesModel: ContourExplorerPreferencesModel, tandem?: Tandem) {
    const prefStrings = StringManager.getInstance().getPreferences();

    // The Preferences dialog is always white, so use the dark "light control surface"
    // colors (readable on white in both default and projector profiles), not textColorProperty.
    const header = new Text(prefStrings.titleStringProperty, {
      font: new PhetFont({ size: 18, weight: "bold" }),
      fill: ContourExplorerColors.controlSurfaceTextColorProperty,
    });

    const createCheckbox = (property: Property<boolean>, label: TReadOnlyProperty<string>, tandemName: string) =>
      new Checkbox(
        property,
        new Text(label, {
          font: new PhetFont(14),
          fill: ContourExplorerColors.controlSurfaceTextColorProperty,
        }),
        {
          checkboxColor: ContourExplorerColors.controlSurfaceTextColorProperty,
          checkboxColorBackground: ContourExplorerColors.controlSurfaceColorProperty,
          spacing: 8,
          ...(tandem && { tandem: tandem.createTandem(tandemName) }),
        },
      );

    super({
      align: "left",
      spacing: 12,
      children: [
        header,
        createCheckbox(
          preferencesModel.predictFirstProperty,
          prefStrings.predictFirstStringProperty,
          "predictFirstCheckbox",
        ),
        createCheckbox(
          preferencesModel.showColorMapProperty,
          prefStrings.showColorMapStringProperty,
          "showColorMapCheckbox",
        ),
      ],
    });
  }
}

ContourExplorerNamespace.register("ContourExplorerPreferencesNode", ContourExplorerPreferencesNode);
