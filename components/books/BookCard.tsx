import { StyleSheet, TouchableOpacity, View } from "react-native";
import { Hearts } from "../ui/Hearts";
import { formatNumericDate } from "../../lib/date";
import { paperStyles } from "../ui/paperStyles";
import { Text } from "../ui/Text";
import { BookPhoto } from "./BookPhoto";
import {
    Colors,
    FontSize,
    FontWeight,
    Spacing,
} from "../../constants/theme";

export type BookCardItem = {
    book_title: string;
    book_author?: string;
    book_rating?: number;
    cover_url?: string;
    read_at?: string;
};

type Props = {
    item: BookCardItem;
    linkedLabel?: string;
    onPress?: () => void;
};

export function BookCard({ item, linkedLabel, onPress }: Readonly<Props>) {
    const authorLabel = item.book_author ? `, ${item.book_author}` : "";
    const starSuffix = item.book_rating && item.book_rating > 1 ? "s" : "";
    const ratingLabel = item.book_rating
        ? `, ${item.book_rating} étoile${starSuffix} sur 5`
        : "";
    const dateLabel = item.read_at
        ? `, lu le ${formatNumericDate(item.read_at)}`
        : "";
    const linkedLabelText = linkedLabel ? `, associée à ${linkedLabel}` : "";
    const a11yLabel = `${item.book_title}${authorLabel}${ratingLabel}${dateLabel}${linkedLabelText}`;

    const Container = onPress ? TouchableOpacity : View;

    return (
        <Container
            style={[paperStyles.card, styles.card]}
            onPress={onPress}
            activeOpacity={onPress ? 0.8 : undefined}
            accessibilityRole={onPress ? "button" : undefined}
            accessibilityLabel={a11yLabel}
        >
            <BookPhoto
                coverUrl={item.cover_url}
                width={COVER_AREA.width}
                height={COVER_AREA.height}
            />

            <View style={styles.left}>
                <Text style={styles.title} numberOfLines={3}>
                    {item.book_title}
                </Text>
                {item.book_author ? (
                    <Text style={styles.author}>{item.book_author}</Text>
                ) : null}
                {linkedLabel ? (
                    <Text style={styles.linked} numberOfLines={2}>
                        📌 {linkedLabel}
                    </Text>
                ) : null}
            </View>

            <View style={styles.right}>
                <Hearts rating={item.book_rating} />
                {item.read_at ? (
                    <Text style={styles.date}>
                        {formatNumericDate(item.read_at)}
                    </Text>
                ) : null}
            </View>
        </Container>
    );
}

const COVER_AREA = { width: 70, height: 98 };

const styles = StyleSheet.create({
    card: {
        paddingVertical: Spacing.xs,
        paddingHorizontal: Spacing.sm,
        marginBottom: Spacing.sm,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: Spacing.sm,
    },
    left: {
        flex: 1,
        gap: 2,
    },
    title: {
        fontSize: FontSize.bodySm,
        fontWeight: FontWeight.medium,
        letterSpacing: -0.18,
    },
    author: {
        fontSize: FontSize.caption,
        color: Colors.inkSubtle,
    },
    linked: {
        fontSize: FontSize.caption,
        color: Colors.inkFaint,
        paddingTop: Spacing.micro,
    },
    right: {
        alignItems: "center",
        gap: 4,
    },
    date: {
        fontSize: FontSize.caption,
        color: Colors.inkSubtle,
    },
});
