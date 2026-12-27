import { Image } from "expo-image";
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
                <Image
                    source={slide.cat}
                    style={styles.cat}
                    contentFit="contain"
                    cachePolicy="memory"
                    accessible={false}
                />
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
        paddingBottom: Spacing.md,
        gap: Spacing.lg,
    },
    // Gives way to the text on small screens.
    cat: { width: 240, height: 220, flexShrink: 1 },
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
