import type { Node } from "scenerystack/scenery";
import { Checkbox } from "scenerystack/sun";
import { describe, expect, it } from "vitest";
import { ContourModel } from "../src/common/model/ContourModel.js";
import { ExploreScreenView } from "../src/explore/view/ExploreScreenView.js";
import { ContourExplorerPreferencesModel } from "../src/preferences/ContourExplorerPreferencesModel.js";
import contourExplorerQueryParameters from "../src/preferences/contourExplorerQueryParameters.js";

function checkboxes(root: Node): Checkbox[] {
  return [...(root instanceof Checkbox ? [root] : []), ...root.children.flatMap(checkboxes)];
}

describe("Explore preferences", () => {
  it("start from their query parameters and reset to them", () => {
    const preferences = new ContourExplorerPreferencesModel();
    expect(contourExplorerQueryParameters.predictFirst).toBe(true);
    expect(contourExplorerQueryParameters.showColorMap).toBe(true);
    expect(preferences.predictFirstProperty.value).toBe(true);
    expect(preferences.showColorMapProperty.value).toBe(true);
    preferences.predictFirstProperty.value = false;
    preferences.showColorMapProperty.value = false;
    preferences.reset();
    expect(preferences.predictFirstProperty.value).toBe(true);
    expect(preferences.showColorMapProperty.value).toBe(true);
  });

  it("lets Reveal work without a checked guess while predictFirst is off", () => {
    const preferences = new ContourExplorerPreferencesModel();
    const model = new ContourModel();
    const view = new ExploreScreenView(model, preferences);
    // The panel lists Reveal ∇f before Show critical points.
    const revealCheckbox = checkboxes(view)[0];
    expect(revealCheckbox?.enabled).toBe(false);

    preferences.predictFirstProperty.value = false;
    expect(revealCheckbox?.enabled).toBe(true);
    model.revealProperty.value = true;

    // Turning the gate back on hides ∇f again until a guess is checked.
    preferences.predictFirstProperty.value = true;
    expect(revealCheckbox?.enabled).toBe(false);
    expect(model.revealProperty.value).toBe(false);

    model.checkGuess();
    expect(revealCheckbox?.enabled).toBe(true);
    expect(model.revealProperty.value).toBe(true);
  });

  it("repaints the map when the color-map preference changes", () => {
    const preferences = new ContourExplorerPreferencesModel();
    const before = preferences.showColorMapProperty.hasListeners();
    new ExploreScreenView(new ContourModel(), preferences);
    expect(before).toBe(false);
    expect(preferences.showColorMapProperty.hasListeners()).toBe(true);
  });
});
