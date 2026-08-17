import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import {
    BorderRadius,
    Colors,
    FontFamily,
    FontSize,
    FontWeight,
    Spacing,
} from "../../constants/theme";
import { PublicProfile } from "../../types";

export type SearchResultStatus =
    | "none"
    | "pending_sent"
    | "pending_received"
    | "friends";

const STATUS_LABEL: Record<Exclude<SearchResultStatus, "none">, string> = {
    pending_sent: "Demande envoyée",
    pending_received: "Demande reçue",
    friends: "Dans ma commu",
};

type Props = {
    profile: PublicProfile;
    status: SearchResultStatus;
    onAdd: () => void;
};

export function SearchResultRow({ profile, status, onAdd }: Readonly<Props>) {
    return (
        <View style={styles.row}>
            <Text style={styles.username}>@{profile.username}</Text>
            {status === "none" ? (
                <TouchableOpacity
                    style={styles.button}
                    onPress={onAdd}
                    accessibilityRole="button"
                    accessibilityLabel={`Envoyer une demande d'ami·e à @${profile.username}`}
                >
                    <Text style={styles.buttonText}>Ajouter</Text>
                </TouchableOpacity>
            ) : (
                <Text style={styles.statusText}>{STATUS_LABEL[status]}</Text>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    row: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        backgroundColor: Colors.blockOrange,
        borderRadius: BorderRadius.md,
        padding: Spacing.md,
        marginBottom: Spacing.xs,
    },
    username: {
        fontSize: FontSize.bodySm,
        fontWeight: FontWeight.semibold,
        color: Colors.ink,
    },
    button: {
        backgroundColor: Colors.ink,
        borderRadius: BorderRadius.pill,
        paddingVertical: Spacing.xxs,
        paddingHorizontal: Spacing.sm,
    },
    buttonText: {
        fontFamily: FontFamily.mono,
        fontSize: FontSize.caption,
        color: Colors.onPrimary,
        textTransform: "uppercase",
        letterSpacing: 0.4,
    },
    statusText: {
        fontFamily: FontFamily.mono,
        fontSize: FontSize.caption,
        color: Colors.inkFaint,
        textTransform: "uppercase",
        letterSpacing: 0.4,
    },
});
