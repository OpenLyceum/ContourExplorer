/**
 * ContourExplorerColors.ts
 *
 * Defines all dynamic colors for the simulation using ProfileColorProperty.
 *
 * Each color has two profiles:
 *   - "default"   — used in standard (dark) mode
 *   - "projector" — used when the user enables Projector Mode in Preferences
 *
 * SceneryStack switches profiles automatically; no manual toggling is needed.
 *
 * ── Usage ─────────────────────────────────────────────────────────────────────
 * Import ContourExplorerColors and pass properties directly to Node's fillProperty or
 * strokeProperty options:
 *
 *   import ContourExplorerColors from "../../ContourExplorerColors.js";
 *
 *   new Rectangle( 0, 0, 100, 50, {
 *     fillProperty: ContourExplorerColors.backgroundColorProperty,
 *   });
 *
 * ── How to add a color ────────────────────────────────────────────────────────
 * Add a new ProfileColorProperty entry to the ContourExplorerColors object below.
 * Always provide both "default" and "projector" values.
 */
import { ProfileColorProperty } from "scenerystack/scenery";
import ContourExplorerNamespace from "./ContourExplorerNamespace.js";

const ContourExplorerColors = {
  /**
   * Background color for the simulation screen.
   * Deep navy in default mode; white in projector mode.
   */
  backgroundColorProperty: new ProfileColorProperty(ContourExplorerNamespace, "background", {
    default: "#1a1a2e",
    projector: "#ffffff",
  }),

  /**
   * Primary accent color for highlights, selected items, and key UI elements.
   * Sky blue in default mode; dark navy in projector mode.
   */
  accentColorProperty: new ProfileColorProperty(ContourExplorerNamespace, "accent", {
    default: "#4fc3f7",
    projector: "#1a1a2e",
  }),

  /**
   * Background fill for control panels and dialogs.
   * Deep blue in default mode; light gray in projector mode.
   */
  panelBackgroundColorProperty: new ProfileColorProperty(ContourExplorerNamespace, "panelBackground", {
    default: "#16213e",
    projector: "#f5f5f5",
  }),

  /**
   * Border/stroke color for control panels and dialogs.
   * Teal-navy in default mode; medium gray in projector mode.
   */
  panelBorderColorProperty: new ProfileColorProperty(ContourExplorerNamespace, "panelBorder", {
    default: "#0f3460",
    projector: "#999999",
  }),

  /**
   * Text color for labels, readouts, and general UI text.
   * Near-white in default mode; near-black in projector mode.
   */
  textColorProperty: new ProfileColorProperty(ContourExplorerNamespace, "text", {
    default: "#e0e0e0",
    projector: "#1a1a1a",
  }),

  /** Contrasting marks for comparisons in a plot. */
  secondaryPlotColorProperty: new ProfileColorProperty(ContourExplorerNamespace, "secondaryPlot", {
    default: "#ffbc75",
    projector: "#985021",
  }),

  /** The probe, its level curve and the tangent to it: distinct from the contours and u in both profiles. */
  probeColorProperty: new ProfileColorProperty(ContourExplorerNamespace, "probe", {
    default: "#4fc3f7",
    projector: "#1565e0",
  }),

  /** Hue blended into the background where a surface is high. */
  highShadeColorProperty: new ProfileColorProperty(ContourExplorerNamespace, "highShade", {
    default: "#4fc3f7",
    projector: "#5b9bd5",
  }),

  /** Hue blended into the background where a surface is low. */
  lowShadeColorProperty: new ProfileColorProperty(ContourExplorerNamespace, "lowShade", {
    default: "#ffbc75",
    projector: "#e0a070",
  }),

  // ── Light control surfaces ───────────────────────────────────────────────────
  // White chrome (combo boxes, flat push buttons, editable input fields) stays light
  // in both profiles; its text stays dark. Same values in default and projector mode,
  // but defined here so every color lives in one themeable place.

  /** Fill of light control surfaces: combo-box button/list, editable input fields. */
  controlSurfaceColorProperty: new ProfileColorProperty(ContourExplorerNamespace, "controlSurface", {
    default: "#ffffff",
    projector: "#ffffff",
  }),

  /** Fill of a disabled control surface (grayed-out editable input field). */
  controlSurfaceDisabledColorProperty: new ProfileColorProperty(ContourExplorerNamespace, "controlSurfaceDisabled", {
    default: "#cccccc",
    projector: "#cccccc",
  }),

  /** Text on light control surfaces: combo items, flat-button labels, field values, preferences. */
  controlSurfaceTextColorProperty: new ProfileColorProperty(ContourExplorerNamespace, "controlSurfaceText", {
    default: "#1a1a1a",
    projector: "#1a1a1a",
  }),
};

export default ContourExplorerColors;
