import { useState } from "react";
import {
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
    ActivityIndicator,
} from "react-native";
import { Colors, FontFamily, FontSize, Spacing } from "../../constants/theme";
import { useAllBadgesQuery } from "../../hooks/useBadges";
import { Badge, UserBadge } from "../../types";
import { BadgeDetailModal } from "./BadgeDetailModal";
import { BadgeIcon } from "./BadgeIcon";
import { SectionCard } from "./sections/SectionCard";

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
        <SectionCard accessibilityLabel="Badges">
            <View style={styles.grid}>
                {allBadges.map((badge) => {
                    const earnedAt = earnedAtByBadgeId.get(badge.id) ?? null;
                    return (
                        <TouchableOpacity
                            key={badge.id}
                            style={[
                                styles.badge,
                                !earnedAt && styles.badgeLocked,
                            ]}
                            onPress={() => setSelected({ badge, earnedAt })}
                            accessibilityRole="button"
                            accessibilityLabel={`${badge.label} : ${badge.description}${earnedAt ? "" : " (pas encore obtenu)"}`}
                        >
                            <BadgeIcon badge={badge} size={50} />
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
            </View>
            <BadgeDetailModal
                badge={selected?.badge ?? null}
                earnedAt={selected?.earnedAt ?? null}
                onClose={() => setSelected(null)}
            />
        </SectionCard>
    );
}

const styles = StyleSheet.create({
    grid: {
        flexDirection: "row",
        flexWrap: "wrap",
        justifyContent: "center",
    },
    badge: {
        width: "33%",
        alignItems: "center",
        padding: Spacing.xs,
        gap: Spacing.micro,
        marginVertical: Spacing.micro,
    },
    badgeLocked: {
        opacity: 0.2,
    },
    badgeLabel: {
        fontFamily: FontFamily.mono,
        fontSize: FontSize.caption,
        color: Colors.ink,
        textAlign: "center",
        letterSpacing: -0.4,
    },
    badgeLabelUnlocked: {
        // color: Colors.textOrange,
    },
});
