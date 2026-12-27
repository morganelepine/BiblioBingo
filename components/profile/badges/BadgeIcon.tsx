import { Colors } from "../../../constants/theme";
import { getBadgeImages } from "../../../lib/badgeImages";
import { useSeason } from "../../../lib/season";
import { Badge } from "../../../types";
import { ArtworkIcon } from "../../ui/ArtworkIcon";

// Renders a badge's artwork, falling back to its `icon` emoji
export function BadgeIcon({
    badge,
    size,
}: Readonly<{ badge: Badge; size: number }>) {
    const season = useSeason();

    return (
        <ArtworkIcon
            images={getBadgeImages(season)}
            code={badge.code}
            icon={badge.icon}
            fallbackIcon="🏅"
            size={size}
            tintColor={Colors.ink}
        />
    );
}
