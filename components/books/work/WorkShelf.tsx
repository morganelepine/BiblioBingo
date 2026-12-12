import { Alert } from "react-native";
import { useSetMyEdition } from "../../../hooks/books/useBookCatalogue";
import { reportError } from "../../../lib/reportError";
import type { BookPage, WorkEdition } from "../../../types";
import { EditionPicker } from "./EditionPicker";
import { ShelfDetails } from "./ShelfDetails";
import { SectionCard } from "../../ui/SectionCard";

type Props = Pick<BookPage, "editions" | "genres"> & {
    edition: WorkEdition | undefined;
    /** Only readers have an edition of their own to pick. */
    canPickEdition: boolean;
};

export function WorkShelf({
    editions,
    genres,
    edition,
    canPickEdition,
}: Readonly<Props>) {
    const setMyEdition = useSetMyEdition();

    async function pick(picked: WorkEdition) {
        try {
            await setMyEdition.mutateAsync(picked.id);
        } catch (error) {
            reportError("Error setting my edition:", error);
            Alert.alert("Erreur", "Impossible de changer d'édition.");
        }
    }

    return (
        <SectionCard label="Sur l'étagère">
            {canPickEdition && edition && editions.length > 1 ? (
                <EditionPicker
                    editions={editions}
                    current={edition}
                    onPick={pick}
                    disabled={setMyEdition.isPending}
                />
            ) : null}
            <ShelfDetails genres={genres} edition={edition} />
        </SectionCard>
    );
}
