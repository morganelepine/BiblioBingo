import { useState } from "react";
import { ActivityIndicator } from "react-native";
import { CardTypeSection } from "./CardTypeSection";
import { Colors } from "../../../constants/theme";
import {
    useAllCardTypesQuery,
    useCardsQuery,
} from "../../../hooks/profile/useCards";
import { PlayGridCardModal } from "./PlayGridCardModal";
import { PlayJokerModal } from "./PlayJokerModal";
import { PlayRecoModal } from "./PlayRecoModal";
import { UsedCardModal } from "./UsedCardModal";
import { UserCard } from "../../../types";

export function CardsSection() {
    const { data: cardTypes, isLoading: isLoadingTypes } =
        useAllCardTypesQuery();
    const { data: cards, isLoading: isLoadingCards } = useCardsQuery();
    const [showPlayJoker, setShowPlayJoker] = useState(false);
    const [showPlayReco, setShowPlayReco] = useState(false);
    const [showPlayGrid, setShowPlayGrid] = useState(false);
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
        if (cardTypeCode === "grid") return () => setShowPlayGrid(true);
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
            <PlayGridCardModal
                visible={showPlayGrid}
                onClose={() => setShowPlayGrid(false)}
            />
            <UsedCardModal
                card={viewedCard}
                onClose={() => setViewedCard(null)}
            />
        </>
    );
}
