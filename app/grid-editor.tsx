import { useLocalSearchParams } from "expo-router";
import { GridEditor } from "../components/bingo/custom/GridEditor";
import { ErrorState } from "../components/ui/ErrorState";
import { LoadingIndicator } from "../components/ui/LoadingIndicator";
import { useBingosQuery } from "../hooks/bingos/useBingos";

/** Makes a custom grid, or edits the one given as `id`. */
export default function GridEditorRoute() {
    const { id } = useLocalSearchParams<{ id?: string }>();
    const { data: bingos, isLoading } = useBingosQuery();

    if (!id) return <GridEditor />;
    if (isLoading) return <LoadingIndicator />;

    const bingo = bingos?.find((b) => b.id === id && b.kind === "custom");
    if (!bingo) return <ErrorState message="Grille introuvable." />;
    return <GridEditor bingo={bingo} />;
}
