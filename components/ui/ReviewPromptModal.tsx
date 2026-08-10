import { Image } from "expo-image";
import { useEffect, useState } from "react";
import {
    KeyboardAvoidingView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ModalSheet } from "./ModalSheet";
import {
    BorderRadius,
    Colors,
    FontFamily,
    FontSize,
    FontWeight,
    Spacing,
} from "../../constants/theme";
import { useRespondToReviewPrompt } from "../../hooks/profile/useReviewPrompt";
import { showAppToast } from "../../lib/appToast";
import { reportError } from "../../lib/reportError";
import { requestStoreReview } from "../../lib/storeReview";
import { formStyles } from "./formStyles";

type Props = {
    visible: boolean;
    onClose: () => void;
};

type Step = "ask" | "feedback";

/**
 * "Tu aimes BiblioBingo ?" popup, triggered once (see useShouldShowReviewPrompt)
 * right after a user's 2nd logged book — see useUpdateCell.
 * "OUI" submits immediately, grants a Joker (see respond_to_review_prompt)
 * and opens the native review sheet.
 * "PAS TROP" doesn't submit yet — it moves to a second step asking for
 * optional free-text feedback first, so we actually learn *why* rather
 * than just recording a no. Dismissing that step (backdrop tap) leaves
 * the prompt unanswered, same as dismissing the first step: it'll be
 * offered again on a later book rather than losing the response.
 */
export function ReviewPromptModal({ visible, onClose }: Readonly<Props>) {
    const respond = useRespondToReviewPrompt();
    const insets = useSafeAreaInsets();
    const [step, setStep] = useState<Step>("ask");
    const [feedback, setFeedback] = useState("");

    useEffect(() => {
        if (visible) {
            setStep("ask");
            setFeedback("");
        }
    }, [visible]);

    async function submit(liked: boolean, feedbackText?: string) {
        onClose();
        try {
            await respond.mutateAsync({ liked, feedback: feedbackText });
        } catch (error) {
            reportError("Error responding to review prompt:", error);
            return;
        }

        if (liked) {
            showAppToast("Merci 🫶 on t'offre un Joker pour te remercier !");
            void requestStoreReview();
        } else {
            showAppToast("Merci pour ton retour 🙏");
        }
    }

    return (
        <ModalSheet visible={visible} onClose={onClose} addCloseButton={false}>
            <KeyboardAvoidingView behavior="padding">
                <View
                    style={[
                        styles.card,
                        { paddingBottom: Spacing.xl + insets.bottom },
                    ]}
                >
                    <Image
                        source={require("../../assets/badges/11-jeu-de-mots.png")}
                        style={styles.image}
                        cachePolicy="memory"
                        accessible={false}
                    />
                    {step === "ask" ? (
                        <>
                            <Text style={styles.title}>
                                Tu aimes BiblioBingo ?
                            </Text>
                            <Text style={styles.subtitle}>
                                Ton avis est précieux et nous aidera à
                                améliorer l'app !
                            </Text>
                            <View style={styles.actions}>
                                <TouchableOpacity
                                    style={[
                                        formStyles.button,
                                        styles.actionButton,
                                    ]}
                                    onPress={() => submit(true)}
                                    accessibilityRole="button"
                                    accessibilityLabel="Oui, j'aime l'application"
                                >
                                    <Text style={formStyles.buttonText}>
                                        Oui 😍
                                    </Text>
                                </TouchableOpacity>
                                <TouchableOpacity
                                    style={[
                                        styles.secondaryButton,
                                        styles.actionButton,
                                    ]}
                                    onPress={() => setStep("feedback")}
                                    accessibilityRole="button"
                                    accessibilityLabel="Non, je n'aime pas l'application"
                                >
                                    <Text style={styles.secondaryButtonText}>
                                        Pas trop 🫣
                                    </Text>
                                </TouchableOpacity>
                            </View>
                        </>
                    ) : (
                        <>
                            <Text style={styles.title}>
                                Qu'est-ce qui pourrait être amélioré ?
                            </Text>
                            <Text style={styles.subtitle}>
                                Optionnel, mais ça nous aiderait beaucoup !
                            </Text>
                            <TextInput
                                style={[formStyles.input, styles.feedbackInput]}
                                placeholder="Dis-nous en plus..."
                                placeholderTextColor={`${Colors.ink}55`}
                                value={feedback}
                                onChangeText={setFeedback}
                                multiline
                                numberOfLines={4}
                                textAlignVertical="top"
                                accessibilityLabel="Ton avis (optionnel)"
                            />
                            <TouchableOpacity
                                style={[formStyles.button, styles.submitButton]}
                                onPress={() =>
                                    submit(false, feedback.trim() || undefined)
                                }
                                accessibilityRole="button"
                                accessibilityLabel={
                                    feedback.trim()
                                        ? "Envoyer mon avis"
                                        : "Passer, sans laisser d'avis"
                                }
                            >
                                <Text style={formStyles.buttonText}>
                                    {feedback.trim() ? "Envoyer" : "Passer"}
                                </Text>
                            </TouchableOpacity>
                        </>
                    )}
                </View>
            </KeyboardAvoidingView>
        </ModalSheet>
    );
}

const styles = StyleSheet.create({
    card: {
        paddingHorizontal: Spacing.xl,
        gap: Spacing.xs,
        alignItems: "center",
    },
    image: {
        width: 80,
        height: 80,
    },
    title: {
        textAlign: "center",
        fontSize: FontSize.bodySm,
        fontFamily: FontFamily.mono,
        fontWeight: FontWeight.bold,
        textTransform: "uppercase",
        color: Colors.ink,
    },
    subtitle: {
        textAlign: "center",
        fontSize: FontSize.bodySm,
        color: Colors.inkSecondary,
    },
    actions: {
        flexDirection: "row",
        gap: Spacing.sm,
        marginTop: Spacing.md,
        alignSelf: "stretch",
    },
    actionButton: {
        flex: 1,
        marginTop: 0,
    },
    secondaryButton: {
        backgroundColor: Colors.surfaceSoft,
        borderRadius: BorderRadius.pill,
        paddingVertical: Spacing.sm,
        alignItems: "center",
    },
    secondaryButtonText: {
        color: Colors.ink,
        fontSize: FontSize.button,
        fontWeight: FontWeight.semibold,
        letterSpacing: -0.2,
    },
    feedbackInput: {
        alignSelf: "stretch",
        minHeight: 90,
        marginTop: Spacing.sm,
    },
    submitButton: {
        alignSelf: "stretch",
        marginTop: Spacing.md,
    },
});
