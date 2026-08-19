import { useState } from "react";
import {
    ActivityIndicator,
    Alert,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from "react-native";
import {
    useAddThematicBingo,
    useBingosQuery,
    useThematicTemplates,
} from "../../../hooks/bingos/useBingos";
import { useAuth } from "../../../hooks/useAuth";
import { ThematicTemplate } from "../../../types";
import {
    Colors,
    FontFamily,
    FontSize,
    FontWeight,
    Spacing,
} from "../../../constants/theme";
import { reportError } from "../../../lib/reportError";
import { getLocalToday } from "../../../lib/date";
import { AuthPromptModal } from "../../ui/AuthPromptModal";
import { ModalSheet } from "../../ui/ModalSheet";
import { TemplateCard, TemplateStatus } from "./TemplateCard";

function getStatus(template: ThematicTemplate, today: string): TemplateStatus {
    if (template.valid_until < today) return "expired";
    if (template.valid_from > today) return "coming_soon";
    return "valid";
}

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
    const [showAuthPrompt, setShowAuthPrompt] = useState(false);

    const addedTemplateIds = new Set(
        (bingos ?? [])
            .filter((b) => b.kind === "thematic")
            .map((b) => b.template_id),
    );

    const today = getLocalToday();
    const all = templates ?? [];

    const validTemplates = all.filter(
        (t) => getStatus(t, today) === "valid" && !addedTemplateIds.has(t.id),
    );
    const comingSoonTemplates = all.filter(
        (t) =>
            getStatus(t, today) === "coming_soon" &&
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
                            isPending={addThematic.isPending}
                        />
                    ))}

                    {comingSoonTemplates.map((template) => (
                        <TemplateCard
                            key={template.id}
                            template={template}
                            status="coming_soon"
                            onAdd={handleAdd}
                            isPending={addThematic.isPending}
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

const styles = StyleSheet.create({
    header: {
        paddingHorizontal: Spacing.lg,
        paddingBottom: Spacing.md,
        gap: Spacing.sm,
    },
    heading: {
        fontSize: FontSize.headline,
        fontWeight: FontWeight.bold,
        color: Colors.ink,
        textAlign: "center",
    },
    subheading: {
        fontFamily: FontFamily.mono,
        fontSize: FontSize.caption,
        color: Colors.inkFaint,
        letterSpacing: 0.3,
        textTransform: "uppercase",
        textAlign: "center",
    },
    loader: {
        paddingVertical: Spacing.xxl,
        alignItems: "center",
    },
    list: {
        maxHeight: 480,
    },
    listContent: {
        paddingHorizontal: Spacing.lg,
        paddingBottom: Spacing.lg,
        gap: Spacing.sm,
    },
});
