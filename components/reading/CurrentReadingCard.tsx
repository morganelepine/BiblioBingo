import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import {
    Colors,
    FontFamily,
    FontSize,
    FontWeight,
    Spacing,
} from "../../constants/theme";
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
            style={styles.book}
            onPress={onPress}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel={[
                `En cours : ${reading.book_title}${author}`,
                progress,
            ]
                .filter(Boolean)
                .join(", ")}
            accessibilityHint="Ouvre les actions de ta lecture"
        >
            <CoverThumb uri={reading.cover_url ?? null} />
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
                                backgroundColor={Colors.hairline}
                                height={6}
                            />
                        ) : null}
                        <Text style={styles.pages}>{progress}</Text>
                    </View>
                )}
            </View>
            <Ionicons
                name="chevron-forward"
                size={20}
                color={Colors.ink}
                accessible={false}
            />
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    book: { flexDirection: "row", gap: Spacing.sm, alignItems: "center" },
    bookText: { flex: 1, gap: Spacing.micro },
    title: {
        fontSize: FontSize.bodySm,
        fontWeight: FontWeight.semibold,
        color: Colors.ink,
    },
    progress: { gap: Spacing.xxs, marginTop: Spacing.sm },
    pages: {
        fontFamily: FontFamily.mono,
        fontSize: FontSize.caption,
        color: Colors.inkSecondary,
    },
});
