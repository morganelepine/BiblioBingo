import { StyleSheet, Text, View } from "react-native";
import { Colors, FontSize, Spacing } from "../../../constants/theme";
import type { BookPage, WorkEdition } from "../../../types";
import { FORMAT_LABELS } from "./editionLabels";
import { workTextStyles } from "./workTextStyles";

type Props = Pick<BookPage, "genres"> & {
    edition: WorkEdition | undefined;
};

export function ShelfDetails({ genres, edition }: Readonly<Props>) {
    const allRows: [string, string | number | null | undefined][] = [
        ["Pages", edition?.page_count],
        ["Parution", edition?.published_year],
        ["Genre", genres.map((genre) => genre.label).join(", ")],
        ["Format", edition?.format ? FORMAT_LABELS[edition.format] : null],
        ["ISBN", edition?.isbn13],
        ["Éditeur", edition?.publisher],
        ["Collection", edition?.collection],
    ];
    const rows = allRows.filter(([, value]) => value);

    return (
        <View>
            {rows.map(([label, value], index) => (
                <View
                    key={label}
                    style={[
                        styles.row,
                        index < rows.length - 1 && styles.separated,
                    ]}
                >
                    <Text style={workTextStyles.caption}>{label}</Text>
                    <Text style={styles.value}>{value}</Text>
                </View>
            ))}
        </View>
    );
}

const styles = StyleSheet.create({
    row: {
        flexDirection: "row",
        alignItems: "baseline",
        justifyContent: "space-between",
        gap: Spacing.md,
        paddingVertical: Spacing.xs,
    },
    separated: {
        borderBottomWidth: 1,
        borderBottomColor: Colors.hairlineSoft,
    },
    value: {
        flexShrink: 1,
        textAlign: "right",
        fontSize: FontSize.bodySm,
        color: Colors.ink,
    },
});
