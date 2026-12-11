/**
 * The words and colors of the web demo page around the phone (src/components/phone-frame.tsx), seen on desktop only.
 * Left of the phone: what the app is and the click-through steps. Right: the Expo Go code (app.json extra.expoGoQr).
 * Words come from the brief, in plain American English. Say plainly what is sample and what is next.
 */
export const demo = {
  name: "Kit App",
  tagline: "One line that says what the app does for someone.",
  about: "Two sentences from the brief: who it is for, and the moment they open it.",
  /** The click-through steps, in the order someone taps through the demo. */
  screens: [
    ["Welcome", "What the app is, and the first step."],
    ["Home", "The main screen, with sample content."],
    ["Settings", "A reminder you can turn on or off."],
  ] as [string, string][],
  status: "A clickable app with sample data, built for iPhone and Android. Next up: the first epic from the brief.",
  /** The line under the phone. */
  hint: "Clickable app · tap through it, from welcome to settings",
  /** The page color around the phone, chosen with the owner (Joyride #f9ffd7, Daily12Mins #e6edf8). */
  pageBackground: "#EEF1EC",
  /** Optional links under the status, for example the waitlist site the app grew from. */
  links: [] as { label: string; url: string }[],
};
