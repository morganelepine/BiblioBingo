import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Image } from "expo-image";
import { Hearts } from "../ui/Hearts";
import {
    BorderRadius,
    Colors,
    FontFamily,
    FontSize,
    FontWeight,
    Spacing,
} from "../../constants/theme";

function formatReadAt(iso: string): string {
    return new Date(iso).toLocaleDateString("fr-FR");
}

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
    const coverUrl = item.cover_url;
    const authorLabel = item.book_author ? `, ${item.book_author}` : "";
    const starSuffix = item.book_rating && item.book_rating > 1 ? "s" : "";
    const ratingLabel = item.book_rating
        ? `, ${item.book_rating} étoile${starSuffix} sur 5`
        : "";
    const dateLabel = item.read_at
        ? `, lu le ${formatReadAt(item.read_at)}`
        : "";
    const linkedLabelText = linkedLabel ? `, associée à ${linkedLabel}` : "";
    const a11yLabel = `${item.book_title}${authorLabel}${ratingLabel}${dateLabel}${linkedLabelText}`;

    const Container = onPress ? TouchableOpacity : View;

    return (
        <Container
            style={styles.card}
            onPress={onPress}
            activeOpacity={onPress ? 0.8 : undefined}
            accessibilityRole={onPress ? "button" : undefined}
            accessibilityLabel={a11yLabel}
        >
            {coverUrl ? (
                <Image
                    source={{ uri: coverUrl }}
                    style={styles.cover}
                    contentFit="cover"
                    cachePolicy="memory-disk"
                    accessible={false}
                />
            ) : (
                <View style={styles.coverPlaceholder} />
            )}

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
                        {formatReadAt(item.read_at)}
                    </Text>
                ) : null}
            </View>
        </Container>
    );
}

const COVER_W = 56;
const COVER_H = 86;

const styles = StyleSheet.create({
    card: {
        borderRadius: BorderRadius.md,
        borderWidth: 1,
        borderColor: Colors.hairline,
        padding: Spacing.xs,
        marginBottom: Spacing.sm,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: Spacing.sm,
    },
    cover: {
        width: COVER_W,
        height: COVER_H,
        borderRadius: 3,
        backgroundColor: Colors.hairline,
    },
    coverPlaceholder: {
        width: COVER_W,
        height: COVER_H,
        borderRadius: 3,
        backgroundColor: Colors.hairline,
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
        fontFamily: FontFamily.mono,
        fontSize: FontSize.caption,
        color: Colors.inkSubtle,
    },
    linked: {
        fontFamily: FontFamily.mono,
        fontSize: FontSize.caption,
        color: Colors.inkFaint,
        paddingTop: Spacing.micro,
    },
    right: {
        alignItems: "center",
        gap: 4,
    },
    date: {
        fontFamily: FontFamily.mono,
        fontSize: FontSize.caption,
        color: Colors.inkSubtle,
    },
});
