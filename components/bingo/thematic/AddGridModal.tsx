import { useState } from "react";
import { ActivityIndicator, Alert, ScrollView, View } from "react-native";
import {
    useAddThematicBingo,
    useBingosQuery,
    useThematicTemplates,
} from "../../../hooks/bingos/useBingos";
import {
    useAvailableGridCardCount,
    useConfirmUseGridCard,
} from "../../../hooks/profile/useCards";
import { useAuth } from "../../../hooks/useAuth";
import { Text } from "../../ui/Text";
import { Colors } from "../../../constants/theme";
import { getThematicTemplateStatus } from "../../../lib/bingo";
import { reportError } from "../../../lib/reportError";
import { getLocalToday } from "../../../lib/date";
import { ThematicTemplate } from "../../../types";
import { AuthPromptModal } from "../../ui/AuthPromptModal";
import { GRID_CARD } from "../../ui/CardIcon";
import { ModalSheet } from "../../ui/ModalSheet";
import { TemplateCard } from "./TemplateCard";
import { templateListStyles as styles } from "./templateListStyles";

type Props = {
    visible: boolean;
    onClose: () => void;
};

export function AddGridModal({ visible, onClose }: Readonly<Props>) {
    const { session } = useAuth();
    const isGuest = !session;
    const { data: templates, isLoading } = useThematicTemplates();
    const { data: bingos } = useBingosQuery();
    const addThematic = useAddThematicBingo();
    const gridCard = useConfirmUseGridCard();
    const canUnlock = useAvailableGridCardCount() > 0 && !isGuest;
    const isPending = addThematic.isPending || gridCard.isPending;
    const [showAuthPrompt, setShowAuthPrompt] = useState(false);

    const addedTemplateIds = new Set(
        (bingos ?? [])
            .filter((b) => b.kind === "thematic")
            .map((b) => b.template_id),
    );

    const today = getLocalToday();
    const all = templates ?? [];

    const validTemplates = all.filter(
        (t) =>
            getThematicTemplateStatus(t, today) === "valid" &&
            !addedTemplateIds.has(t.id),
    );
    const comingSoonTemplates = all.filter(
        (t) =>
            getThematicTemplateStatus(t, today) === "coming_soon" &&
            !addedTemplateIds.has(t.id),
    );

    function handleAdd(template: ThematicTemplate) {
        if (isGuest) {
            setShowAuthPrompt(true);
            return;
        }
        addThematic.mutate(
            { templateId: template.id },
            {
                onSuccess: onClose,
                onError: (error) => {
                    reportError("Error adding thematic bingo:", error);
                    Alert.alert("Erreur", "Impossible d'ajouter cette grille");
                },
            },
        );
    }

    return (
        <ModalSheet visible={visible} onClose={onClose}>
            <View style={styles.header}>
                <Text style={styles.heading}>Grilles thématiques</Text>
                <Text style={styles.subheading}>
                    Des défis saisonniers en complément de la grille annuelle
                </Text>
            </View>

            {isLoading ? (
                <View style={styles.loader}>
                    <ActivityIndicator color={Colors.primary} />
                </View>
            ) : (
                <ScrollView
                    style={styles.list}
                    contentContainerStyle={styles.listContent}
                    showsVerticalScrollIndicator={false}
                >
                    {validTemplates.map((template) => (
                        <TemplateCard
                            key={template.id}
                            template={template}
                            status="valid"
                            onAdd={handleAdd}
                            isPending={isPending}
                        />
                    ))}

                    {comingSoonTemplates.map((template) => (
                        <TemplateCard
                            key={template.id}
                            template={template}
                            status="coming_soon"
                            onAdd={(t) => gridCard.confirm(t, onClose)}
                            isPending={isPending}
                            showComingSoonBadge
                            unlockable={canUnlock}
                            cardToPlay={canUnlock ? GRID_CARD : undefined}
                        />
                    ))}
                </ScrollView>
            )}

            <AuthPromptModal
                visible={showAuthPrompt}
                onClose={() => setShowAuthPrompt(false)}
                message="Connecte-toi pour ajouter une grille."
            />
        </ModalSheet>
    );
}
