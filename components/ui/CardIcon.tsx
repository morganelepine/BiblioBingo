import { CARD_IMAGES } from "../../lib/cardImages";
import { CardType } from "../../types";
import { ArtworkIcon } from "./ArtworkIcon";

// Renders a card type's artwork, falling back to its `icon` emoji
export function CardIcon({
    cardType,
    size,
}: Readonly<{ cardType: CardType; size: number }>) {
    return (
        <ArtworkIcon
            images={CARD_IMAGES}
            code={cardType.code}
            icon={cardType.icon}
            fallbackIcon="🂠"
            size={size}
        />
    );
}
