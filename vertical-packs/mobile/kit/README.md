# Mobile kit

The parts every app in the mobile pack needs, taken from Joyride and Daily12Mins and made general. A new app starts as a copy of this folder; only its own screens, words and tokens are new.

It is a working Expo app (SDK 58, expo-router): a welcome screen, two tabs, sample content, the web demo page with the phone frame. Checked on 11 Dec 2026 with typecheck, eslint and a web export.

## What is in it

| File | What it does |
|---|---|
| `src/theme.ts` | Tokens by role: colors (bg, surface, ink, muted, line, accent, accentSoft, primary, onPrimary), space, radius, font, layout. Filled from the Figma variables. |
| `src/demo.ts` | The words and page color of the web demo: name, tagline, about, the click-through steps, where it stands, links. |
| `src/components/phone-frame.tsx` | The web demo: a drawn iPhone scaled to the window, the about panel on the left, the Expo Go code on the right, Powered by Appnomics. Full screen on a phone-width browser. |
| `src/components/ui.tsx` | T, Heading, useTop, Screen, Header, IconButton, PrimaryButton, QuietButton, Chip, Card, Row, Switch, SampleTag. |
| `src/components/tab-bar.tsx` | The tab bar, driven by a small list of tabs. |
| `src/components/icon.tsx` | Icons as data on a 24 grid with a 1.8 stroke; add the app's own from Figma. |
| `src/data/sample.ts`, `store.tsx` | Sample content in one place, and what the app remembers while open. |
| `src/app/` | Welcome, and the tabs Home and Settings, as patterns to copy. |
| `app.json` | Expo account appnomics, `runtimeVersion` "exposdk:58.0.0" (Expo Go loads it), web export `single`, `extra.expoGoQr`. |
| `vercel.json` | The web export and the rewrite for the demo on Vercel. |
| `tools/figma-tokens.mjs` | Turns Figma variables (name to value) into the theme objects; stops on a value it cannot read. |
| `assets/images/` | Plain placeholder icons. Replace them with the app's own before any store release. |

## Starting a new app
1. Copy this folder to `~/appnomics-apps/<app>` and run `npm install`.
2. In `app.json` set name, slug and scheme, and the splash color. In `package.json` set the name.
3. Get the Figma variables of the approved design (Figma's get_variable_defs), save them as JSON, run `npm run tokens -- variables.json`, and paste the result into `src/theme.ts`. Map any kit role the design does not name by hand. Save the Figma screens as pictures in `design/benchmark/`: every build is compared against them.
4. Fonts: add the display face's `@expo-google-fonts` package, load it in `src/app/_layout.tsx` and set `font.display`.
5. Fill `src/demo.ts` from the brief, and the page color with the owner.
6. Build the screens from the benchmark with the kit's parts. Change part sizes in `ui.tsx`, never per screen.
7. `npm run typecheck` and `npx eslint src` must pass.
8. Expo Go (RP, signed in to the appnomics Expo account): `eas init`, then `eas update --branch preview --message "First version" --environment production`, then `eas channel:create preview`. Put the qr.expo.dev link for the preview channel in `extra.expoGoQr` (the Daily12Mins app.json shows the shape).
9. Web demo: a new Vercel project with a name not used before, deployed by RP. Connect it to GitHub only if a push to main should go live; then changes go through branches and pull requests.

## Lessons the kit already holds
- Tab types come from `expo-router/tabs`, and tabs change with `navigateToTab(route.key)`; no extra navigation package.
- Apostrophes in text break lint in JSX; wrap the sentence in a string.
- A number that can wrap (a date, a count) gets `numberOfLines={1}` and a size that fits.
- `runtimeVersion` must be "exposdk:58.0.0", or Expo Go will not load the update. Change it when the SDK moves.
- The Expo Go code opens only for members of the appnomics Expo account. Others need an install link (EAS Build), which is also what native video and other device features need.
- Samples wear a SampleTag and live in `sample.ts`, so nobody takes them for the owner's facts.
