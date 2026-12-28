import { StyleSheet, View } from "react-native";
import {
    BorderRadius,
    CardTypeFill,
    Colors,
    Shadow,
    Spacing,
} from "../../constants/theme";
import { CardType } from "../../types";
import { CardIcon } from "./CardIcon";

const CARD_RATIO = 1.4;
const ICON_RATIO = 0.75;

type Props = {
    cardType: Pick<CardType, "code" | "icon">;
    width: number;
    selected?: boolean;
};

export const playingCardHeight = (width: number) => width * CARD_RATIO;

/** A card type drawn as a playing card. Decorative. */
export function PlayingCard({
    cardType,
    width,
    selected = false,
}: Readonly<Props>) {
    return (
        <View
            style={[
                styles.card,
                { width, height: playingCardHeight(width) },
                selected && styles.selected,
            ]}
        >
            <View
                style={[
                    styles.face,
                    {
                        backgroundColor:
                            CardTypeFill[cardType.code] ?? Colors.blockLavender,
                    },
                ]}
            >
                <CardIcon
                    cardType={cardType}
                    size={width * ICON_RATIO}
                    tintColor={Colors.ink}
                />
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    card: {
        backgroundColor: Colors.canvas,
        borderRadius: BorderRadius.sm,
        borderWidth: 2,
        borderColor: Colors.canvas,
        boxShadow: Shadow.paper,
        padding: Spacing.micro,
    },
    selected: { borderColor: Colors.ink },
    face: {
        flex: 1,
        borderRadius: BorderRadius.xs,
        alignItems: "center",
        justifyContent: "center",
        overflow: "hidden",
    },
});
