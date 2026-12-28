import { ActivityIndicator, ScrollView, View } from "react-native";
import {
    useBingosQuery,
    useThematicTemplates,
} from "../../../hooks/bingos/useBingos";
import { useConfirmUseGridCard } from "../../../hooks/profile/useCards";
import { Text } from "../../ui/Text";
import { Colors } from "../../../constants/theme";
import { getThematicTemplateStatus } from "../../../lib/bingo";
import { getLocalToday } from "../../../lib/date";
import { ThematicTemplate } from "../../../types";
import { ModalSheet } from "../../ui/ModalSheet";
import { TemplateCard } from "../../bingo/thematic/TemplateCard";
import { templateListStyles as styles } from "../../bingo/thematic/templateListStyles";

type Props = {
    visible: boolean;
    onClose: () => void;
    /** Back to the hand of cards, when played from there. */
    onBack?: () => void;
};

export function PlayGridCardModal({
    visible,
    onClose,
    onBack,
}: Readonly<Props>) {
    const { data: templates, isLoading } = useThematicTemplates();
    const { data: bingos } = useBingosQuery();
    const { confirm, isPending } = useConfirmUseGridCard();

    const addedTemplateIds = new Set(
        (bingos ?? [])
            .filter((b) => b.kind === "thematic")
            .map((b) => b.template_id),
    );

    const today = getLocalToday();
    const comingSoonTemplates = (templates ?? []).filter(
        (t) =>
            getThematicTemplateStatus(t, today) === "coming_soon" &&
            !addedTemplateIds.has(t.id),
    );

    function handleUnlock(template: ThematicTemplate) {
        confirm(template, onClose);
    }

    return (
        <ModalSheet visible={visible} onClose={onClose} onBack={onBack}>
            <View style={styles.header}>
                <Text style={styles.subheading}>
                    Débloque une grille à venir avant sa sortie
                </Text>
            </View>

            <Content
                isLoading={isLoading}
                comingSoonTemplates={comingSoonTemplates}
                handleUnlock={handleUnlock}
                isPending={isPending}
            />
        </ModalSheet>
    );
}

const Content = ({
    isLoading,
    comingSoonTemplates,
    handleUnlock,
    isPending,
}: {
    isLoading: boolean;
    comingSoonTemplates: ThematicTemplate[];
    handleUnlock: (template: ThematicTemplate) => void;
    isPending: boolean;
}) => {
    if (isLoading) {
        return (
            <View style={styles.loader}>
                <ActivityIndicator color={Colors.primary} />
            </View>
        );
    }

    if (!isLoading && comingSoonTemplates.length === 0) {
        return (
            <Text style={styles.emptyHint}>
                Aucune grille à venir pour le moment.
            </Text>
        );
    } else if (!isLoading) {
        return (
            <ScrollView
                style={styles.list}
                contentContainerStyle={styles.listContent}
                showsVerticalScrollIndicator={false}
            >
                {comingSoonTemplates.map((template) => (
                    <TemplateCard
                        key={template.id}
                        template={template}
                        status="coming_soon"
                        onAdd={handleUnlock}
                        isPending={isPending}
                        unlockable
                    />
                ))}
            </ScrollView>
        );
    }

    return null;
};
