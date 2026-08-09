import { useState } from "react";
import { ActivityIndicator } from "react-native";
import { CardTypeSection } from "./CardTypeSection";
import { Colors } from "../../../constants/theme";
import {
    useAllCardTypesQuery,
    useCardsQuery,
} from "../../../hooks/profile/useCards";
import { PlayJokerModal } from "./PlayJokerModal";
import { PlayRecoModal } from "./PlayRecoModal";
import { UsedCardModal } from "./UsedCardModal";
import { UserCard } from "../../../types";

/** Profile "Cartes" tab: one section per card type in the catalogue
 * (Joker, Recommandations, Avant-première, Échange),
 * each showing every card the user owns of that type
 * - available : tap to play
 * - already used : tap to revisit what it was used on
 * Avant-première and Échange have no acquisition/spend logic yet
 * (cardType.coming_soon) — see CardTypeSection's placeholder for those. */
export function CardsSection() {
    const { data: cardTypes, isLoading: isLoadingTypes } =
        useAllCardTypesQuery();
    const { data: cards, isLoading: isLoadingCards } = useCardsQuery();
    const [showPlayJoker, setShowPlayJoker] = useState(false);
    const [showPlayReco, setShowPlayReco] = useState(false);
    const [viewedCard, setViewedCard] = useState<UserCard | null>(null);

    if (isLoadingTypes || isLoadingCards) {
        return <ActivityIndicator color={Colors.primary} />;
    }

    const cardsByCode = new Map<string, UserCard[]>();
    for (const card of cards ?? []) {
        const list = cardsByCode.get(card.card_type.code) ?? [];
        list.push(card);
        cardsByCode.set(card.card_type.code, list);
    }

    const getOnPlayHandler = (cardTypeCode: string) => {
        if (cardTypeCode === "joker") return () => setShowPlayJoker(true);
        if (cardTypeCode === "reco") return () => setShowPlayReco(true);
        return undefined;
    };

    return (
        <>
            {(cardTypes ?? []).map((cardType) => (
                <CardTypeSection
                    key={cardType.id}
                    cardType={cardType}
                    cards={cardsByCode.get(cardType.code) ?? []}
                    onPlay={getOnPlayHandler(cardType.code)}
                    onViewUsed={
                        cardType.coming_soon ? undefined : setViewedCard
                    }
                />
            ))}

            <PlayJokerModal
                visible={showPlayJoker}
                onClose={() => setShowPlayJoker(false)}
            />
            <PlayRecoModal
                visible={showPlayReco}
                onClose={() => setShowPlayReco(false)}
            />
            <UsedCardModal
                card={viewedCard}
                onClose={() => setViewedCard(null)}
            />
        </>
    );
}
