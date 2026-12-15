import type { TReadOnlyProperty } from "scenerystack/axon";
import { ScreenSummaryContent } from "scenerystack/sim";

export type SummaryStrings = {
  playAreaStringProperty: TReadOnlyProperty<string>;
  controlAreaStringProperty: TReadOnlyProperty<string>;
  interactionHintStringProperty: TReadOnlyProperty<string>;
};

export class LabScreenSummaryContent extends ScreenSummaryContent {
  public constructor(summary: SummaryStrings, details: TReadOnlyProperty<string>) {
    super({
      playAreaContent: summary.playAreaStringProperty,
      controlAreaContent: summary.controlAreaStringProperty,
      interactionHintContent: summary.interactionHintStringProperty,
      currentDetailsContent: details,
    });
  }
}
