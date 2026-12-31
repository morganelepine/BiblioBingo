import { BarRow } from "./BarRow";
import { SectionCard } from "../ui/SectionCard";
import { CategoryBlock } from "../../constants/theme";
import { CategoryCount } from "../../lib/stats";
import { CATEGORY_LABELS } from "../../lib/themeCategories";

type Props = {
    categories: CategoryCount[];
};

export function BooksByCategoryChart({ categories }: Readonly<Props>) {
    if (categories.length === 0) {
        return null;
    }

    const max = Math.max(...categories.map((c) => c.count), 1);

    return (
        <SectionCard label="Livres lus par catégorie">
            {categories.map(({ category, count }) => (
                <BarRow
                    key={category}
                    label={CATEGORY_LABELS[category]}
                    count={count}
                    max={max}
                    color={CategoryBlock[category]}
                />
            ))}
        </SectionCard>
    );
}
