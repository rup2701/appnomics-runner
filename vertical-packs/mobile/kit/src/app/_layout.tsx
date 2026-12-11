import { useEffect } from "react";
import { Platform } from "react-native";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useFonts } from "expo-font";
import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold } from "@expo-google-fonts/inter";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { PhoneFrame } from "@/components/phone-frame";
import { StoreProvider } from "@/data/store";
import { colors } from "@/theme";

SplashScreen.preventAutoHideAsync();

/** Loads the fonts, keeps the splash up until then, and on the web shows the app inside the phone frame. */
export default function RootLayout() {
  const [loaded, error] = useFonts({ Inter_400Regular, Inter_500Medium, Inter_600SemiBold });
  useEffect(() => {
    if (loaded || error) SplashScreen.hideAsync();
  }, [loaded, error]);
  if (!loaded && !error) return null;
  const app = (
    <StoreProvider>
      {/* A screen that must not be swiped away by accident (a timer, a live call) gets gestureEnabled: false here. */}
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }} />
    </StoreProvider>
  );
  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      {Platform.OS === "web" ? <PhoneFrame>{app}</PhoneFrame> : app}
    </SafeAreaProvider>
  );
}
