import { Alert, StyleSheet, Text, View } from "react-native";
import {
    Colors,
    FontSize,
    FontWeight,
    Spacing,
} from "../../../constants/theme";
import { useRateWork } from "../../../hooks/books/useBookCatalogue";
import { reportError } from "../../../lib/reportError";
import { StarPicker } from "../../bingo/detail/StarPicker";
import { workTextStyles } from "./workTextStyles";

// The API accepts 1 to 5; the picker's left half of the first heart gives 0.5.
const MIN_RATING = 1;

type Props = {
    bookId: string;
    rating: number | null;
};

export function WorkRating({ bookId, rating }: Readonly<Props>) {
    const rateWork = useRateWork();
    // Shown at once, before the page refetches.
    const shown = rateWork.isPending ? rateWork.variables.rating : rating;

    async function rate(value: number) {
        try {
            await rateWork.mutateAsync({
                bookId,
                rating: Math.max(MIN_RATING, value),
            });
        } catch (error) {
            reportError("Error rating work:", error);
            Alert.alert("Erreur", "Impossible d'enregistrer ta note.");
        }
    }

    return (
        <View style={styles.row}>
            <View style={styles.rating}>
                <StarPicker value={shown ?? 0} onChange={rate} />
                {shown ? (
                    <Text style={styles.ratingText}>
                        {shown.toLocaleString("fr-FR")}/5
                    </Text>
                ) : null}
            </View>
            {!shown && (
                <Text style={workTextStyles.caption}>Touche pour noter</Text>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    row: {
        alignItems: "center",
        gap: Spacing.xs,
        paddingBottom: Spacing.xs,
    },
    rating: { flexDirection: "row", alignItems: "center", gap: Spacing.md },
    ratingText: {
        fontSize: FontSize.bodySm,
        fontWeight: FontWeight.bold,
        color: Colors.ink,
    },
});
