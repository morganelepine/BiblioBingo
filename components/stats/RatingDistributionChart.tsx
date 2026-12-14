import { BarRow } from "./BarRow";
import { SectionCard } from "../ui/SectionCard";
import { Colors } from "../../constants/theme";
import { RatingCount } from "../../lib/stats";
import { Hearts } from "../ui/Hearts";

type Props = {
    ratings: RatingCount[];
};

export function RatingDistributionChart({ ratings }: Readonly<Props>) {
    if (ratings.length === 0) {
        return null;
    }

    const max = Math.max(...ratings.map((r) => r.count), 1);

    return (
        <SectionCard label="Répartition par note">
            {ratings.map(({ rating, count }) => (
                <BarRow
                    key={rating}
                    label={`${rating} sur 5`}
                    count={count}
                    max={max}
                    color={Colors.blockGreen}
                >
                    <Hearts rating={rating} />
                </BarRow>
            ))}
        </SectionCard>
    );
}
