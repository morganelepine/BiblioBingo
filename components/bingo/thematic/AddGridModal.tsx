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
import {
    getThematicTemplateStatus,
    isYearLongTemplate,
} from "../../../lib/bingo";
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

    const available = all.filter(
        (t) =>
            getThematicTemplateStatus(t, today) !== "expired" &&
            !addedTemplateIds.has(t.id),
    );
    const sections = [
        {
            title: "Annuelles",
            templates: available.filter(isYearLongTemplate),
        },
        {
            title: "Ponctuelles",
            templates: available.filter((t) => !isYearLongTemplate(t)),
        },
    ].filter((section) => section.templates.length > 0);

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

    // The API sorts by start date: upcoming grids come after the current ones.
    function renderTemplate(template: ThematicTemplate) {
        if (getThematicTemplateStatus(template, today) === "valid") {
            return (
                <TemplateCard
                    key={template.id}
                    template={template}
                    status="valid"
                    onAdd={handleAdd}
                    isPending={isPending}
                />
            );
        }
        return (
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
        );
    }

    return (
        <ModalSheet visible={visible} onClose={onClose}>
            <View style={styles.header}>
                <Text style={styles.heading}>Grilles thématiques</Text>
                <Text style={styles.subheading}>
                    Des défis en complément de ta grille principale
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
                    {sections.map(({ title, templates }) => (
                        <View key={title} style={styles.section}>
                            {sections.length > 1 && (
                                <Text
                                    style={styles.sectionTitle}
                                    accessibilityRole="header"
                                >
                                    {title}
                                </Text>
                            )}
                            {templates.map(renderTemplate)}
                        </View>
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
