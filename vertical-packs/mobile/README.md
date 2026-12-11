# Pack: mobile

A mobile app for iPhone and Android, from an idea to screens on the owner's phone. First version: a clickable Expo app with sample content, opened by a QR code and shown in a phone frame on the web. Depth comes later as epics.

- `interview.md`: the guide Scout follows. The model holds the conversation; code reads what the owner already has, checks the answers at the review, makes the brief and saves it.
- `brief.example.json`: Daily12Mins, the worked example. Its app is `~/appnomics-apps/daily12mins` (repo rup2701/daily12mins-mobile), live at https://daily12mins.appnomics.live.

## The pipeline (decided 10 and 11 Dec 2026)
1. **Interview, then brief.** The brief is saved only after the owner approves the review.
2. **Figma brief:** code fills it from the brief (format: the Daily12Mins mock brief).
3. **First screens drawn in Figma** with Figma's canvas tools: variables for every color, space and radius, components, auto layout, 390 by 844 frames. Figma Make is not used.
4. **Approval makes the benchmark:**
   - tokens are imported from the Figma variables into the app's `src/theme.ts`;
   - the Figma screens are exported to `design/benchmark/`.
5. **Build in Expo,** checked against the benchmark. From then on, code and the imported tokens are the source of truth; Figma is not synced back.

## Samples
- **Joyride** (rup2701/joyride-mobile, joyride-mobile.appnomics.live): made from RP's Figma Make wireframes.
- **Daily12Mins:** the first app made by the pipeline above.

## The kit
`kit/` is a working Expo app with the parts every app needs: theme by role, the web demo page with the phone frame and the Expo Go code, the UI parts, the tab bar, icons, sample content, app setup, and a tool that turns Figma variables into the theme. A new app starts as a copy of it; see `kit/README.md`.

## Not built yet
- The Builder wiring: a Mobile app choice, the interview in Scout, the Figma brief writer, the phone-frame preview and the QR.
- The Design section of the Pro product area: the Figma screens as a strip, Approve design, the theme as swatches, Open in Figma, and after the build the app beside the benchmark.
- Install links for people outside the appnomics Expo account.

The Figma step runs in our own sessions for now; the worker cannot call Figma unattended.
