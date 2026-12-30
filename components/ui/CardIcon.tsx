import { CardTypeBlock, Colors } from "../../constants/theme";
import { getCardImages } from "../../lib/cardImages";
import { useSeason } from "../../lib/season";
import { CardType } from "../../types";
import { ArtworkIcon } from "./ArtworkIcon";

/** Enough to draw these cards where their card type is not loaded. */
export const JOKER_CARD = { code: "joker", icon: "🃏" };
export const GRID_CARD = { code: "grid", icon: "🔓" };
export const LATE_CARD = { code: "late", icon: "⏰" };

// Renders a card type's artwork, falling back to its `icon` emoji
export function CardIcon({
    cardType,
    size,
    tintColor = CardTypeBlock[cardType.code] ?? Colors.ink,
}: Readonly<{
    cardType: Pick<CardType, "code" | "icon">;
    size: number;
    tintColor?: string;
}>) {
    const season = useSeason();

    return (
        <ArtworkIcon
            images={getCardImages(season)}
            code={cardType.code}
            icon={cardType.icon}
            fallbackIcon="🂠"
            size={size}
            tintColor={tintColor}
        />
    );
}
