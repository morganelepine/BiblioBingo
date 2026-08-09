import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import {
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import {
    BorderRadius,
    CardTypeBlock,
    Colors,
    FontFamily,
    FontSize,
    FontWeight,
    Spacing,
} from "../../../constants/theme";
import { describeGrantReason } from "../../../lib/cardGrantReason";
import { CardType, UserCard } from "../../../types";
import { CardIcon } from "../../ui/CardIcon";
import { CardInfoModal } from "../../ui/CardInfoModal";

type CardTypeSectionProps = {
    cardType: CardType;
    /** Every card of this type the user owns, available and used alike */
    cards: UserCard[];
    onPlay?: () => void;
    onViewUsed?: (card: UserCard) => void;
};

const EARN_MORE_HINT =
    "Remplis des cases de ton bingo pour gagner de nouvelles cartes !";

type CardSlotProps = {
    card: UserCard;
    cardType: CardType;
    onPlay?: () => void;
    onViewUsed?: (card: UserCard) => void;
};

function CardSlot({
    card,
    cardType,
    onPlay,
    onViewUsed,
}: Readonly<CardSlotProps>) {
    const isAvailable = card.status === "available";
    const isViewable = !isAvailable && !!onViewUsed;
    const grantLabel = describeGrantReason(card.granted_reason);

    let onPress: (() => void) | undefined;
    if (isAvailable) onPress = onPlay;
    else if (isViewable) onPress = () => onViewUsed?.(card);

    let accessibilityLabel = `Carte "${cardType.label}"`;
    if (isAvailable) {
        accessibilityLabel += " disponible. Touche pour la jouer.";
    } else if (isViewable) {
        accessibilityLabel += " déjà utilisée. Touche pour revoir les détails.";
    }

    return (
        <TouchableOpacity
            style={styles.slotColumn}
            onPress={onPress}
            disabled={!onPress}
            accessibilityRole={onPress ? "button" : undefined}
            accessibilityLabel={accessibilityLabel}
        >
            <View
                style={[
                    styles.slot,
                    isAvailable && {
                        borderColor:
                            CardTypeBlock[cardType.code] ?? Colors.hairline,
                    },
                    !isAvailable && styles.slotUsed,
                ]}
            >
                <CardIcon cardType={cardType} size={72} />
                <Text style={styles.grantLabel} numberOfLines={3}>
                    {grantLabel}
                </Text>
            </View>
        </TouchableOpacity>
    );
}

function ComingSoonPreview({ cardType }: Readonly<{ cardType: CardType }>) {
    return (
        <View
            style={styles.comingSoonWrap}
            accessible
            accessibilityLabel={`Carte "${cardType.label}" bientôt disponible`}
        >
            <View style={styles.comingSoonBadge}>
                <Text style={styles.comingSoonBadgeText}>
                    Bientôt disponible
                </Text>
            </View>
        </View>
    );
}

type CardTypeSectionBodyProps = {
    cardType: CardType;
    cards: UserCard[];
    orderedCards: UserCard[];
    onPlay?: () => void;
    onViewUsed?: (card: UserCard) => void;
};

function CardTypeSectionBody({
    cardType,
    cards,
    orderedCards,
    onPlay,
    onViewUsed,
}: Readonly<CardTypeSectionBodyProps>) {
    if (cardType.coming_soon) {
        return <ComingSoonPreview cardType={cardType} />;
    }

    if (cards.length === 0) {
        return <Text style={styles.emptyHint}>{EARN_MORE_HINT}</Text>;
    }

    return (
        <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.slotScroll}
            contentContainerStyle={styles.slotRow}
        >
            {orderedCards.map((card) => (
                <CardSlot
                    key={card.id}
                    card={card}
                    cardType={cardType}
                    onPlay={onPlay}
                    onViewUsed={onViewUsed}
                />
            ))}
        </ScrollView>
    );
}

export function CardTypeSection({
    cardType,
    cards,
    onPlay,
    onViewUsed,
}: Readonly<CardTypeSectionProps>) {
    const [showInfo, setShowInfo] = useState(false);
    const availableCount = cards.filter(
        (card) => card.status === "available",
    ).length;
    // Available cards first, used ones trailing
    const orderedCards = [...cards].sort((a, b) => {
        if (a.status === b.status) return 0;
        return a.status === "available" ? -1 : 1;
    });

    return (
        <View
            accessibilityLabel={cardType.label}
            style={[
                styles.section,
                cardType.coming_soon && { backgroundColor: Colors.surfaceSoft },
            ]}
        >
            <View style={styles.titleRow}>
                <Text style={styles.title}>{cardType.label}</Text>
                <TouchableOpacity
                    onPress={() => setShowInfo(true)}
                    hitSlop={8}
                    accessibilityRole="button"
                    accessibilityLabel={`En savoir plus sur ${cardType.label} : ${cardType.description}`}
                >
                    <Ionicons
                        name="information-circle-outline"
                        size={20}
                        color={Colors.inkFaint}
                    />
                </TouchableOpacity>
            </View>

            <CardTypeSectionBody
                cardType={cardType}
                cards={cards}
                orderedCards={orderedCards}
                onPlay={onPlay}
                onViewUsed={onViewUsed}
            />

            <CardInfoModal
                cardType={showInfo ? cardType : null}
                count={availableCount}
                onClose={() => setShowInfo(false)}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    section: {
        borderRadius: BorderRadius.md,
        paddingVertical: Spacing.sm,
        paddingHorizontal: Spacing.md,
        marginBottom: Spacing.md,
        borderWidth: 1,
        borderColor: Colors.hairline,
    },
    titleRow: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: Spacing.xs,
        marginBottom: Spacing.sm,
    },
    title: {
        fontFamily: FontFamily.mono,
        fontSize: FontSize.bodyXs,
        fontWeight: FontWeight.semibold,
        color: Colors.ink,
        textTransform: "uppercase",
    },
    slotScroll: {
        marginHorizontal: -Spacing.md,
    },
    slotRow: {
        flexDirection: "row",
        gap: Spacing.sm,
        paddingHorizontal: Spacing.md,
    },
    slotColumn: {
        alignItems: "center",
        gap: Spacing.xxs,
        width: 78,
    },
    slot: {
        flex: 1,
        alignItems: "center",
        borderWidth: 1,
        borderColor: Colors.hairline,
        borderRadius: BorderRadius.md,
        paddingVertical: Spacing.xs,
    },
    slotUsed: {
        opacity: 0.5,
    },
    grantLabel: {
        fontFamily: FontFamily.mono,
        fontSize: 10,
        color: Colors.inkFaint,
        textAlign: "center",
    },
    usedBadge: {
        position: "absolute",
        top: Spacing.xxs,
        right: Spacing.xxs,
        backgroundColor: Colors.blockNavy,
        borderRadius: BorderRadius.pill,
        padding: 2,
    },
    emptyHint: {
        fontSize: FontSize.bodyXs,
        color: Colors.inkFaint,
    },
    comingSoonWrap: {
        height: 36,
        alignItems: "center",
        justifyContent: "center",
    },
    comingSoonBadge: {
        backgroundColor: Colors.blockYellow,
        borderRadius: BorderRadius.pill,
        paddingHorizontal: Spacing.md,
        paddingVertical: Spacing.xxs,
    },
    comingSoonBadgeText: {
        fontFamily: FontFamily.mono,
        fontSize: FontSize.caption,
        color: Colors.primary,
        letterSpacing: 0.6,
        textTransform: "uppercase",
    },
});
