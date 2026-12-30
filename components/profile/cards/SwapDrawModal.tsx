import { useState } from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Text } from "../../ui/Text";
import {
    BorderRadius,
    Colors,
    FontSize,
    Spacing,
} from "../../../constants/theme";
import { useReduceMotion } from "../../../hooks/useReduceMotion";
import { BingoCell, SwapTheme } from "../../../types";
import { ModalSheet } from "../../ui/ModalSheet";
import { paperStyles } from "../../ui/paperStyles";
import { PillButton } from "../../ui/PillButton";
import { ThemeReel } from "./ThemeReel";

// Three lines of text, at the default text size.
const THEME_HEIGHT = 100;

type Props = {
    cell: BingoCell | null;
    /** The theme drawn first, then those the reel passes by. */
    reel: SwapTheme[] | null;
    canRedraw: boolean;
    isBusy: boolean;
    onKeep: () => void;
    onRedraw: () => void;
    onClose: () => void;
};

export function SwapDrawModal({
    cell,
    reel,
    canRedraw,
    isBusy,
    onKeep,
    onRedraw,
    onClose,
}: Readonly<Props>) {
    const { fontScale } = useWindowDimensions();
    const reduceMotion = useReduceMotion();
    const [settledReel, setSettledReel] = useState<SwapTheme[] | null>(null);

    const theme = reel?.[0];
    const height = THEME_HEIGHT * Math.max(fontScale, 1);
    // No keeping a theme before it has been seen.
    const disabled = isBusy || settledReel !== reel;

    return (
        <ModalSheet visible={reel !== null} onClose={onClose}>
            <View style={styles.content}>
                <Text style={paperStyles.title} accessibilityRole="header">
                    Ta pioche
                </Text>
                <Text style={styles.oldTheme}>
                    À la place de « {cell?.theme?.label ?? "Case"} »
                </Text>
                <Ionicons
                    name="arrow-down-outline"
                    size={26}
                    color={Colors.ink}
                    accessible={false}
                />
                <View
                    style={[styles.window, { height }]}
                    accessible
                    accessibilityLabel={theme?.label}
                    accessibilityLiveRegion="polite"
                >
                    {reel && theme && (
                        <ThemeReel
                            key={theme.id}
                            reel={reel}
                            height={height}
                            still={reduceMotion}
                            onSettled={() => setSettledReel(reel)}
                        />
                    )}
                </View>
                <View style={styles.actions}>
                    {canRedraw && (
                        <PillButton
                            label="Repiocher"
                            icon="refresh-outline"
                            variant="outline"
                            onPress={onRedraw}
                            disabled={disabled}
                            accessibilityLabel="Piocher un autre thème"
                        />
                    )}
                    <PillButton
                        label="Garder ce thème"
                        onPress={onKeep}
                        disabled={disabled}
                        accessibilityState={{ busy: isBusy }}
                    />
                </View>
                <Text style={styles.hint}>
                    Ta carte n'est utilisée que si tu gardes un thème.
                    {cell?.suggested_book_title
                        ? " L'idée de lecture épinglée sur la case restera dans ta bibliothèque."
                        : ""}
                </Text>
            </View>
        </ModalSheet>
    );
}

const styles = StyleSheet.create({
    content: {
        alignItems: "center",
        gap: Spacing.sm,
        paddingHorizontal: Spacing.lg,
        paddingBottom: Spacing.lg,
    },
    oldTheme: {
        fontSize: FontSize.bodyXs,
        color: Colors.inkMuted,
        textAlign: "center",
    },
    window: {
        alignSelf: "stretch",
        borderRadius: BorderRadius.sm,
        overflow: "hidden",
    },
    actions: {
        flexDirection: "row",
        flexWrap: "wrap",
        justifyContent: "center",
        gap: Spacing.sm,
        marginTop: Spacing.xs,
    },
    hint: {
        fontSize: FontSize.caption,
        color: Colors.inkMuted,
        textAlign: "center",
    },
});
