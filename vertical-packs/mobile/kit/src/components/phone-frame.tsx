import type { ReactNode } from "react";
import { Image, Linking, Pressable, View, useWindowDimensions } from "react-native";
import Constants from "expo-constants";
import Svg, { Path } from "react-native-svg";
import { colors, font } from "@/theme";
import { demo } from "@/demo";
import { T } from "@/components/ui";

/** iPhone 15/16 screen in points. */
const W = 393;
const H = 852;
const BEZEL = 12;
const STATUS = 54;

/**
 * Web demo only (the root layout uses it when Platform.OS is web). On a wide screen the app sits inside a drawn
 * iPhone, scaled to fit the window, with the about panel on the left (1200 px and wider) and the Expo Go code on the
 * right (1000 px and wider). On a phone-width browser the app fills the screen as it would on a phone.
 * `brand` replaces the app name at the top of the about panel, for apps with a wordmark (Joyride).
 */
export function PhoneFrame({ children, brand }: { children: ReactNode; brand?: ReactNode }) {
  const { width, height } = useWindowDimensions();
  if (width < 600) return <View style={{ flex: 1, backgroundColor: colors.bg }}>{children}</View>;

  const outerW = W + BEZEL * 2;
  const outerH = H + BEZEL * 2;
  const scale = Math.min(1, (height - 96) / outerH, (width - 48) / outerW);

  return (
    <View style={{ flex: 1, backgroundColor: demo.pageBackground, alignItems: "center", justifyContent: "center", overflow: "hidden" }}>
      {width >= 1200 && <AboutPanel brand={brand} />}
      {width >= 1000 && QR_URL ? <ScanCard /> : null}
      <View style={{ width: outerW, height: outerH, transform: [{ scale }] }}>
        {/* Side buttons */}
        <View style={[side, { left: -3, top: 170, height: 32 }]} />
        <View style={[side, { left: -3, top: 230, height: 62 }]} />
        <View style={[side, { left: -3, top: 305, height: 62 }]} />
        <View style={[side, { right: -3, top: 250, height: 96 }]} />
        <View style={{ flex: 1, padding: BEZEL, borderRadius: 64, backgroundColor: "#16181a", borderWidth: 2, borderColor: "#3a3d40", shadowColor: colors.ink, shadowOpacity: 0.25, shadowRadius: 40, shadowOffset: { width: 0, height: 24 } }}>
          <View style={{ flex: 1, borderRadius: 52, overflow: "hidden", backgroundColor: colors.bg }}>
            <StatusBarArt />
            <View style={{ flex: 1 }}>{children}</View>
            {/* Dynamic Island and home indicator sit over the app, as on the device. */}
            <View style={{ position: "absolute", top: 11, alignSelf: "center", width: 124, height: 36, borderRadius: 18, backgroundColor: "#000" }} />
            <View pointerEvents="none" style={{ position: "absolute", bottom: 8, alignSelf: "center", width: 136, height: 5, borderRadius: 3, backgroundColor: colors.ink }} />
          </View>
        </View>
      </View>
      <T style={{ position: "absolute", bottom: 18, alignSelf: "center", fontFamily: font.semibold, fontSize: 13, color: colors.muted }}>{demo.hint}</T>
    </View>
  );
}

/** What the app is and what the demo shows, to the left of the phone. */
function AboutPanel({ brand }: { brand?: ReactNode }) {
  const small = { fontSize: 13, lineHeight: 19, color: colors.muted };
  const head = { fontFamily: font.semibold, fontSize: 11, letterSpacing: 1.2, color: colors.muted, textTransform: "uppercase" as const, marginTop: 22, marginBottom: 8 };
  return (
    <View style={{ position: "absolute", right: "50%", marginRight: 260, top: "50%", transform: [{ translateY: "-50%" }], width: 300 }}>
      {brand ?? <T style={{ fontFamily: font.display, fontSize: 30, lineHeight: 34 }}>{demo.name}</T>}
      <T style={{ fontFamily: font.semibold, fontSize: 18, lineHeight: 24, marginTop: 10 }}>{demo.tagline}</T>
      <T style={[small, { marginTop: 8 }]}>{demo.about}</T>
      <T style={head}>In this demo</T>
      {demo.screens.map(([name, line]) => (
        <View key={name} style={{ flexDirection: "row", gap: 8, marginBottom: 6 }}>
          <View style={{ width: 6, height: 6, borderRadius: 3, marginTop: 7, backgroundColor: colors.accent }} />
          <T style={[small, { flex: 1 }]}>
            <T style={{ fontFamily: font.semibold, fontSize: 13, color: colors.ink }}>{name}</T>: {line}
          </T>
        </View>
      ))}
      <T style={head}>Where it stands</T>
      <T style={small}>{demo.status}</T>
      {demo.links.map((l) => (
        <Pressable key={l.url} onPress={() => Linking.openURL(l.url)} style={{ marginTop: 10 }}>
          <T style={{ fontFamily: font.semibold, fontSize: 13, color: colors.accent }}>{l.label} ↗</T>
        </Pressable>
      ))}
      <Pressable onPress={() => Linking.openURL("https://appnomics.dev")} style={{ marginTop: 22 }}>
        <T style={{ fontSize: 12, color: colors.muted }}>Powered by Appnomics</T>
      </Pressable>
    </View>
  );
}

const side = { position: "absolute" as const, width: 4, borderRadius: 2, backgroundColor: "#2a2d30" };

/**
 * The Expo Go code: app.json extra.expoGoQr, a qr.expo.dev link for the preview channel, so it never changes.
 * Empty until the first EAS Update; the card stays hidden until then.
 */
const QR_URL: string = (Constants.expoConfig?.extra as { expoGoQr?: string } | undefined)?.expoGoQr ?? "";

/** A card beside the phone, so a visitor can open the same app on their own phone. */
function ScanCard() {
  return (
    <View style={{ position: "absolute", left: "50%", marginLeft: 260, top: "50%", marginTop: -150, width: 220, padding: 18, borderRadius: 20, backgroundColor: colors.surface }}>
      <T style={{ fontFamily: font.semibold, fontSize: 15 }}>Try it on your phone</T>
      <T style={{ fontSize: 13, lineHeight: 18, color: colors.muted, marginTop: 6, marginBottom: 12 }}>Install Expo Go, then scan this with your camera.</T>
      <Image source={{ uri: QR_URL }} accessibilityLabel={`QR code that opens ${demo.name} in Expo Go`} style={{ width: 184, height: 184 }} />
    </View>
  );
}

function StatusBarArt() {
  return (
    <View style={{ height: STATUS, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 34, paddingTop: 6 }}>
      <T style={{ fontFamily: font.semibold, fontSize: 16 }}>9:41</T>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
        <View style={{ flexDirection: "row", alignItems: "flex-end", gap: 2, height: 11 }}>
          {[4, 6, 8, 11].map((h) => (
            <View key={h} style={{ width: 3, height: h, borderRadius: 1, backgroundColor: colors.ink }} />
          ))}
        </View>
        <Svg width={16} height={12} viewBox="0 0 16 12">
          <Path d="M8 2.2c2.4 0 4.6.9 6.2 2.5l1.1-1.1A10.3 10.3 0 0 0 8 .6 10.3 10.3 0 0 0 .7 3.6l1.1 1.1A8.7 8.7 0 0 1 8 2.2Zm0 3.2c1.5 0 2.9.6 3.9 1.6L13 5.9A7 7 0 0 0 8 3.8a7 7 0 0 0-5 2.1l1.1 1.1c1-1 2.4-1.6 3.9-1.6Zm0 3.2c.7 0 1.3.3 1.7.7L8 11.1 6.3 9.3c.4-.4 1-.7 1.7-.7Z" fill={colors.ink} />
        </Svg>
        <View style={{ width: 25, height: 12, borderRadius: 4, borderWidth: 1, borderColor: colors.muted, padding: 1.5 }}>
          <View style={{ flex: 1, width: "80%", borderRadius: 2, backgroundColor: colors.ink }} />
        </View>
      </View>
    </View>
  );
}
