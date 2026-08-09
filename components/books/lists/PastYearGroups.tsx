import { ReactNode } from "react";
import { View } from "react-native";
import { CollapsibleSection } from "../../ui/CollapsibleSection";
import { YearGroup } from "../../../lib/bookYears";

type Props<T> = {
    groups: YearGroup<T>[];
    keyExtractor: (item: T) => string;
    renderItem: (item: T) => ReactNode;
};

/** One collapsible "Voir les livres lus en {year} (N)" section
 * per past year found in `groups`, most recent first.
 * Used by both the "Casés" and "À caser" tabs of Bibli. */
export function PastYearGroups<T>({
    groups,
    keyExtractor,
    renderItem,
}: Readonly<Props<T>>) {
    return (
        <>
            {groups.map((group) => (
                <CollapsibleSection
                    key={group.year}
                    label={`les livres lus en ${group.year}`}
                    count={group.items.length}
                >
                    {group.items.map((item) => (
                        <View key={keyExtractor(item)}>{renderItem(item)}</View>
                    ))}
                </CollapsibleSection>
            ))}
        </>
    );
}
