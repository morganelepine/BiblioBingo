import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, View } from "react-native";
import { Text } from "../ui/Text";
import { Colors, FontFamily, FontSize, Spacing } from "../../constants/theme";
import { NotificationOnboardingCta } from "./NotificationOnboardingCta";
import { OnboardingSlideContent } from "./onboardingSlides";

type Props = {
    slide: OnboardingSlideContent;
    /** Overrides `slide.body` — used to show the longer text in review mode. */
    detailedBody?: string;
};

export function OnboardingSlide({ slide, detailedBody }: Readonly<Props>) {
    return (
        <View style={styles.container}>
            {!detailedBody && (
                <View style={styles.badge} accessible={false}>
                    <Ionicons name={slide.icon} size={64} color={Colors.ink} />
                </View>
            )}
            <Text style={styles.title}>{slide.title}</Text>
            <Text style={styles.body}>{detailedBody ?? slide.body}</Text>
            {slide.notificationCta && <NotificationOnboardingCta />}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        paddingHorizontal: Spacing.xl,
        gap: Spacing.lg,
    },
    badge: {
        width: 140,
        height: 140,
        borderRadius: 70,
        backgroundColor: `${Colors.canvas}88`,
        alignItems: "center",
        justifyContent: "center",
    },
    title: {
        fontSize: FontSize.headline,
        fontFamily: FontFamily.heading,
        color: Colors.ink,
        textAlign: "center",
    },
    body: {
        fontSize: FontSize.body,
        color: Colors.inkSecondary,
        textAlign: "center",
        lineHeight: 24,
    },
});
