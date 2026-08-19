import { SectionCard } from "../sections/SectionCard";
import { TextActionLink } from "../sections/TextActionLink";
import { requestStoreReview } from "../../../lib/storeReview";

export function RateAppSection() {
    return (
        <SectionCard
            label="Tu aimes BiblioBingo ?"
            accessibilityLabel="Noter BiblioBingo"
            inline
        >
            <TextActionLink
                label="Noter l'app"
                onPress={() => void requestStoreReview()}
                accessibilityLabel="Noter l'app sur le store"
            />
        </SectionCard>
    );
}
