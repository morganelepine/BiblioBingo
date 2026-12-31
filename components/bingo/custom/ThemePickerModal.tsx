import { useMemo, useState } from "react";
import {
    ActivityIndicator,
    FlatList,
    ScrollView,
    StyleSheet,
    TouchableOpacity,
    View,
} from "react-native";
import {
    BorderRadius,
    CategoryBlock,
    Colors,
    FontSize,
    Spacing,
} from "../../../constants/theme";
import { usePickableThemes } from "../../../hooks/bingos/useCustomGrids";
import { matchesSearch } from "../../../lib/text";
import { CATEGORY_LABELS } from "../../../lib/themeCategories";
import { BingoCell, Theme, ThemeCategory } from "../../../types";
import { ErrorState } from "../../ui/ErrorState";
import { ModalSheet } from "../../ui/ModalSheet";
import { PillButton } from "../../ui/PillButton";
import { SearchBar } from "../../ui/SearchBar";
import { Text } from "../../ui/Text";
import { templateListStyles } from "../thematic/templateListStyles";

const CATEGORIES = Object.keys(CATEGORY_LABELS) as ThemeCategory[];

type Props = {
    /** The cell to give a theme to; closed when null. */
    cell: BingoCell | null;
    /** Left out of the list: a theme is only once on a grid. */
    usedThemeIds: string[];
    onClose: () => void;
    onPick: (cell: BingoCell, theme: Theme) => void;
};

export function ThemePickerModal({
    cell,
    usedThemeIds,
    onClose,
    onPick,
}: Readonly<Props>) {
    return (
        <ModalSheet visible={!!cell} onClose={onClose}>
            <View style={templateListStyles.header}>
                <Text
                    style={templateListStyles.heading}
                    accessibilityRole="header"
                >
                    Choisis un thème
                </Text>
            </View>
            {/* Mounted with the sheet: each opening starts a new search. */}
            {cell && (
                <ThemeList
                    usedThemeIds={usedThemeIds}
                    onPick={(theme) => onPick(cell, theme)}
                />
            )}
        </ModalSheet>
    );
}

type ThemeListProps = {
    usedThemeIds: string[];
    onPick: (theme: Theme) => void;
};

function ThemeList({ usedThemeIds, onPick }: Readonly<ThemeListProps>) {
    const { data: themes, isLoading, refetch } = usePickableThemes();
    const [search, setSearch] = useState("");
    const [category, setCategory] = useState<ThemeCategory>();

    const results = useMemo(() => {
        const used = new Set(usedThemeIds);
        return (themes ?? []).filter(
            (theme) =>
                !used.has(theme.id) &&
                (!category || theme.category === category) &&
                matchesSearch(theme.label, search),
        );
    }, [themes, usedThemeIds, category, search]);

    if (isLoading) {
        return (
            <View style={templateListStyles.loader}>
                <ActivityIndicator
                    color={Colors.primary}
                    accessibilityLabel="Chargement des thèmes"
                />
            </View>
        );
    }
    if (!themes) {
        return (
            <View style={templateListStyles.loader}>
                <ErrorState
                    message="Impossible de charger les thèmes"
                    onRetry={() => void refetch()}
                />
            </View>
        );
    }

    return (
        <>
            <View style={styles.search}>
                <SearchBar
                    value={search}
                    onChangeText={setSearch}
                    placeholder="Chercher un thème"
                    accessibilityLabel="Chercher un thème"
                />
            </View>
            <ScrollView
                horizontal
                style={styles.filters}
                contentContainerStyle={styles.filtersContent}
                showsHorizontalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                accessibilityRole="radiogroup"
            >
                {[undefined, ...CATEGORIES].map((option) => {
                    const label = option ? CATEGORY_LABELS[option] : "Tous";
                    return (
                        <PillButton
                            key={label}
                            label={label}
                            variant={option === category ? "filled" : "outline"}
                            onPress={() => setCategory(option)}
                            accessibilityRole="radio"
                            accessibilityState={{ checked: option === category }}
                        />
                    );
                })}
            </ScrollView>
            <FlatList
                data={results}
                keyExtractor={(theme) => theme.id}
                style={templateListStyles.list}
                contentContainerStyle={styles.listContent}
                keyboardShouldPersistTaps="handled"
                renderItem={({ item }) => (
                    <ThemeRow theme={item} onPick={onPick} />
                )}
                ListEmptyComponent={
                    <Text style={templateListStyles.emptyHint}>
                        Aucun thème ne correspond à ta recherche.
                    </Text>
                }
            />
        </>
    );
}

function ThemeRow({
    theme,
    onPick,
}: Readonly<{ theme: Theme; onPick: (theme: Theme) => void }>) {
    const category = CATEGORY_LABELS[theme.category];
    return (
        <TouchableOpacity
            style={[
                styles.theme,
                { backgroundColor: CategoryBlock[theme.category] },
            ]}
            onPress={() => onPick(theme)}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel={`${theme.label}, catégorie ${category}`}
        >
            <Text style={styles.themeLabel}>{theme.label}</Text>
            <Text style={styles.themeCategory}>{category}</Text>
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    search: { paddingHorizontal: Spacing.lg },
    // A horizontal ScrollView would otherwise share the height with the list.
    filters: { flexGrow: 0, flexShrink: 0 },
    filtersContent: {
        gap: Spacing.xs,
        paddingHorizontal: Spacing.lg,
        paddingVertical: Spacing.sm,
    },
    listContent: {
        gap: Spacing.xs,
        paddingHorizontal: Spacing.lg,
        paddingBottom: Spacing.lg,
    },
    theme: {
        borderRadius: BorderRadius.md,
        paddingHorizontal: Spacing.md,
        paddingVertical: Spacing.sm,
        gap: Spacing.micro,
    },
    themeLabel: { fontSize: FontSize.bodySm, color: Colors.ink },
    themeCategory: { fontSize: FontSize.caption, color: Colors.inkSecondary },
});
