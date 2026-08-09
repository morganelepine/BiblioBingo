import { useState } from "react";
import { ActivityIndicator } from "react-native";
import { CardTypeSection } from "./CardTypeSection";
import { Colors } from "../../../constants/theme";
import {
    useAllCardTypesQuery,
    useCardsQuery,
} from "../../../hooks/profile/useCards";
import { PlayJokerModal } from "./PlayJokerModal";

/** Profile "Cartes" tab: one section per card type in the catalogue
 * (Joker, Recommandations, Grilles thématiques),
 * each showing up to DISPLAY_SLOTS copies,
 * greyed out for the ones the user hasn't acquired yet */
export function CardsSection() {
    const { data: cardTypes, isLoading: isLoadingTypes } =
        useAllCardTypesQuery();
    const { data: cards, isLoading: isLoadingCards } = useCardsQuery();
    const [showPlayJoker, setShowPlayJoker] = useState(false);

    if (isLoadingTypes || isLoadingCards) {
        return <ActivityIndicator color={Colors.primary} />;
    }

    const availableCountByCode = new Map<string, number>();
    for (const card of cards ?? []) {
        if (card.status !== "available") continue;
        availableCountByCode.set(
            card.card_type.code,
            (availableCountByCode.get(card.card_type.code) ?? 0) + 1,
        );
    }

    return (
        <>
            {(cardTypes ?? []).map((cardType) => (
                <CardTypeSection
                    key={cardType.id}
                    cardType={cardType}
                    availableCount={
                        availableCountByCode.get(cardType.code) ?? 0
                    }
                    // @TODO Only the Joker is playable today
                    // use_joker_card is the only spend RPC wired up,
                    // so Recommandations and Grilles thématiques show their slots
                    // but stay inert until they get their own.
                    onPlay={
                        cardType.code === "joker"
                            ? () => setShowPlayJoker(true)
                            : undefined
                    }
                />
            ))}

            <PlayJokerModal
                visible={showPlayJoker}
                onClose={() => setShowPlayJoker(false)}
            />
        </>
    );
}
