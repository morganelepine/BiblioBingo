import { Feather } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
    BorderRadius,
    Colors,
    FontFamily,
    Spacing,
} from "../../constants/theme";
import { useFriendshipsQuery } from "../../hooks/friends/useFriends";

const ICON_SIZE = 20;

function BingosIcon({ focused }: Readonly<{ focused: boolean }>) {
    return (
        <View
            style={[
                styles.pill,
                focused && { backgroundColor: Colors.blockBlue },
            ]}
        >
            <Feather
                name="grid"
                size={ICON_SIZE}
                color={focused ? Colors.ink : `${Colors.ink}44`}
            />
        </View>
    );
}

function BooksIcon({ focused }: Readonly<{ focused: boolean }>) {
    return (
        <View
            style={[
                styles.pill,
                focused && { backgroundColor: Colors.blockPink },
            ]}
        >
            <Feather
                name="bookmark"
                size={ICON_SIZE}
                color={focused ? Colors.ink : `${Colors.ink}44`}
            />
        </View>
    );
}

function FriendsIcon({ focused }: Readonly<{ focused: boolean }>) {
    return (
        <View
            style={[
                styles.pill,
                focused && { backgroundColor: Colors.blockMauve },
            ]}
        >
            <Feather
                name="heart"
                size={ICON_SIZE}
                color={focused ? Colors.ink : `${Colors.ink}44`}
            />
        </View>
    );
}

function StatsIcon({ focused }: Readonly<{ focused: boolean }>) {
    return (
        <View
            style={[
                styles.pill,
                focused && { backgroundColor: Colors.blockOrange },
            ]}
        >
            <Feather
                name="activity"
                size={ICON_SIZE}
                color={focused ? Colors.ink : `${Colors.ink}44`}
            />
        </View>
    );
}

function ProfileIcon({ focused }: Readonly<{ focused: boolean }>) {
    return (
        <View
            style={[
                styles.pill,
                focused && { backgroundColor: Colors.blockGreen },
            ]}
        >
            <Feather
                name="user"
                size={ICON_SIZE}
                color={focused ? Colors.ink : `${Colors.ink}44`}
            />
        </View>
    );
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
            screenOptions={{
                tabBarActiveTintColor: Colors.ink,
                tabBarInactiveTintColor: `${Colors.ink}44`,
                tabBarStyle: {
                    backgroundColor: Colors.canvas,
                    borderTopWidth: 1,
                    borderTopColor: Colors.hairline,
                    paddingTop: Spacing.xs,
                    height: 60 + insets.bottom,
                },
                tabBarLabelStyle: {
                    fontFamily: FontFamily.mono,
                    fontSize: 10,
                    textTransform: "uppercase",
                    letterSpacing: 0.4,
                },
                headerShown: false,
            }}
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
