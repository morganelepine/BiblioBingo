import { Feather } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
    BorderRadius,
    Colors,
    FontFamily,
    FontSize,
    Spacing,
} from "../../constants/theme";
import { useFriendshipsQuery } from "../../hooks/friends/useFriends";

const ICON_SIZE = 20;

function BingosIcon({ focused }: Readonly<{ focused: boolean }>) {
    return (
        <View
            style={[
                styles.pill,
                focused && { backgroundColor: Colors.blockSalmon },
            ]}
        >
            <Feather
                name="grid"
                size={ICON_SIZE}
                color={focused ? Colors.ink : Colors.inkFaint}
            />
        </View>
    );
}

function BooksIcon({ focused }: Readonly<{ focused: boolean }>) {
    return (
        <View
            style={[
                styles.pill,
                focused && { backgroundColor: Colors.blockSalmon },
            ]}
        >
            <Feather
                name="bookmark"
                size={ICON_SIZE}
                color={focused ? Colors.ink : Colors.inkFaint}
            />
        </View>
    );
}

function FriendsIcon({ focused }: Readonly<{ focused: boolean }>) {
    return (
        <View
            style={[
                styles.pill,
                focused && { backgroundColor: Colors.blockSalmon },
            ]}
        >
            <Feather
                name="heart"
                size={ICON_SIZE}
                color={focused ? Colors.ink : Colors.inkFaint}
            />
        </View>
    );
}

function StatsIcon({ focused }: Readonly<{ focused: boolean }>) {
    return (
        <View
            style={[
                styles.pill,
                focused && { backgroundColor: Colors.blockSalmon },
            ]}
        >
            <Feather
                name="activity"
                size={ICON_SIZE}
                color={focused ? Colors.ink : Colors.inkFaint}
            />
        </View>
    );
}

function ProfileIcon({ focused }: Readonly<{ focused: boolean }>) {
    return (
        <View
            style={[
                styles.pill,
                focused && { backgroundColor: Colors.blockSalmon },
            ]}
        >
            <Feather
                name="user"
                size={ICON_SIZE}
                color={focused ? Colors.ink : Colors.inkFaint}
            />
        </View>
    );
}

// Not `navigation.isFocused()`: it is false for every tab under a pushed screen.
function isActive(
    navigation: { getState: () => { index: number; routes: { key: string }[] } },
    route: { key: string },
) {
    const { index, routes } = navigation.getState();
    return routes[index].key === route.key;
}

export default function TabLayout() {
    const insets = useSafeAreaInsets();
    const { data: friendships } = useFriendshipsQuery();
    const pendingRequestCount =
        friendships?.filter(
            (f) => f.status === "pending" && f.direction === "incoming",
        ).length ?? 0;

    return (
        <Tabs
            screenOptions={({ navigation, route }) => ({
                tabBarActiveTintColor: Colors.ink,
                tabBarInactiveTintColor: Colors.inkFaint,
                tabBarStyle: {
                    backgroundColor: Colors.canvas,
                    borderTopWidth: 1,
                    borderTopColor: Colors.hairline,
                    paddingTop: Spacing.xs,
                    height: 68 + insets.bottom,
                },
                tabBarLabelStyle: {
                    fontFamily: isActive(navigation, route)
                        ? FontFamily.bodyBold
                        : FontFamily.body,
                    fontSize: FontSize.caption,
                },
                headerShown: false,
                sceneStyle: { backgroundColor: Colors.paper },
            })}
        >
            <Tabs.Screen
                name="index"
                options={{
                    tabBarLabel: "Bingos",
                    tabBarIcon: BingosIcon,
                }}
            />
            <Tabs.Screen
                name="books"
                options={{
                    tabBarLabel: "Bibli",
                    tabBarIcon: BooksIcon,
                }}
            />
            <Tabs.Screen
                name="friends"
                options={{
                    tabBarLabel: "Social",
                    tabBarIcon: FriendsIcon,
                    tabBarBadge:
                        pendingRequestCount > 0
                            ? pendingRequestCount
                            : undefined,
                }}
            />
            <Tabs.Screen
                name="stats"
                options={{
                    tabBarLabel: "Stats",
                    tabBarIcon: StatsIcon,
                }}
            />
            <Tabs.Screen
                name="profile"
                options={{
                    tabBarLabel: "Profil",
                    tabBarIcon: ProfileIcon,
                }}
            />
        </Tabs>
    );
}

const styles = StyleSheet.create({
    pill: {
        width: 52,
        height: 30,
        borderRadius: BorderRadius.pill,
        alignItems: "center",
        justifyContent: "center",
        marginBottom: Spacing.xxs,
    },
});
