import { View } from "react-native";
import { router } from "expo-router";
import { Heading, PrimaryButton, Screen, T } from "@/components/ui";
import { colors, font } from "@/theme";
import { demo } from "@/demo";

/** Welcome: what the app is, one main action, and a quiet line that takes the pressure off. */
export default function Welcome() {
  return (
    <Screen top={150}>
      <View style={{ width: 72, height: 72, borderRadius: 36, backgroundColor: colors.accentSoft, borderWidth: 6, borderColor: colors.accent }} />
      <T style={{ fontFamily: font.semibold, color: colors.muted }}>{demo.name}</T>
      <Heading size={40}>{demo.tagline}</Heading>
      <T style={{ fontSize: 17, lineHeight: 24, color: colors.muted }}>{demo.about}</T>
      <View style={{ flex: 1, minHeight: 40 }} />
      <PrimaryButton label="Get started" onPress={() => router.replace("/home")} />
      <T style={{ fontSize: 14, color: colors.muted, textAlign: "center" }}>No account needed to look around.</T>
    </Screen>
  );
}
