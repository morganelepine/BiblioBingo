import { RankedBarsChart } from "./RankedBarsChart";
import { Colors } from "../../constants/theme";
import { useReadGenres } from "../../hooks/reading/useReadGenres";

type Props = { year: number; friendId?: string };

/** Only the catalogue books have genres: nothing shows until one does. */
export function TopGenresChart({ year, friendId }: Readonly<Props>) {
    const { data: genres } = useReadGenres(year, friendId);
    if (!genres) return null;

    return (
        <RankedBarsChart
            title="Genres les plus lus"
            items={genres.map(({ code, label, count }) => ({
                key: code,
                label,
                count,
            }))}
            color={Colors.blockSalmon}
            noun="genres"
        />
    );
}
