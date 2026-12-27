import { Colors } from "../../constants/theme";
import { plural } from "../../lib/plural";
import { ByMonthChart } from "./ByMonthChart";

type Props = {
    /** Books read per month, index 0 = January — see `countBooksByMonth`. */
    counts: number[];
};

const formatBooks = (count: number) => ({
    short: String(count),
    spoken: plural(count, "livre"),
});

export function BooksByMonthChart({ counts }: Readonly<Props>) {
    return (
        <ByMonthChart
            label="Livres lus par mois"
            values={counts}
            color={Colors.blockPowder}
            format={formatBooks}
        />
    );
}
