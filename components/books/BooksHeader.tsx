import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, Text, TouchableOpacity } from "react-native";
import {
    BorderRadius,
    Colors,
    FontFamily,
    FontSize,
    Spacing,
} from "../../constants/theme";
import { PageHero } from "../ui/PageHero";
import { SearchBar } from "../ui/SearchBar";
import { TabSwitcher } from "../ui/TabSwitcher";

export type Tab = "mine" | "favorites";
export type MineSubTab = "withCell" | "withoutCell" | "ideas";

const MINE_SUB_TABS: { key: MineSubTab; label: string }[] = [
    { key: "withCell", label: "Casés" },
    { key: "withoutCell", label: "À caser" },
    { key: "ideas", label: "À lire" },
];

type Props = {
    activeTab: Tab;
    onActiveTabChange: (tab: Tab) => void;
    mineSubTab: MineSubTab;
    onMineSubTabChange: (tab: MineSubTab) => void;
    showSearch?: boolean;
    query?: string;
    onQueryChange?: (query: string) => void;
    addLabel?: string;
    onAddPress?: () => void;
};

export function BooksHeader({
    activeTab,
    onActiveTabChange,
    mineSubTab,
    onMineSubTabChange,
    showSearch,
    query,
    onQueryChange,
    addLabel,
    onAddPress,
}: Readonly<Props>) {
    return (
        <>
            <PageHero
                color={Colors.blockOrange}
                eyebrow="BiblioBingo"
                title="Ma bibli"
            />
            <TabSwitcher
                active={activeTab}
                onChange={onActiveTabChange}
                tabs={[
                    { key: "mine", label: "Mes livres" },
                    {
                        key: "favorites",
                        label: "Coups de ❤",
                        accessibilityLabel: "Coups de cœur de la communauté",
                    },
                ]}
                style={styles.spacer}
            />

            {activeTab === "mine" && (
                <TabSwitcher
                    active={mineSubTab}
                    onChange={onMineSubTabChange}
                    tabs={MINE_SUB_TABS}
                    style={styles.spacer}
                />
            )}

            {showSearch && onQueryChange && (
                <SearchBar
                    value={query ?? ""}
                    onChangeText={onQueryChange}
                    placeholder="Rechercher un livre"
                    accessibilityLabel="Rechercher parmi les livres"
                    style={styles.spacer}
                />
            )}

            {!!addLabel && onAddPress && (
                <TouchableOpacity
                    style={styles.addButton}
                    onPress={onAddPress}
                    accessibilityRole="button"
                    accessibilityLabel={addLabel}
                >
                    <Ionicons name="add" size={16} color={Colors.ink} />
                    <Text style={styles.addButtonText}>{addLabel}</Text>
                </TouchableOpacity>
            )}

            {activeTab === "favorites" && (
                <Text style={styles.description}>
                    Les derniers coups de coeur de&nbsp;la&nbsp;communauté
                </Text>
            )}
        </>
    );
}

const styles = StyleSheet.create({
    spacer: { marginBottom: Spacing.md },
    description: {
        fontFamily: FontFamily.mono,
        color: Colors.inkSubtle,
        textTransform: "uppercase",
        letterSpacing: 0.6,
        marginBottom: Spacing.md,
        textAlign: "center",
        lineHeight: 20,
    },
    addButton: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        alignSelf: "center",
        gap: Spacing.xxs,
        backgroundColor: Colors.blockOrange,
        borderRadius: BorderRadius.pill,
        paddingVertical: Spacing.xs,
        paddingHorizontal: Spacing.md,
        marginBottom: Spacing.md,
    },
    addButtonText: {
        fontFamily: FontFamily.mono,
        fontSize: FontSize.caption,
        color: Colors.ink,
        textTransform: "uppercase",
        letterSpacing: 0.4,
    },
});
