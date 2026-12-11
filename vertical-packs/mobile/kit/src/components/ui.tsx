import type { ReactNode } from "react";
import { Platform, Pressable, ScrollView, Text, View, type StyleProp, type TextProps, type TextStyle, type ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, font, layout, radius } from "@/theme";
import { Icon, type IconName } from "@/components/icon";

/**
 * The kit's parts. Sizes follow the Figma components of the approved design: change the numbers here, never per
 * screen, so every screen stays the same system. Touch targets are at least 44 high.
 */

/** Text in the body font and ink, unless told otherwise. */
export function T({ style, ...rest }: TextProps & { style?: StyleProp<TextStyle> }) {
  return <Text {...rest} style={[{ fontFamily: font.regular, fontSize: 15, lineHeight: 21, color: colors.ink }, style]} />;
}

/** A heading in the display font (line height 112%, as in Figma). */
export function Heading({ children, size = 34, color = colors.ink, style }: { children: ReactNode; size?: number; color?: string; style?: StyleProp<TextStyle> }) {
  return <T style={[{ fontFamily: font.display, fontSize: size, lineHeight: Math.round(size * 1.12), color }, style]}>{children}</T>;
}

/**
 * Top space so content starts where the Figma frame puts it (`designTop` from the top of the phone, status bar
 * included). On a device the real safe area replaces the drawn status bar; on the web demo the frame draws it.
 */
export function useTop(designTop = 72) {
  const insets = useSafeAreaInsets();
  return (Platform.OS === "web" ? 0 : insets.top) + designTop - layout.statusBar;
}

/** A screen: page background, side padding, scrolls when the content is taller than the phone. */
export function Screen({ children, top = 72, gap = 24, background = colors.bg, withTabs = false, center = false }: { children: ReactNode; top?: number; gap?: number; background?: string; withTabs?: boolean; center?: boolean }) {
  const pt = useTop(top);
  return (
    <ScrollView style={{ flex: 1, backgroundColor: background }} contentContainerStyle={{ paddingTop: pt, paddingHorizontal: layout.side, paddingBottom: withTabs ? 24 : 40, gap, alignItems: center ? "center" : "stretch", flexGrow: 1 }}>
      {children}
    </ScrollView>
  );
}

/** A top bar with a back button, a title and an optional right-side action. */
export function Header({ title, onBack, right }: { title?: string; onBack?: () => void; right?: ReactNode }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", minHeight: 44 }}>
      <View style={{ width: 44 }}>{onBack && <IconButton name="back" label="Go back" onPress={onBack} />}</View>
      {title ? <T style={{ fontFamily: font.semibold, fontSize: 17 }}>{title}</T> : null}
      <View style={{ width: 44, alignItems: "flex-end" }}>{right}</View>
    </View>
  );
}

/** A round icon button, 44 by 44. */
export function IconButton({ name, label, onPress }: { name: IconName; label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} style={({ pressed }) => ({ width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface, alignItems: "center", justifyContent: "center", transform: [{ scale: pressed ? 0.94 : 1 }] })}>
      <Icon name={name} />
    </Pressable>
  );
}

/** The main action: full width, 56 high, pill, primary fill. One per screen. */
export function PrimaryButton({ label, onPress, style }: { label: string; onPress?: () => void; style?: StyleProp<ViewStyle> }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [{ height: 56, borderRadius: radius.pill, backgroundColor: colors.primary, alignItems: "center", justifyContent: "center", opacity: pressed ? 0.85 : 1 }, style]}>
      <T style={{ fontFamily: font.semibold, fontSize: 17, color: colors.onPrimary }}>{label}</T>
    </Pressable>
  );
}

/** A second action: outline only. `onDark` for dark screens, like a player. */
export function QuietButton({ label, onPress, onDark = false, style }: { label: string; onPress?: () => void; onDark?: boolean; style?: StyleProp<ViewStyle> }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [{ height: 56, borderRadius: radius.pill, borderWidth: 1.5, borderColor: onDark ? "rgba(255,255,255,0.3)" : colors.line, alignItems: "center", justifyContent: "center", alignSelf: "stretch", opacity: pressed ? 0.7 : 1 }, style]}>
      <T style={{ fontFamily: font.medium, fontSize: 17, color: onDark ? colors.onPrimary : colors.ink }}>{label}</T>
    </Pressable>
  );
}

/** A choice chip. Selected: accent-soft fill and a 2 px accent border, so it reads without color alone. */
export function Chip({ label, on, onPress }: { label: string; on: boolean; onPress?: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected: on }} onPress={onPress} style={{ minHeight: 44, justifyContent: "center", paddingHorizontal: 16, borderRadius: radius.pill, backgroundColor: on ? colors.accentSoft : colors.surface, borderWidth: on ? 2 : 1, borderColor: on ? colors.accent : colors.line }}>
      <T style={{ fontFamily: on ? font.semibold : font.medium, fontSize: 15 }}>{label}</T>
    </Pressable>
  );
}

/** A surface card with a hairline border; `soft` for a tinted card without a border. */
export function Card({ children, style, soft = false, onPress }: { children: ReactNode; style?: StyleProp<ViewStyle>; soft?: boolean; onPress?: () => void }) {
  const look: StyleProp<ViewStyle> = [{ borderRadius: radius.card, padding: 16, gap: 6, backgroundColor: soft ? colors.accentSoft : colors.surface, borderWidth: soft ? 0 : 1, borderColor: colors.line }, style];
  if (!onPress) return <View style={look}>{children}</View>;
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [look, { opacity: pressed ? 0.85 : 1 }]}>
      {children}
    </Pressable>
  );
}

/** A row in a list: an optional icon, a title and a detail line, and whatever goes on the right. */
export function Row({ icon, title, detail, right, onPress }: { icon?: IconName; title: string; detail?: string; right?: ReactNode; onPress?: () => void }) {
  return (
    <Pressable disabled={!onPress} onPress={onPress} accessibilityRole={onPress ? "button" : undefined} style={{ flexDirection: "row", alignItems: "center", gap: 14, minHeight: 56, paddingVertical: 8 }}>
      {icon && (
        <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: colors.accentSoft, alignItems: "center", justifyContent: "center" }}>
          <Icon name={icon} />
        </View>
      )}
      <View style={{ flex: 1, gap: 2 }}>
        <T style={{ fontFamily: font.semibold, fontSize: 16 }}>{title}</T>
        {detail ? <T style={{ fontSize: 13, lineHeight: 18, color: colors.muted }}>{detail}</T> : null}
      </View>
      {right}
    </Pressable>
  );
}

/** An on/off switch, accent when on. */
export function Switch({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <Pressable accessibilityRole="switch" accessibilityState={{ checked: on }} accessibilityLabel={label} onPress={() => onChange(!on)} style={{ width: 52, height: 32, borderRadius: 16, padding: 4, backgroundColor: on ? colors.accent : colors.line, alignItems: on ? "flex-end" : "flex-start" }}>
      <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: colors.surface }} />
    </Pressable>
  );
}

/**
 * A small "Sample" tag beside names and numbers that are not real yet. Every sample in the demo wears one, and
 * the review lists them under "Samples to replace", so nobody mistakes them for the owner's facts.
 */
export function SampleTag() {
  return (
    <View style={{ alignSelf: "flex-start", paddingHorizontal: 8, paddingVertical: 2, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.line }}>
      <T style={{ fontFamily: font.medium, fontSize: 11, lineHeight: 15, color: colors.muted }}>Sample</T>
    </View>
  );
}
