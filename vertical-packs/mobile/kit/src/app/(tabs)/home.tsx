import { View } from "react-native";
import { Card, Heading, Row, SampleTag, Screen, T } from "@/components/ui";
import { Icon } from "@/components/icon";
import { ITEMS } from "@/data/sample";
import { useStore } from "@/data/store";
import { colors } from "@/theme";

/** Home: a greeting, one highlight card, and a list. Samples wear a tag until the owner's content replaces them. */
export default function Home() {
  const { favorites, toggleFavorite } = useStore();
  return (
    <Screen withTabs>
      <Heading>Good morning</Heading>
      <Card soft>
        <T style={{ fontSize: 13, color: colors.muted }}>Today</T>
        <T style={{ fontSize: 17, lineHeight: 24 }}>One highlight for today, from the brief.</T>
      </Card>
      <View style={{ gap: 4 }}>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <T style={{ fontSize: 13, color: colors.muted }}>Your list</T>
          <SampleTag />
        </View>
        {ITEMS.map((item) => {
          const fav = favorites.includes(item.id);
          return (
            <Row
              key={item.id}
              icon="spark"
              title={item.title}
              detail={item.detail}
              onPress={() => toggleFavorite(item.id)}
              right={<Icon name={fav ? "check" : "plus"} color={fav ? colors.accent : colors.muted} />}
            />
          );
        })}
      </View>
    </Screen>
  );
}
