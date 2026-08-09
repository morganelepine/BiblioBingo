import { useRouter } from "expo-router";
import { SectionCard } from "../sections/SectionCard";
import { TextActionLink } from "../sections/TextActionLink";

export function RulesSection() {
    const router = useRouter();

    function openOnboarding() {
        router.push("/onboarding?detailed=1");
    }

    return (
        <SectionCard
            label="Fonctionnement de l'app"
            accessibilityLabel="Fonctionnement de l'app"
            inline
        >
            <TextActionLink
                label="Consulter"
                onPress={openOnboarding}
                accessibilityLabel="Consulter le fonctionnement de l'app"
            />
        </SectionCard>
    );
}
