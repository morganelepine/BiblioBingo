import { StyleSheet, Text, View } from "react-native";
import {
    BorderRadius,
    Colors,
    FontFamily,
    FontSize,
    FontWeight,
    Spacing,
} from "../../constants/theme";
import { Badge } from "../../types";
import { CenteredModal } from "../ui/CenteredModal";

type Props = {
    badge: Badge | null;
    earnedAt: string | null;
    onClose: () => void;
};

export function BadgeDetailModal({
    badge,
    earnedAt,
    onClose,
}: Readonly<Props>) {
    return (
        <CenteredModal
            visible={badge !== null}
            onClose={onClose}
            inset={Spacing.xxl}
        >
            <View style={styles.card}>
                <Text style={styles.icon}>{badge?.icon ?? "🏅"}</Text>
                <Text style={styles.title}>{badge?.label}</Text>
                <Text style={styles.description}>{badge?.description}</Text>
                <Text style={styles.date}>
                    {earnedAt
                        ? `Obtenu le ${new Date(earnedAt).toLocaleDateString(
                              "fr-FR",
                              {
                                  day: "numeric",
                                  month: "long",
                                  year: "numeric",
                              },
                          )}`
                        : "Pas encore obtenu"}
                </Text>
            </View>
        </CenteredModal>
    );
}

const styles = StyleSheet.create({
    card: {
        backgroundColor: Colors.canvas,
        borderRadius: BorderRadius.lg,
        padding: Spacing.lg,
        minWidth: "100%",
        gap: Spacing.sm,
        alignItems: "center",
    },
    icon: {
        fontSize: 40,
    },
    title: {
        textAlign: "center",
        fontSize: FontSize.body,
        fontWeight: FontWeight.bold,
        color: Colors.ink,
    },
    description: {
        textAlign: "center",
        fontSize: FontSize.bodySm,
        color: Colors.inkSecondary,
    },
    date: {
        fontFamily: FontFamily.mono,
        fontSize: FontSize.caption,
        color: Colors.inkFaint,
        marginTop: Spacing.xs,
        letterSpacing: 0.3,
    },
});
