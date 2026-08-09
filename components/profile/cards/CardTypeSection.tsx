import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import {
    BorderRadius,
    CardTypeBlock,
    Colors,
    FontFamily,
    FontSize,
    FontWeight,
    Spacing,
} from "../../../constants/theme";
import { CardType } from "../../../types";
import { CardIcon } from "../../ui/CardIcon";
import { CardInfoModal } from "../../ui/CardInfoModal";
import { SectionCard } from "../sections/SectionCard";

type CardTypeSectionProps = {
    cardType: CardType;
    availableCount: number;
    onPlay?: () => void;
};

const DISPLAY_SLOTS = 4;

export function CardTypeSection({
    cardType,
    availableCount,
    onPlay,
}: Readonly<CardTypeSectionProps>) {
    const [showInfo, setShowInfo] = useState(false);

    return (
        <SectionCard accessibilityLabel={cardType.label}>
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

            <View style={styles.slotRow}>
                {Array.from({ length: DISPLAY_SLOTS }, (_, index) => {
                    const acquired = index < availableCount;
                    const isPlayable = acquired && !!onPlay;
                    return (
                        <TouchableOpacity
                            key={index}
                            style={[
                                styles.slot,
                                acquired && {
                                    borderColor:
                                        CardTypeBlock[cardType.code] ??
                                        Colors.hairline,
                                },
                                !acquired && styles.slotLocked,
                            ]}
                            onPress={isPlayable ? onPlay : undefined}
                            disabled={!isPlayable}
                            accessibilityRole={
                                isPlayable ? "button" : undefined
                            }
                            accessibilityLabel={
                                acquired
                                    ? `${cardType.label} disponible${isPlayable ? ". Touche pour la jouer" : ""}`
                                    : `${cardType.label} pas encore acquise`
                            }
                        >
                            <CardIcon cardType={cardType} size={56} />
                        </TouchableOpacity>
                    );
                })}
            </View>

            <CardInfoModal
                cardType={showInfo ? cardType : null}
                count={availableCount}
                onClose={() => setShowInfo(false)}
            />
        </SectionCard>
    );
}

const styles = StyleSheet.create({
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
    slotRow: {
        flexDirection: "row",
        gap: Spacing.sm,
    },
    slot: {
        flex: 1,
        aspectRatio: 1,
        alignItems: "center",
        justifyContent: "center",
        borderWidth: 1,
        borderColor: Colors.hairline,
        borderRadius: BorderRadius.md,
    },
    slotLocked: {
        opacity: 0.25,
        borderWidth: 0,
    },
});
