import { ActivityIndicator, ScrollView, View } from "react-native";
import { useBingosQuery } from "../../../hooks/bingos/useBingos";
import { useConfirmUseLateCard } from "../../../hooks/profile/useCards";
import { Text } from "../../ui/Text";
import { Colors } from "../../../constants/theme";
import { isBingoExpired } from "../../../lib/date";
import { Bingo } from "../../../types";
import { ModalSheet } from "../../ui/ModalSheet";
import { TemplateCard } from "../../bingo/thematic/TemplateCard";
import { templateListStyles as styles } from "../../bingo/thematic/templateListStyles";

type Props = {
    visible: boolean;
    onClose: () => void;
    /** Back to the hand of cards, when played from there. */
    onBack?: () => void;
};

export function PlayLateCardModal({
    visible,
    onClose,
    onBack,
}: Readonly<Props>) {
    const { data: bingos, isLoading } = useBingosQuery();
    const { confirm, isPending } = useConfirmUseLateCard();

    // A grid can only be reopened once: extended_until is set for good.
    const reopenableBingos = (bingos ?? []).filter(
        (b) =>
            b.kind === "thematic" &&
            !b.extended_until &&
            isBingoExpired(b.valid_until),
    );

    return (
        <ModalSheet visible={visible} onClose={onClose} onBack={onBack}>
            <View style={styles.header}>
                <Text style={styles.subheading}>
                    {"Rouvre une grille expirée pendant 1\u00A0mois"}
                </Text>
            </View>

            <Content
                isLoading={isLoading}
                bingos={reopenableBingos}
                onReopen={(bingo) => confirm(bingo, onClose)}
                isPending={isPending}
            />
        </ModalSheet>
    );
}

function Content({
    isLoading,
    bingos,
    onReopen,
    isPending,
}: Readonly<{
    isLoading: boolean;
    bingos: Bingo[];
    onReopen: (bingo: Bingo) => void;
    isPending: boolean;
}>) {
    if (isLoading) {
        return (
            <View style={styles.loader}>
                <ActivityIndicator color={Colors.primary} />
            </View>
        );
    }

    if (bingos.length === 0) {
        return (
            <Text style={styles.emptyHint}>
                Aucune grille expirée à rouvrir.
            </Text>
        );
    }

    return (
        <ScrollView
            style={styles.list}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
        >
            {bingos.map((bingo) => (
                <TemplateCard
                    key={bingo.id}
                    template={{
                        id: bingo.template_id,
                        title: bingo.title,
                        grid_size: bingo.grid_size,
                        valid_from: bingo.valid_from ?? "",
                        valid_until: bingo.valid_until ?? "",
                    }}
                    status="expired"
                    onAdd={() => onReopen(bingo)}
                    isPending={isPending}
                    reopenable
                />
            ))}
        </ScrollView>
    );
}
