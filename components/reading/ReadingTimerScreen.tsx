import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { useKeepAwake } from "expo-keep-awake";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { StyleSheet, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Text } from "../ui/Text";
import {
    BorderRadius,
    Colors,
    CoverSize,
    FontFamily,
    FontSize,
    Spacing,
} from "../../constants/theme";
import { useCurrentReading } from "../../hooks/books/useUserBooks";
import { useReadingTimer } from "../../hooks/reading/useReadingTimer";
import { ReadingProgressModal } from "./ReadingProgressModal";
import { TimerButton } from "./TimerButton";
import { TimerClock } from "./TimerClock";

/** The timer of the book in progress, full screen: big figures, big buttons. */
export function ReadingTimerScreen() {
    const router = useRouter();
    const { data: reading, isSuccess } = useCurrentReading();
    const readingTimer = useReadingTimer(reading);
    const { timer } = readingTimer;
    const [stopping, setStopping] = useState(false);

    function close() {
        if (router.canGoBack()) router.back();
        else router.replace("/");
    }

    // Saved or discarded (or no timer at all): nothing left to show.
    useEffect(() => {
        if (isSuccess && readingTimer.ready && !timer) close();
    }, [isSuccess, readingTimer.ready, timer]);

    if (!reading || !timer) return <SafeAreaView style={styles.screen} />;
    const paused = !timer.resumed_at;

    // Paused while the page is asked: closing without saving keeps the time.
    function stop() {
        readingTimer.pause();
        setStopping(true);
    }

    return (
        <SafeAreaView
            style={[styles.screen, paused ? styles.paused : styles.running]}
        >
            <TouchableOpacity
                style={styles.reduce}
                onPress={close}
                hitSlop={Spacing.sm}
                accessibilityRole="button"
                accessibilityLabel="Réduire le chrono"
                accessibilityHint="Le chrono continue de tourner"
            >
                <Ionicons
                    name="chevron-down"
                    size={28}
                    color={Colors.ink}
                    accessible={false}
                />
            </TouchableOpacity>

            <View style={styles.book}>
                {reading.cover_url ? (
                    <Image
                        source={{ uri: reading.cover_url }}
                        style={styles.cover}
                        contentFit="cover"
                        accessible={false}
                    />
                ) : null}
                <Text
                    style={styles.title}
                    numberOfLines={2}
                    accessibilityRole="header"
                >
                    {reading.book_title}
                </Text>
                {reading.book_author ? (
                    <Text style={styles.author}>{reading.book_author}</Text>
                ) : null}
            </View>

            <TimerClock timer={timer} large />
            {paused ? null : <KeepScreenOn />}

            <View style={styles.buttons}>
                <TimerButton
                    label={paused ? "Reprendre" : "Pause"}
                    icon={paused ? "play" : "pause"}
                    onPress={paused ? readingTimer.resume : readingTimer.pause}
                    accessibilityLabel={
                        paused
                            ? "Reprendre le chrono"
                            : "Mettre le chrono en pause"
                    }
                />
                <TimerButton
                    label="Arrêter"
                    icon="stop"
                    onPress={stop}
                    accessibilityLabel="Arrêter le chrono et noter ma page"
                    filled
                />
            </View>

            <ReadingProgressModal
                reading={stopping ? reading : null}
                timed
                onClose={() => setStopping(false)}
            />
        </SafeAreaView>
    );
}

// A hook can't be called conditionally: mounted only while the timer runs.
function KeepScreenOn() {
    useKeepAwake();
    return null;
}

const styles = StyleSheet.create({
    screen: {
        flex: 1,
        backgroundColor: Colors.paper,
        paddingHorizontal: Spacing.lg,
        paddingBottom: Spacing.xl,
        justifyContent: "space-between",
    },
    running: { backgroundColor: Colors.blockBlue },
    paused: { backgroundColor: Colors.blockOrange },
    reduce: { alignSelf: "flex-start", paddingTop: Spacing.sm },
    book: { alignItems: "center", gap: Spacing.xs },
    cover: {
        ...CoverSize.focus,
        borderRadius: BorderRadius.sm,
        backgroundColor: Colors.hairline,
        marginBottom: Spacing.xs,
    },
    title: {
        fontSize: FontSize.bodyLg,
        fontFamily: FontFamily.heading,
        color: Colors.ink,
        textAlign: "center",
    },
    author: { fontSize: FontSize.bodySm, color: Colors.inkSecondary },
    buttons: {
        flexDirection: "row",
        justifyContent: "center",
        gap: Spacing.xxl,
    },
});
