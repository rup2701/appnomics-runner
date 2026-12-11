import Svg, { Circle, Path, Rect } from "react-native-svg";
import { colors } from "@/theme";

/**
 * Icons drawn on a 24 by 24 grid with a 1.8 stroke and round caps, the style of both sample apps. Add an app's own
 * icons as data here (copy the path from the Figma icon), so every icon keeps the same stroke and size.
 */
type Shape = { p: string } | { c: [number, number, number] } | { r: [number, number, number, number, number?] };

const icons = {
  back: [{ p: "m15 18-6-6 6-6" }],
  bell: [{ p: "M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" }, { p: "M10.3 21a1.9 1.9 0 0 0 3.4 0" }],
  calendar: [{ r: [3, 5, 18, 16, 3] }, { p: "M16 3v4M8 3v4M3 10h18" }],
  check: [{ p: "m5 12 4 4L19 6" }],
  chevron: [{ p: "m9 18 6-6-6-6" }],
  clock: [{ c: [12, 12, 9] }, { p: "M12 7v5l3 2" }],
  close: [{ p: "m6 6 12 12M18 6 6 18" }],
  heart: [{ p: "M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z" }],
  home: [{ p: "M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1v-9.5Z" }],
  location: [{ p: "M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" }, { c: [12, 10, 2.5] }],
  pause: [{ p: "M9 6v12M15 6v12" }],
  play: [{ p: "m9 7 8 5-8 5V7Z" }],
  plus: [{ p: "M12 5v14M5 12h14" }],
  search: [{ c: [11, 11, 7] }, { p: "m20 20-3.5-3.5" }],
  settings: [{ p: "M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1" }, { c: [15, 6, 2] }, { c: [9, 12, 2] }, { c: [17, 18, 2] }],
  spark: [{ p: "m12 2 1.7 5.3L19 9l-5.3 1.7L12 16l-1.7-5.3L5 9l5.3-1.7L12 2Zm7 13 .8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15Z" }],
  user: [{ c: [12, 8, 4] }, { p: "M4 21a8 8 0 0 1 16 0" }],
} satisfies Record<string, Shape[]>;

export type IconName = keyof typeof icons;

export function Icon({ name, size = 22, color = colors.ink }: { name: IconName; size?: number; color?: string }) {
  const shapes: Shape[] = icons[name];
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
      {shapes.map((s, i) =>
        "p" in s ? <Path key={i} d={s.p} /> : "c" in s ? <Circle key={i} cx={s.c[0]} cy={s.c[1]} r={s.c[2]} /> : <Rect key={i} x={s.r[0]} y={s.r[1]} width={s.r[2]} height={s.r[3]} rx={s.r[4] ?? 0} />,
      )}
    </Svg>
  );
}
