import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, TouchableOpacity, View } from "react-native";
import { Text } from "../ui/Text";
import { Colors, FontFamily, FontSize, Spacing } from "../../constants/theme";
import type { UserBook } from "../../types";
import { ProgressBar } from "../bingo/home/ProgressBar";
import { CoverThumb } from "../ui/CoverThumb";

type Props = {
    reading: UserBook;
    onPress: () => void;
};

function progressText(current: number, total?: number | null) {
    return total ? `${current} / ${total} pages` : `Page ${current}`;
}

/** The book in progress, with the page reached; opens its actions. */
export function CurrentReadingCard({ reading, onPress }: Readonly<Props>) {
    const author = reading.book_author ? `, de ${reading.book_author}` : "";
    const { current_page: current, page_total: total } = reading;
    const progress = current != null ? progressText(current, total) : null;
    return (
        <TouchableOpacity
            style={styles.card}
            onPress={onPress}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel={[
                `Ma lecture du moment : ${reading.book_title}${author}`,
                progress,
            ]
                .filter(Boolean)
                .join(", ")}
            accessibilityHint="Ouvre les actions de ta lecture"
        >
            <Ionicons
                name="ellipsis-vertical"
                size={20}
                color={Colors.ink}
                style={styles.actions}
            />
            <CoverThumb uri={reading.cover_url ?? null} size="card" />
            <View style={styles.bookText}>
                <Text style={styles.title} numberOfLines={3}>
                    {reading.book_title}
                </Text>
                {current != null && (
                    <View style={styles.progress}>
                        {total ? (
                            <ProgressBar
                                completed={current}
                                total={total}
                                color={Colors.primary}
                                backgroundColor={Colors.canvas}
                            />
                        ) : null}
                        <Text style={styles.pages}>{progress}</Text>
                    </View>
                )}
            </View>
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    card: { flexDirection: "row", alignItems: "flex-end", gap: Spacing.sm },
    // The icon's blank sides would push the cover away from the edge.
    actions: {
        alignSelf: "center",
        marginLeft: -Spacing.xs,
        marginRight: -Spacing.xs,
    },
    bookText: { flex: 1, gap: Spacing.sm },
    title: {
        fontSize: FontSize.bodySm,
        fontFamily: FontFamily.heading,
        color: Colors.ink,
    },
    progress: { gap: Spacing.xxs },
    pages: {
        fontSize: FontSize.caption,
        color: Colors.inkSecondary,
    },
});
