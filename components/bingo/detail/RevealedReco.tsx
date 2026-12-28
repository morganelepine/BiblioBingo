import { Alert, StyleSheet, View } from "react-native";
import {
    Colors,
    FontFamily,
    FontSize,
    FontWeight,
    Spacing,
} from "../../../constants/theme";
import {
    useAddUserBook,
    useUserBooksQuery,
} from "../../../hooks/books/useUserBooks";
import { reportError } from "../../../lib/reportError";
import { BookPhoto } from "../../books/BookPhoto";
import { PillButton } from "../../ui/PillButton";
import { Text } from "../../ui/Text";

type Props = {
    title: string;
    author?: string | null;
};

/** The book a reco card revealed for a cell, ready to be kept for later. */
export function RevealedReco({ title, author }: Readonly<Props>) {
    const { data: userBooks } = useUserBooksQuery();
    const addUserBook = useAddUserBook();
    const isKept = userBooks?.some((book) => book.book_title === title);

    async function handleKeep() {
        try {
            await addUserBook.mutateAsync({
                status: "idea",
                book_title: title,
                book_author: author ?? undefined,
            });
        } catch (error) {
            reportError("Error keeping recommendation:", error);
            Alert.alert("Erreur", "Impossible d'ajouter ce livre.");
        }
    }

    return (
        <View style={styles.row}>
            <BookPhoto
                title={title}
                tapeColor={Colors.blockSalmon}
                width={96}
                height={138}
            />
            <View style={styles.texts} accessibilityLiveRegion="polite">
                <Text style={styles.eyebrow}>Notre idée pour toi</Text>
                <Text style={styles.title}>{title}</Text>
                {author ? <Text style={styles.author}>de {author}</Text> : null}
                {isKept ? (
                    <Text style={styles.kept}>✓ Dans ta bibliothèque</Text>
                ) : (
                    <View style={styles.action}>
                        <PillButton
                            label="Garder dans À lire"
                            variant="outline"
                            onPress={handleKeep}
                            disabled={addUserBook.isPending}
                        />
                    </View>
                )}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    row: { flexDirection: "row", alignItems: "center", gap: Spacing.md },
    texts: { flex: 1, gap: Spacing.xxs },
    eyebrow: { fontSize: FontSize.bodyXs, color: Colors.inkSubtle },
    title: {
        fontSize: FontSize.bodySm,
        fontFamily: FontFamily.heading,
        color: Colors.ink,
    },
    author: { fontSize: FontSize.bodyXs, color: Colors.inkSecondary },
    kept: {
        marginTop: Spacing.xs,
        fontSize: FontSize.bodyXs,
        fontWeight: FontWeight.bold,
        color: Colors.ink,
    },
    action: { alignSelf: "flex-start", marginTop: Spacing.xs },
});
