import { useState } from "react";
import { ActivityIndicator } from "react-native";
import { CardTypeSection } from "./CardTypeSection";
import { Colors } from "../../../constants/theme";
import {
    useAllCardTypesQuery,
    useCardsQuery,
} from "../../../hooks/profile/useCards";
import { isPlayable, PlayCardModals } from "./PlayCardModals";
import { UsedCardModal } from "./UsedCardModal";
import { UserCard } from "../../../types";

export function CardsSection() {
    const { data: cardTypes, isLoading: isLoadingTypes } =
        useAllCardTypesQuery();
    const { data: cards, isLoading: isLoadingCards } = useCardsQuery();
    const [playedCode, setPlayedCode] = useState<string | null>(null);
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

    return (
        <>
            {(cardTypes ?? []).map((cardType) => (
                <CardTypeSection
                    key={cardType.id}
                    cardType={cardType}
                    cards={cardsByCode.get(cardType.code) ?? []}
                    onPlay={
                        isPlayable(cardType.code)
                            ? () => setPlayedCode(cardType.code)
                            : undefined
                    }
                    onViewUsed={
                        cardType.coming_soon ? undefined : setViewedCard
                    }
                />
            ))}

            <PlayCardModals
                code={playedCode}
                onClose={() => setPlayedCode(null)}
            />
            <UsedCardModal
                card={viewedCard}
                onClose={() => setViewedCard(null)}
            />
        </>
    );
}
