import { useState } from "react";
import { StyleSheet } from "react-native";
import { BarRow } from "./BarRow";
import { SectionCard } from "../ui/SectionCard";
import { TextActionLink } from "../ui/TextActionLink";

export type RankedItem = { key: string; label: string; count: number };

const SHOWN = 5;

type Props = {
    title: string;
    /** Most read first. */
    items: RankedItem[];
    color: string;
    /** Plural noun for the "see more" button, e.g. "genres". */
    noun: string;
};

/** The most read entries as bars, the first five until the reader asks for more. */
export function RankedBarsChart({
    title,
    items,
    color,
    noun,
}: Readonly<Props>) {
    const [expanded, setExpanded] = useState(false);
    if (items.length === 0) return null;

    const max = Math.max(...items.map((item) => item.count), 1);
    const hidden = items.length - SHOWN;

    return (
        <SectionCard label={title}>
            {(expanded ? items : items.slice(0, SHOWN)).map((item) => (
                <BarRow
                    key={item.key}
                    label={item.label}
                    count={item.count}
                    max={max}
                    color={color}
                    labelLines={2}
                />
            ))}
            {hidden > 0 && (
                <TextActionLink
                    label={expanded ? "Voir moins" : "Voir plus"}
                    accessibilityLabel={
                        expanded
                            ? `Voir moins de ${noun}`
                            : `Voir les ${hidden} autres ${noun}`
                    }
                    expanded={expanded}
                    onPress={() => setExpanded((value) => !value)}
                    style={styles.toggle}
                />
            )}
        </SectionCard>
    );
}

const styles = StyleSheet.create({
    toggle: { alignSelf: "center" },
});
