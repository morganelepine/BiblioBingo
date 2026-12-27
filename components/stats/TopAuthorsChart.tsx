import { RankedBarsChart } from "./RankedBarsChart";
import { Colors } from "../../constants/theme";
import { AuthorCount } from "../../lib/stats";

type Props = {
    authors: AuthorCount[];
};

export function TopAuthorsChart({ authors }: Readonly<Props>) {
    return (
        <RankedBarsChart
            title="Auteur·ice·s les plus lu·e·s"
            items={authors.map(({ author, count }) => ({
                key: author,
                label: author,
                count,
            }))}
            color={Colors.blockPeriwinkle}
            noun="auteur·ice·s"
        />
    );
}
