import { memo } from "react";
import { StyleSheet, TouchableOpacity } from "react-native";
import { BookPhoto } from "../../books/BookPhoto";
import { Text } from "../../ui/Text";
import {
    BorderRadius,
    CategoryBlock,
    Colors,
    FontSize,
    FontWeight,
    Spacing,
} from "../../../constants/theme";
import { ExampleAuthor } from "../../../lib/alphabetGrid";
import { BingoCell as BingoCellType } from "../../../types";

type Props = {
    cell: BingoCellType;
    /** Drawn large instead of the theme label, still read by screen readers. */
    letter?: string;
    /** An author fitting the letter, shown until a book or an idea is there. */
    example?: ExampleAuthor;
    /** Background while not completed; the theme category's color by default. */
    color?: string;
    onPress?: (cell: BingoCellType) => void;
    width: number;
    height: number;
    showCover?: boolean;
    /** Tilts the books read less. */
    calm?: boolean;
};

export const BingoCell = memo(function BingoCell({
    cell,
    letter,
    example,
    color,
    onPress,
    width,
    height,
    showCover = true,
    calm,
}: Readonly<Props>) {
    const { completed, theme } = cell;
    const categoryColor = theme?.category
        ? CategoryBlock[theme.category]
        : undefined;
    const blockColor = color ?? categoryColor ?? Colors.surfaceSoft;

    const label = theme?.label ?? "Case sans thème";
    const stateLabel = completed ? "case complétée avec" : "case non complétée";
    const isJoker = cell.completion_source === "joker";
    const authorLabel = cell.book_author ? ` de ${cell.book_author}` : "";
    const bookLabel = cell.book_title
        ? `${cell.book_title}${authorLabel}`
        : isJoker
          ? "un joker"
          : "";
    const suggestion = !completed ? cell.suggested_book_title : undefined;
    const suggestionLabel = suggestion ? `; idée proposée : ${suggestion}` : "";

    const hint = !completed && !suggestion ? example : undefined;
    const hintLabel = hint
        ? `; par exemple ${[hint.firstName, hint.lastName].filter(Boolean).join(" ")}`
        : "";

    return (
        <TouchableOpacity
            style={[
                styles.cell,
                { width, height },
                !completed && [styles.empty, { backgroundColor: blockColor }],
            ]}
            onPress={() => onPress?.(cell)}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel={`${label} : ${stateLabel} ${bookLabel}${suggestionLabel}${hintLabel}`}
            accessibilityState={{ selected: completed }}
        >
            {completed ? (
                <BookPhoto
                    title={cell.book_title ?? (isJoker ? "Joker" : label)}
                    coverUrl={showCover ? cell.cover_url : undefined}
                    isJoker={isJoker}
                    position={cell.position}
                    tapeColor={blockColor}
                    width={width}
                    height={height}
                    calm={calm}
                />
            ) : (
                <Text
                    style={[styles.label, letter && styles.letter]}
                    numberOfLines={letter ? 1 : suggestion ? 4 : 6}
                    // The letter is already large: more would overflow the cell.
                    maxFontSizeMultiplier={letter ? 1.2 : undefined}
                >
                    {letter ?? theme?.label ?? "—"}
                </Text>
            )}
            {hint && (
                <Text
                    style={styles.hint}
                    numberOfLines={4}
                    maxFontSizeMultiplier={1.2}
                >
                    {`comme\n${hint.lastName}`}
                    {hint.firstName && `\n(${hint.firstName})`}
                </Text>
            )}
            {suggestion && (
                <Text style={styles.suggestion} numberOfLines={2}>
                    ({suggestion})
                </Text>
            )}
        </TouchableOpacity>
    );
});

const styles = StyleSheet.create({
    cell: { alignItems: "center", justifyContent: "center" },
    empty: { borderRadius: BorderRadius.sm, padding: Spacing.xs },
    label: {
        fontSize: FontSize.bodyXs,
        fontWeight: FontWeight.bold,
        textAlign: "center",
        lineHeight: 18,
    },
    letter: {
        fontSize: FontSize.displaySm,
        lineHeight: FontSize.displaySm * 1.15,
    },
    hint: {
        fontSize: FontSize.caption,
        lineHeight: 14,
        textAlign: "center",
        color: Colors.inkSecondary,
    },
    suggestion: {
        fontSize: FontSize.bodyXxs,
        textAlign: "center",
        color: Colors.inkSubtle,
        marginTop: Spacing.xxs,
    },
});
