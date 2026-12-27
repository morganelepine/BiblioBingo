import { Image } from "expo-image";
import { StyleSheet, View } from "react-native";
import { Text } from "../../ui/Text";
import {
    BorderRadius,
    Colors,
    FontSize,
    FontWeight,
    Spacing,
} from "../../../constants/theme";
import { getReaderStatus } from "../../../lib/readerStatus";
import { useSeason } from "../../../lib/season";
import { ProgressBar } from "../../bingo/home/ProgressBar";
import { SectionCard } from "../sections/SectionCard";

export function ReaderStatusBanner({
    bookCount,
}: Readonly<{ bookCount: number }>) {
    const status = getReaderStatus(bookCount, useSeason());

    return (
        <SectionCard
            label="Mon statut"
            accessibilityLabel="Statut de lecteur·ice"
        >
            <View style={styles.row}>
                <View style={styles.imageContainer}>
                    <Image
                        source={status.image}
                        style={styles.image}
                        contentFit="contain"
                        tintColor={Colors.ink}
                        cachePolicy="memory"
                        accessible={false}
                    />
                </View>
                <View style={styles.textColumn}>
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
                            {status.next.threshold - bookCount > 1 ? "s" : ""} à
                            lire pour devenir {status.next.label}
                        </Text>
                    ) : null}
                </View>
            </View>
        </SectionCard>
    );
}

const styles = StyleSheet.create({
    row: {
        flexDirection: "row",
        alignItems: "center",
    },
    imageContainer: {
        backgroundColor: Colors.blockLavender,
        padding: Spacing.sm,
        marginRight: Spacing.sm,
        borderRadius: BorderRadius.pill,
    },
    image: {
        width: 56,
        height: 56,
    },
    textColumn: {
        flex: 1,
    },
    label: {
        fontSize: FontSize.bodySm,
        fontWeight: FontWeight.semibold,
        color: Colors.ink,
    },
    progressBar: {
        marginTop: Spacing.xs,
    },
    hint: {
        fontSize: FontSize.caption,
        color: Colors.inkSecondary,
        marginTop: Spacing.xs,
    },
});
