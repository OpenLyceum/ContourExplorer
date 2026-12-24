import { type Node, RichText } from "scenerystack/scenery";
import { RectangularPushButton } from "scenerystack/sun";
import type { Utterance } from "scenerystack/utterance-queue";
import { describe, expect, it, vi } from "vitest";
import { ContourModel } from "../src/common/model/ContourModel.js";
import { ExploreScreenView } from "../src/explore/view/ExploreScreenView.js";
import { ContourExplorerPreferencesModel } from "../src/preferences/ContourExplorerPreferencesModel.js";

function descendants(root: Node): Node[] {
  return [root, ...root.children.flatMap(descendants)];
}

/** An Explore view whose context responses are recorded instead of queued. */
function recordedView() {
  const model = new ContourModel();
  const view = new ExploreScreenView(model, new ContourExplorerPreferencesModel());
  const spoken: string[] = [];
  const nodes = descendants(view);
  // Not a subclass: the combo box has a push button of its own.
  const checkButton = nodes
    .filter((node) => node instanceof RectangularPushButton)
    .find((node) => node.constructor === RectangularPushButton);
  if (!checkButton) {
    throw new Error("no Check button");
  }
  for (const node of [view, checkButton]) {
    vi.spyOn(node, "addAccessibleContextResponse").mockImplementation((utterance) => {
      spoken.push(String((utterance as Utterance).alert));
    });
  }
  const shown = (text: string) => nodes.some((node) => node instanceof RichText && node.string.includes(text));
  return { model, spoken, shown, check: () => checkButton.pdomClick() };
}

describe("Explore announcements", () => {
  it("speaks the verdict on every press of Check", () => {
    const { model, spoken, check } = recordedView();
    check();
    expect(spoken.at(-1)).toContain("Not quite: u is 45° from ∇f");
    expect(spoken.at(-1)).toContain("|∇f| = 2.83");
    model.angleProperty.value = 45;
    spoken.length = 0;
    check();
    expect(spoken).toHaveLength(1);
    expect(spoken[0]).toContain("Right: u is 0° from ∇f");
  });

  it("takes the verdict off the panel once u moves", () => {
    const { model, shown, check } = recordedView();
    check();
    expect(shown("Not quite")).toBe(true);
    model.angleProperty.value = 150;
    expect(shown("Not quite")).toBe(false);
  });

  it("stays quiet when u turns before Reveal, then speaks only the slope", () => {
    const { model, spoken } = recordedView();
    model.angleProperty.value = 5;
    expect(spoken).toEqual([]);
    model.checkGuess();
    spoken.length = 0;
    model.angleProperty.value = 90;
    expect(spoken).toEqual(["Directional derivative 2."]);
  });
});
