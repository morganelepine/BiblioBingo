import { useState } from "react";
import {
    ScrollView,
    StyleSheet,
    TouchableOpacity,
    useWindowDimensions,
    View,
} from "react-native";
import {
    BorderRadius,
    Colors,
    FontFamily,
    FontSize,
    FontWeight,
    Spacing,
} from "../../../constants/theme";
import type { AvailableCard } from "../../../hooks/profile/useCards";
import { fanSlot, fittingStep } from "../../../lib/fan";
import { CardType } from "../../../types";
import { ModalSheet } from "../../ui/ModalSheet";
import { PlayingCard, playingCardHeight } from "../../ui/PlayingCard";
import { SubmitButton } from "../../ui/SubmitButton";
import { Text } from "../../ui/Text";
import { isPlayable } from "./PlayCardModals";

const CARD_WIDTH = 106;
const CARD = { width: CARD_WIDTH, height: playingCardHeight(CARD_WIDTH) };
const MAX_STEP = 55;
const ANGLE = 8;
const LIFT = 36;

type Props = {
    visible: boolean;
    cards: AvailableCard[];
    onPlay: (code: string) => void;
    onClose: () => void;
};

/** The hand of cards, opened to read and play them. */
export function CardHandModal({
    visible,
    cards,
    onPlay,
    onClose,
}: Readonly<Props>) {
    const { width } = useWindowDimensions();
    const [selectedCode, setSelectedCode] = useState<string | null>(null);
    // The rightmost card, on top of the others, until one is picked.
    // Also once the last card of the picked type is played, as it leaves the hand.
    const selected =
        cards.find(({ cardType }) => cardType.code === selectedCode) ??
        cards.at(-1);

    if (!selected) return null;

    const fan = {
        step: fittingStep(cards.length, width - 2 * Spacing.md, CARD, {
            angle: ANGLE,
            maxStep: MAX_STEP,
        }),
        angle: ANGLE,
        drop: 7,
    };
    const { cardType } = selected;

    return (
        <ModalSheet
            visible={visible}
            onClose={onClose}
            footer={
                isPlayable(cardType.code) && (
                    <SubmitButton
                        label="Jouer cette carte"
                        accessibilityLabel={`Jouer la carte ${cardType.label}`}
                        onPress={() => onPlay(cardType.code)}
                        pending={false}
                    />
                )
            }
        >
            <ScrollView contentContainerStyle={styles.content}>
                <Text style={styles.title} accessibilityRole="header">
                    Mes cartes
                </Text>

                <View style={styles.fan}>
                    {cards.map((card, index) => (
                        <HandCard
                            key={card.cardType.code}
                            card={card}
                            slot={fanSlot(index, cards.length, fan)}
                            selected={card === selected}
                            onPress={() => setSelectedCode(card.cardType.code)}
                        />
                    ))}
                </View>

                {/* All of them, on top of each other: the tallest sets the
                    height, so the cards don't move from one to the next. */}
                <View style={styles.texts}>
                    {cards.map((card) => (
                        <CardText
                            key={card.cardType.code}
                            cardType={card.cardType}
                            visible={card === selected}
                        />
                    ))}
                </View>
            </ScrollView>
        </ModalSheet>
    );
}

function CardText({
    cardType,
    visible,
}: Readonly<{ cardType: CardType; visible: boolean }>) {
    return (
        <View
            style={[styles.text, !visible && styles.textHidden]}
            accessibilityElementsHidden={!visible}
            importantForAccessibility={visible ? "yes" : "no-hide-descendants"}
            aria-hidden={!visible}
        >
            <Text style={styles.name}>{cardType.label}</Text>
            <Text style={styles.description}>{cardType.description}</Text>
        </View>
    );
}

type HandCardProps = {
    card: AvailableCard;
    slot: ReturnType<typeof fanSlot>;
    selected: boolean;
    onPress: () => void;
};

function HandCard({
    card: { cardType, count },
    slot,
    selected,
    onPress,
}: Readonly<HandCardProps>) {
    return (
        <TouchableOpacity
            style={[
                styles.card,
                selected && styles.cardSelected,
                {
                    transform: [
                        { translateX: slot.x },
                        { translateY: selected ? 0 : LIFT + slot.y },
                        {
                            rotate: `${selected ? slot.rotation / 3 : slot.rotation}deg`,
                        },
                    ],
                },
            ]}
            onPress={onPress}
            activeOpacity={0.9}
            accessibilityRole="button"
            accessibilityLabel={`Carte ${cardType.label}, ${count} à jouer`}
            accessibilityState={{ selected }}
        >
            <PlayingCard
                cardType={cardType}
                width={CARD_WIDTH}
                selected={selected}
            />
            {selected && (
                <View style={styles.badge}>
                    <Text style={styles.badgeText}>×{count}</Text>
                </View>
            )}
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    content: { paddingBottom: Spacing.lg },
    title: {
        fontSize: FontSize.bodyLg,
        fontFamily: FontFamily.heading,
        color: Colors.ink,
        textAlign: "center",
    },
    fan: {
        // Room for the lowest cards of a full hand, once tilted.
        height: CARD.height + LIFT + Spacing.xxl,
        marginTop: Spacing.lg,
        alignItems: "center",
    },
    card: { position: "absolute", top: 0 },
    cardSelected: { zIndex: 1 },
    badge: {
        position: "absolute",
        top: -10,
        right: -10,
        minWidth: 28,
        borderRadius: BorderRadius.pill,
        backgroundColor: Colors.primary,
        paddingHorizontal: Spacing.xxs,
        paddingVertical: Spacing.micro,
    },
    badgeText: {
        fontSize: FontSize.caption,
        fontWeight: FontWeight.bold,
        color: Colors.onPrimary,
        textAlign: "center",
    },
    texts: { flexDirection: "row", paddingHorizontal: Spacing.lg },
    text: {
        width: "100%",
        flexShrink: 0,
        marginRight: "-100%",
        gap: Spacing.xs,
    },
    textHidden: { opacity: 0 },
    name: {
        fontSize: FontSize.body,
        fontFamily: FontFamily.heading,
        color: Colors.ink,
        textAlign: "center",
    },
    description: {
        fontSize: FontSize.bodySm,
        color: Colors.inkSecondary,
        textAlign: "center",
    },
});
