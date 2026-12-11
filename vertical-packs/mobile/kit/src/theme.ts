/**
 * The app's tokens. Fill them from the Figma variables of the approved design: tools/figma-tokens.mjs turns the
 * variables into these objects. From then on code is the source of truth; Figma is never synced back.
 *
 * The role names stay the same in every app, so the kit's parts work unchanged. Add the app's own colors under
 * the roles (Joyride has `sos`, Daily12Mins has `dusk` and `warm`).
 */
export const colors = {
  /** Page background behind every screen. */
  bg: "#F6F5F1",
  /** Cards, the tab bar, sheets. */
  surface: "#FFFFFF",
  /** Text and icons. */
  ink: "#1D2320",
  /** Secondary text, inactive tabs. */
  muted: "#6B716D",
  /** Hairlines and outlines. */
  line: "#E2E0DA",
  /** Selected things, progress, highlights. */
  accent: "#4F7A68",
  /** Backgrounds of selected things. */
  accentSoft: "#DDE8E2",
  /** The main button fill, and the text on it. */
  primary: "#1D2320",
  onPrimary: "#FFFFFF",
};

export const space = { s4: 4, s8: 8, s12: 12, s16: 16, s24: 24, s40: 40 };
export const radius = { card: 20, pill: 999 };

/**
 * Fonts by role, loaded in src/app/_layout.tsx. The kit uses Inter for everything. For a display face (Fraunces in
 * Daily12Mins, Manrope in Joyride) add its @expo-google-fonts package, load it in the layout and point `display` at it.
 */
export const font = {
  regular: "Inter_400Regular",
  medium: "Inter_500Medium",
  semibold: "Inter_600SemiBold",
  display: "Inter_600SemiBold",
};

/**
 * Figma frames are 390 wide with 24 side padding. The status bar is about 54 high and the tab bar 84 with the home
 * area, so a heading drawn 72 from the top of the frame sits 18 below the status bar.
 */
export const layout = { side: 24, statusBar: 54, tabBar: 84 };
