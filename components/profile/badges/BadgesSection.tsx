import { useState } from "react";
import {
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
    ActivityIndicator,
} from "react-native";
import { Colors, FontFamily, Spacing } from "../../../constants/theme";
import { useAllBadgesQuery } from "../../../hooks/profile/useBadges";
import { Badge, UserBadge } from "../../../types";
import { BadgeDetailModal } from "./BadgeDetailModal";
import { BadgeIcon } from "./BadgeIcon";

type Selection = { badge: Badge; earnedAt: string | null };

export function BadgesSection({
    earnedBadges,
}: Readonly<{ earnedBadges: UserBadge[] | undefined }>) {
    const { data: allBadges } = useAllBadgesQuery();
    const [selected, setSelected] = useState<Selection | null>(null);

    const earnedAtByBadgeId = new Map(
        (earnedBadges ?? []).map((ub) => [ub.badge.id, ub.earned_at]),
    );

    if (!allBadges) {
        return <ActivityIndicator color={Colors.primary} />;
    }

    return (
        <View style={styles.grid} accessibilityLabel="Badges">
            {allBadges.map((badge) => {
                const earnedAt = earnedAtByBadgeId.get(badge.id) ?? null;
                return (
                    <TouchableOpacity
                        key={badge.id}
                        style={[styles.badge, !earnedAt && styles.badgeLocked]}
                        onPress={() => setSelected({ badge, earnedAt })}
                        accessibilityRole="button"
                        accessibilityLabel={`${badge.label} : ${badge.description}${earnedAt ? "" : " (pas encore obtenu)"}`}
                    >
                        <BadgeIcon badge={badge} size={40} />
                        <Text
                            style={[
                                styles.badgeLabel,
                                earnedAt && styles.badgeLabelUnlocked,
                            ]}
                            numberOfLines={2}
                        >
                            {badge.label}
                        </Text>
                    </TouchableOpacity>
                );
            })}
            <BadgeDetailModal
                badge={selected?.badge ?? null}
                earnedAt={selected?.earnedAt ?? null}
                onClose={() => setSelected(null)}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    grid: {
        flexDirection: "row",
        flexWrap: "wrap",
        justifyContent: "center",
        gap: Spacing.md,
    },
    badge: {
        width: "30%",
        alignItems: "center",
        paddingHorizontal: Spacing.xs,
        paddingVertical: Spacing.xxs,
        gap: Spacing.micro,
    },
    badgeLocked: {
        opacity: 0.2,
    },
    badgeLabel: {
        fontFamily: FontFamily.mono,
        fontSize: 10,
        color: Colors.ink,
        textAlign: "center",
        letterSpacing: -0.4,
    },
    badgeLabelUnlocked: {
        // color: Colors.textOrange,
    },
});
