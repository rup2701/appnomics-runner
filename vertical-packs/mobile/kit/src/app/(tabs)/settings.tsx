import { Card, Heading, Row, Screen, Switch, T } from "@/components/ui";
import { useStore } from "@/data/store";
import { colors } from "@/theme";

/** Settings: a reminder switch, and a plain line about what is saved, so nobody is surprised. */
export default function Settings() {
  const { reminder, set } = useStore();
  return (
    <Screen withTabs>
      <Heading>Settings</Heading>
      <Card>
        <Row icon="bell" title="Daily reminder" detail="A gentle nudge once a day" right={<Switch on={reminder} onChange={(v) => set({ reminder: v })} label="Daily reminder" />} />
      </Card>
      <T style={{ fontSize: 13, lineHeight: 18, color: colors.muted }}>This version keeps your choices only while the app is open. Saving them comes in a later step.</T>
    </Screen>
  );
}
