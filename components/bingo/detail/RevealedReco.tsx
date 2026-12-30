import { StyleSheet, View } from "react-native";
import {
    Colors,
    FontSize,
    FontWeight,
    Spacing,
} from "../../../constants/theme";
import { useKeepIdea } from "../../../hooks/books/useKeepIdea";
import { BookPhoto } from "../../books/BookPhoto";
import { PillButton } from "../../ui/PillButton";
import { Text } from "../../ui/Text";
import { ideaStyles } from "./ideaStyles";

type Props = {
    title: string;
    author?: string | null;
};

/** The book a reco card revealed for a cell, ready to be kept for later. */
export function RevealedReco({ title, author }: Readonly<Props>) {
    const { isInLibrary, keep, isPending } = useKeepIdea();
    const book = { book_title: title, book_author: author ?? undefined };

    return (
        <View style={styles.section} accessibilityLiveRegion="polite">
            <Text style={ideaStyles.title} accessibilityRole="header">
                Notre idée pour toi
            </Text>
            <View style={[ideaStyles.tile, styles.tile]}>
                <BookPhoto
                    title={title}
                    tapeColor={Colors.blockSalmon}
                    width={96}
                    height={138}
                />
                <View style={styles.texts}>
                    <Text style={styles.title}>{title}</Text>
                    {author ? (
                        <Text style={styles.author}>de {author}</Text>
                    ) : null}
                    {isInLibrary(book) ? (
                        <Text style={styles.kept}>✓ Dans ta bibliothèque</Text>
                    ) : (
                        <View style={styles.action}>
                            <PillButton
                                label="Garder dans À lire"
                                variant="outline"
                                onPress={() => void keep(book)}
                                disabled={isPending}
                            />
                        </View>
                    )}
                </View>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    section: { gap: Spacing.sm, marginBottom: Spacing.sm },
    tile: {
        flexDirection: "row",
        gap: Spacing.md,
        paddingHorizontal: Spacing.md,
    },
    texts: { flex: 1, gap: Spacing.xxs },
    title: {
        fontSize: FontSize.bodySm,
        fontWeight: FontWeight.semibold,
        color: Colors.ink,
    },
    author: { fontSize: FontSize.bodyXs, color: Colors.inkSecondary },
    kept: {
        marginTop: Spacing.xs,
        fontSize: FontSize.caption,
        color: Colors.inkSecondary,
    },
    action: { alignSelf: "flex-start", marginTop: Spacing.xs },
});
