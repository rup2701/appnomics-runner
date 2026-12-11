import { Platform, Pressable, View } from "react-native";
import type { BottomTabBarProps } from "expo-router/tabs";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Icon, type IconName } from "@/components/icon";
import { T } from "@/components/ui";
import { colors, font, layout } from "@/theme";

export type TabSpec = Record<string, { label: string; icon: IconName }>;

/**
 * The tab bar: surface, a hairline on top, the active tab in ink and the rest muted, 84 high with the home area.
 * Use it as `tabBar={(p) => <TabBar {...p} tabs={TABS} />}`. Types come from "expo-router/tabs" and tabs change with
 * `navigateToTab(route.key)`; no extra navigation package is needed. Routes missing from `tabs` are not shown.
 */
export function TabBar({ state, navigateToTab, tabs }: BottomTabBarProps & { tabs: TabSpec }) {
  const insets = useSafeAreaInsets();
  const bottom = Platform.OS === "web" ? layout.tabBar - 50 : Math.max(insets.bottom, 12);
  return (
    <View style={{ flexDirection: "row", justifyContent: "space-around", paddingHorizontal: 16, paddingTop: 12, paddingBottom: bottom, backgroundColor: colors.surface, borderTopWidth: 1, borderTopColor: colors.line }}>
      {state.routes.map((route, i) => {
        const tab = tabs[route.name];
        if (!tab) return null;
        const on = state.index === i;
        const color = on ? colors.ink : colors.muted;
        return (
          <Pressable key={route.key} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={tab.label} onPress={() => navigateToTab(route.key)} style={{ alignItems: "center", gap: 4, minWidth: 56, minHeight: 44 }}>
            <Icon name={tab.icon} color={color} />
            <T style={{ fontFamily: on ? font.semibold : font.medium, fontSize: 11, lineHeight: 14, color }}>{tab.label}</T>
          </Pressable>
        );
      })}
    </View>
  );
}
