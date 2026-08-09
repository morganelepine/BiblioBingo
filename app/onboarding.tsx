import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { OnboardingSlide } from "../components/onboarding/OnboardingSlide";
import { ONBOARDING_SLIDES } from "../components/onboarding/onboardingSlides";
import {
    BorderRadius,
    Colors,
    FontFamily,
    FontSize,
    FontWeight,
    Spacing,
} from "../constants/theme";
import { useAuth } from "../hooks/useAuth";
import { markOnboardingSeen } from "../lib/onboardingSeen";

export default function OnboardingScreen() {
    const router = useRouter();
    const { user } = useAuth();
    const { detailed } = useLocalSearchParams<{ detailed?: string }>();
    const isReview = detailed === "1";
    const [index, setIndex] = useState(0);

    const slide = ONBOARDING_SLIDES[index];
    const isLast = index === ONBOARDING_SLIDES.length - 1;
    const detailedBody = isReview ? slide.detailedBody : slide.body;

    async function finish() {
        if (isReview) {
            router.back();
            return;
        }
        if (user) await markOnboardingSeen(user.id);
        router.replace("/(tabs)");
    }

    function handleNext() {
        if (isLast) {
            finish();
            return;
        }
        setIndex((current) => current + 1);
    }

    function handleBack() {
        setIndex((current) => Math.max(0, current - 1));
    }

    return (
        <SafeAreaView
            style={[styles.safe, { backgroundColor: slide.color }]}
            edges={["top", "bottom"]}
        >
            <View style={styles.topBar}>
                {index > 0 ? (
                    <TouchableOpacity
                        onPress={handleBack}
                        accessibilityRole="button"
                        accessibilityLabel="Étape précédente"
                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    >
                        <Ionicons
                            name="chevron-back"
                            size={26}
                            color={Colors.ink}
                        />
                    </TouchableOpacity>
                ) : (
                    <View />
                )}

                <TouchableOpacity
                    onPress={finish}
                    accessibilityRole="button"
                    accessibilityLabel={
                        isReview ? "Fermer" : "Passer l'introduction"
                    }
                >
                    <Text style={styles.skip}>
                        {isReview ? "Fermer" : "Passer"}
                    </Text>
                </TouchableOpacity>
            </View>

            <OnboardingSlide slide={slide} detailedBody={detailedBody} />

            <View style={styles.footer}>
                <View style={styles.dots}>
                    {ONBOARDING_SLIDES.map((s, i) => (
                        <View
                            key={s.title}
                            style={[
                                styles.dot,
                                i === index && styles.dotActive,
                            ]}
                        />
                    ))}
                </View>

                {isLast ? (
                    <TouchableOpacity
                        style={styles.finishButton}
                        onPress={handleNext}
                        accessibilityRole="button"
                        accessibilityLabel={isReview ? "Fermer" : "C'est parti"}
                    >
                        <Text style={styles.finishButtonText}>
                            {isReview ? "Fermer" : "C'est parti !"}
                        </Text>
                    </TouchableOpacity>
                ) : (
                    <TouchableOpacity
                        style={styles.nextButton}
                        onPress={handleNext}
                        accessibilityRole="button"
                        accessibilityLabel="Étape suivante"
                    >
                        <Ionicons
                            name="chevron-forward"
                            size={24}
                            color={Colors.onPrimary}
                        />
                    </TouchableOpacity>
                )}
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safe: { flex: 1 },
    topBar: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        paddingHorizontal: Spacing.lg,
        paddingTop: Spacing.sm,
    },
    skip: {
        fontFamily: FontFamily.mono,
        fontSize: FontSize.bodySm,
        color: Colors.inkSecondary,
        textTransform: "uppercase",
        letterSpacing: 0.4,
    },
    footer: {
        alignItems: "center",
        paddingHorizontal: Spacing.lg,
        paddingBottom: Spacing.lg,
        gap: Spacing.lg,
    },
    dots: {
        flexDirection: "row",
        gap: Spacing.xs,
    },
    dot: {
        width: 8,
        height: 8,
        borderRadius: BorderRadius.pill,
        backgroundColor: `${Colors.ink}33`,
    },
    dotActive: {
        backgroundColor: Colors.ink,
        width: 20,
    },
    nextButton: {
        width: 56,
        height: 56,
        borderRadius: BorderRadius.pill,
        backgroundColor: Colors.primary,
        alignItems: "center",
        justifyContent: "center",
    },
    finishButton: {
        paddingHorizontal: Spacing.xl,
        paddingVertical: Spacing.sm,
        borderRadius: BorderRadius.pill,
        backgroundColor: Colors.primary,
    },
    finishButtonText: {
        fontSize: FontSize.button,
        fontWeight: FontWeight.semibold,
        color: Colors.onPrimary,
    },
});
