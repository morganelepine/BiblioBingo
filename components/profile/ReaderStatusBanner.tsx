import { StyleSheet, Text } from "react-native";
import {
    Colors,
    FontFamily,
    FontSize,
    FontWeight,
    Spacing,
} from "../../constants/theme";
import { getReaderStatus } from "../../lib/readerStatus";
import { ProgressBar } from "../bingo/home/ProgressBar";
import { SectionCard } from "./sections/SectionCard";

export function ReaderStatusBanner({
    bookCount,
}: Readonly<{ bookCount: number }>) {
    const status = getReaderStatus(bookCount);

    return (
        <SectionCard
            label="Mon statut"
            accessibilityLabel="Statut de lecteur·ice"
        >
            <Text style={styles.label}>{status.label}</Text>
            <ProgressBar
                completed={bookCount}
                total={status.next?.threshold ?? status.threshold}
                height={4}
                style={styles.progressBar}
                accessibilityLabel={
                    status.next
                        ? `${status.label}, ${status.next.threshold - bookCount} livre${status.next.threshold - bookCount > 1 ? "s" : ""} avant ${status.next.label}`
                        : status.label
                }
            />
            {status.next ? (
                <Text style={styles.hint}>
                    Encore {status.next.threshold - bookCount} livre
                    {status.next.threshold - bookCount > 1 ? "s" : ""} à lire
                    pour devenir {status.next.label}
                </Text>
            ) : null}
        </SectionCard>
    );
}

const styles = StyleSheet.create({
    label: {
        fontSize: FontSize.bodySm,
        fontWeight: FontWeight.semibold,
        color: Colors.ink,
    },
    progressBar: {
        marginTop: Spacing.xs,
    },
    hint: {
        fontFamily: FontFamily.mono,
        fontSize: FontSize.caption,
        color: Colors.inkSecondary,
        marginTop: Spacing.xs,
    },
});
