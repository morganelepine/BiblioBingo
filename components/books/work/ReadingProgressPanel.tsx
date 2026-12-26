import { StyleSheet, Text, View } from "react-native";
import {
    Colors,
    FontFamily,
    FontSize,
    FontWeight,
    Spacing,
} from "../../../constants/theme";
import { formatLongDate } from "../../../lib/date";
import type { ReadingProgress } from "../../../types";
import { ProgressBar } from "../../bingo/home/ProgressBar";
import { InfoRows } from "./InfoRows";

type Props = {
    reading: ReadingProgress & { current_page: number };
    /** The time read with the timer, when the book was timed. */
    readingTime?: string;
};

/** Where the reader is in the book in progress, since when, and for how long. */
export function ReadingProgressPanel({
    reading,
    readingTime,
}: Readonly<Props>) {
    const { current_page: current, page_total: total, started_at } = reading;
    const pages = total ? `${current} pages sur ${total}` : `Page ${current}`;
    const percent = total ? Math.round((current / total) * 100) : null;
    const started = started_at ? formatLongDate(started_at) : "Inconnue";

    return (
        <View style={styles.panel}>
            {total ? (
                <View style={styles.progress}>
                    <Text style={styles.percent} accessibilityElementsHidden>
                        {percent} %
                    </Text>
                    <ProgressBar
                        completed={current}
                        total={total}
                        color={Colors.primary}
                        backgroundColor={Colors.hairline}
                        style={styles.bar}
                        accessibilityLabel={`${pages}, ${percent} %`}
                    />
                </View>
            ) : null}
            <InfoRows
                rows={[
                    ["Avancée", pages],
                    ["Commencé le", started],
                    ["Temps de lecture", readingTime],
                ]}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    panel: { gap: Spacing.xs },
    progress: { flexDirection: "row", alignItems: "center", gap: Spacing.sm },
    bar: { flex: 1 },
    percent: {
        fontFamily: FontFamily.mono,
        fontSize: FontSize.bodySm,
        fontWeight: FontWeight.bold,
        color: Colors.ink,
    },
});
