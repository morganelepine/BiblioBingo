import { Linking } from "react-native";
import { SectionCard } from "../sections/SectionCard";
import { TextActionLink } from "../sections/TextActionLink";

function openPrivacyPolicy() {
    Linking.openURL("https://bibliobingo.fr/confidentialite.html");
}

export function PrivacyPolicySection() {
    return (
        <SectionCard
            label="Confidentialité"
            accessibilityLabel="Politique de confidentialité"
            inline
        >
            <TextActionLink
                label="Consulter"
                onPress={openPrivacyPolicy}
                accessibilityLabel="Consulter la politique de confidentialité"
            />
        </SectionCard>
    );
}
