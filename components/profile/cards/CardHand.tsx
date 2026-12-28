import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { StyleSheet, TouchableOpacity, View } from "react-native";
import {
    Colors,
    FontFamily,
    FontSize,
    Spacing,
} from "../../../constants/theme";
import { useAvailableCards } from "../../../hooks/profile/useCards";
import { fanSlot } from "../../../lib/fan";
import { PlayingCard, playingCardHeight } from "../../ui/PlayingCard";
import { Text } from "../../ui/Text";
import { CardHandModal } from "./CardHandModal";
import { PlayCardModals } from "./PlayCardModals";

const CARD_WIDTH = 82;
const FAN = { step: 50, angle: 10, drop: 5 };

/** The cards left to play, held in a hand that opens on press. */
export function CardHand() {
    const cards = useAvailableCards();
    const [isOpen, setIsOpen] = useState(false);
    const [playedCode, setPlayedCode] = useState<string | null>(null);
    // The windows load their own data: not before the hand is first opened.
    const [wasOpened, setWasOpened] = useState(false);

    const total = cards.reduce((sum, { count }) => sum + count, 0);

    function open() {
        setWasOpened(true);
        setIsOpen(true);
    }

    function play(code: string) {
        setIsOpen(false);
        setPlayedCode(code);
    }

    return (
        <>
            {total > 0 && (
                <TouchableOpacity
                    style={styles.hand}
                    onPress={open}
                    activeOpacity={0.8}
                    accessibilityRole="button"
                    accessibilityLabel={`Mes cartes, ${total} à jouer`}
                >
                    <View style={styles.fan}>
                        {cards.map(({ cardType }, index) => {
                            const slot = fanSlot(index, cards.length, FAN);
                            return (
                                <View
                                    key={cardType.code}
                                    style={[
                                        styles.card,
                                        {
                                            transform: [
                                                { translateX: slot.x },
                                                { translateY: slot.y },
                                                {
                                                    rotate: `${slot.rotation}deg`,
                                                },
                                            ],
                                        },
                                    ]}
                                >
                                    <PlayingCard
                                        cardType={cardType}
                                        width={CARD_WIDTH}
                                    />
                                </View>
                            );
                        })}
                    </View>
                    <View style={styles.caption}>
                        <Text style={styles.title}>Mes cartes</Text>
                        <Text style={styles.count}>{total} à jouer</Text>
                        <Ionicons
                            name="chevron-forward"
                            size={16}
                            color={Colors.ink}
                        />
                    </View>
                </TouchableOpacity>
            )}

            {wasOpened && (
                <>
                    <CardHandModal
                        visible={isOpen}
                        cards={cards}
                        onPlay={play}
                        onClose={() => setIsOpen(false)}
                    />
                    <PlayCardModals
                        code={playedCode}
                        onClose={() => setPlayedCode(null)}
                        onBack={() => {
                            setPlayedCode(null);
                            setIsOpen(true);
                        }}
                    />
                </>
            )}
        </>
    );
}

const styles = StyleSheet.create({
    hand: {
        gap: Spacing.sm,
        marginTop: Spacing.md,
        // The line runs from edge to edge, through the screen's padding.
        marginHorizontal: -Spacing.md,
        paddingBottom: Spacing.lg,
        borderBottomWidth: 1,
        borderBottomColor: Colors.hairline,
    },
    fan: {
        // Room for the outer cards, lower and tilted.
        height: playingCardHeight(CARD_WIDTH) + Spacing.lg,
        alignItems: "center",
    },
    card: { position: "absolute", top: 0 },
    caption: {
        flexDirection: "row",
        flexWrap: "wrap",
        alignItems: "center",
        justifyContent: "center",
        gap: Spacing.xs,
    },
    title: {
        fontSize: FontSize.bodySm,
        fontFamily: FontFamily.heading,
        color: Colors.ink,
    },
    count: {
        fontSize: FontSize.bodyXs,
        color: Colors.inkSubtle,
        paddingLeft: Spacing.xs,
        paddingRight: Spacing.xxs,
    },
});
