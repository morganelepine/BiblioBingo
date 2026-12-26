import { memo } from "react";
import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import {
    BorderRadius,
    CategoryBlock,
    Colors,
    FontSize,
    FontFamily,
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
    shouldExpand?: boolean;
    square?: boolean;
    size?: number;
    showCover?: boolean;
    accent?: string;
};

export const BingoCell = memo(function BingoCell({
    cell,
    letter,
    example,
    color,
    onPress,
    shouldExpand,
    square = false,
    size,
    showCover = true,
    accent,
}: Readonly<Props>) {
    const { completed, theme } = cell;
    const categoryColor = theme?.category
        ? CategoryBlock[theme.category]
        : undefined;
    const blockColor = color ?? categoryColor ?? Colors.surfaceSoft;

    const label = theme?.label ?? "Case sans thème";
    const stateLabel = completed ? "case complétée avec" : "case non complétée";
    const coverUrl = completed && showCover ? cell.cover_url : undefined;
    const bookLabel = cell.book_title
        ? `${cell.book_title}${cell.book_author ? ` de ${cell.book_author}` : ""}`
        : "";
    const suggestion = !completed ? cell.suggested_book_title : undefined;
    const suggestionLabel = suggestion ? `; idée proposée : ${suggestion}` : "";

    const hint = !completed && !suggestion ? example : undefined;
    const hintLabel = hint
        ? `; par exemple ${[hint.firstName, hint.lastName].filter(Boolean).join(" ")}`
        : "";

    const height = size !== undefined && !shouldExpand ? size : undefined;
    const flexibleContainerStyle =
        size !== undefined
            ? { width: size, height: height }
            : styles.containerFlexible;
    const containerStyle = square
        ? styles.containerSquare
        : flexibleContainerStyle;

    return (
        <TouchableOpacity
            style={[
                styles.container,
                containerStyle,
                coverUrl && styles.containerCover,
                !coverUrl && {
                    backgroundColor: completed ? Colors.blockNavy : blockColor,
                },
            ]}
            onPress={() => onPress?.(cell)}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel={`${label} : ${stateLabel} ${bookLabel}${suggestionLabel}${hintLabel}`}
            accessibilityState={{ selected: completed }}
        >
            {coverUrl && (
                <Image
                    source={{ uri: coverUrl }}
                    style={styles.cover}
                    contentFit="cover"
                    contentPosition="top"
                    cachePolicy="memory-disk"
                    accessible={false}
                />
            )}
            {completed && (
                <View style={styles.check}>
                    <Ionicons
                        name="checkmark-circle"
                        size={18}
                        color={accent ?? Colors.blockNavy}
                    />
                </View>
            )}
            {!coverUrl && (
                <Text
                    style={[
                        styles.label,
                        letter && styles.letter,
                        completed && styles.labelCompleted,
                    ]}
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
                    {`comme ${hint.lastName}`}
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
    container: {
        borderRadius: BorderRadius.sm,
        borderWidth: 1,
        borderColor: Colors.hairline,
        padding: Spacing.xs,
        alignItems: "center",
        justifyContent: "center",
    },
    containerFlexible: {
        flex: 1,
        aspectRatio: 1,
    },
    containerSquare: {
        alignSelf: "center",
        width: "45%",
        height: "100%",
    },
    containerCover: {
        padding: 0,
        overflow: "hidden",
    },
    cover: {
        ...StyleSheet.absoluteFillObject,
    },
    check: {
        position: "absolute",
        top: Spacing.micro,
        right: Spacing.micro,
        backgroundColor: Colors.blockNavy,
        borderRadius: BorderRadius.pill,
    },
    label: {
        fontSize: FontSize.caption,
        fontFamily: FontFamily.mono,
        color: Colors.ink,
        textAlign: "center",
        lineHeight: 15,
    },
    letter: {
        fontSize: FontSize.displaySm,
        lineHeight: FontSize.displaySm * 1.15,
    },
    labelCompleted: {
        color: Colors.inverseInk,
    },
    hint: {
        fontSize: FontSize.bodyXxs,
        lineHeight: 12,
        fontFamily: FontFamily.mono,
        textAlign: "center",
        color: Colors.inkSecondary,
    },
    suggestion: {
        fontSize: 10,
        fontFamily: FontFamily.mono,
        textAlign: "center",
        color: Colors.inkSubtle,
        marginTop: Spacing.xxs,
    },
});
