import { useState } from "react";
import { StyleSheet, TouchableOpacity, View } from "react-native";
import { SectionCard } from "../../ui/SectionCard";
import { Text } from "../../ui/Text";
import { Spacing } from "../../../constants/theme";
import type { BookPage } from "../../../types";
import { workTextStyles } from "./workTextStyles";

const COLLAPSED_LINES = 6;
// Long enough to overflow COLLAPSED_LINES on a phone, give or take.
const LONG_SUMMARY = 320;

type Props = Pick<BookPage, "description">;

export function WorkSummary({ description }: Readonly<Props>) {
    const [expanded, setExpanded] = useState(false);
    const isLong = (description?.length ?? 0) > LONG_SUMMARY;

    return (
        <SectionCard label="Résumé">
            {description ? (
                <View style={styles.summary}>
                    <Text
                        style={workTextStyles.body}
                        numberOfLines={
                            isLong && !expanded ? COLLAPSED_LINES : undefined
                        }
                    >
                        {description}
                    </Text>
                    {isLong ? (
                        <TouchableOpacity
                            onPress={() => setExpanded((v) => !v)}
                            accessibilityRole="button"
                            accessibilityLabel={
                                expanded
                                    ? "Réduire le résumé"
                                    : "Lire tout le résumé"
                            }
                            accessibilityState={{ expanded }}
                        >
                            <Text style={workTextStyles.caption}>
                                {expanded ? "Réduire" : "Lire la suite"}
                            </Text>
                        </TouchableOpacity>
                    ) : null}
                </View>
            ) : (
                <Text style={workTextStyles.muted}>
                    Pas encore de résumé pour ce livre.
                </Text>
            )}
        </SectionCard>
    );
}

const styles = StyleSheet.create({
    summary: { gap: Spacing.xs },
});
