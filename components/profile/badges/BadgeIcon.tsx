import { BADGE_IMAGES } from "../../../lib/badgeImages";
import { Badge } from "../../../types";
import { ArtworkIcon } from "../../ui/ArtworkIcon";

// Renders a badge's artwork, falling back to its `icon` emoji
export function BadgeIcon({
    badge,
    size,
}: Readonly<{ badge: Badge; size: number }>) {
    return (
        <ArtworkIcon
            images={BADGE_IMAGES}
            code={badge.code}
            icon={badge.icon}
            fallbackIcon="🏅"
            size={size}
        />
    );
}
