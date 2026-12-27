import { Feather } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import type { ComponentProps } from "react";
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

// Built once, outside the layout: a new function on each render would remount
// the icons.
function tabIcon(name: ComponentProps<typeof Feather>["name"]) {
    return function TabIcon({
        focused,
        color,
    }: Readonly<{ focused: boolean; color: string }>) {
        return (
            <View style={[styles.pill, focused && styles.pillActive]}>
                <Feather name={name} size={ICON_SIZE} color={color} />
            </View>
        );
    };
}

const BingosIcon = tabIcon("grid");
const BooksIcon = tabIcon("bookmark");
const FriendsIcon = tabIcon("heart");
const StatsIcon = tabIcon("activity");
const ProfileIcon = tabIcon("user");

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
                tabBarActiveTintColor: Colors.textBrick,
                tabBarInactiveTintColor: Colors.inkFaint,
                tabBarStyle: {
                    backgroundColor: Colors.canvas,
                    borderTopWidth: 1,
                    borderTopColor: Colors.hairline,
                    paddingTop: Spacing.xs,
                    height: 68 + insets.bottom,
                },
                tabBarLabelStyle: {
                    fontFamily: FontFamily.bodyBold,
                    fontSize: FontSize.caption,
                },
                headerShown: false,
                sceneStyle: { backgroundColor: Colors.paper },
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
    pillActive: { backgroundColor: Colors.blockSalmon },
});
