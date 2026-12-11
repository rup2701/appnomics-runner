import { Tabs } from "expo-router";
import { TabBar, type TabSpec } from "@/components/tab-bar";
import { colors } from "@/theme";

/** The tabs, in order. Each key is a file in this folder. */
const TABS: TabSpec = {
  home: { label: "Home", icon: "home" },
  settings: { label: "Settings", icon: "settings" },
};

export default function TabsLayout() {
  return (
    <Tabs screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: colors.bg } }} tabBar={(p) => <TabBar {...p} tabs={TABS} />}>
      {Object.keys(TABS).map((name) => (
        <Tabs.Screen key={name} name={name} />
      ))}
    </Tabs>
  );
}
