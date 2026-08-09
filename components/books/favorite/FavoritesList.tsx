import { FlatList } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { FavoriteBook } from "../../../types";
import { EmptyState } from "../../ui/EmptyState";
import { bookListStyles } from "../lists/bookListLayout";
import { BooksHeader, MineSubTab, Tab } from "../BooksHeader";
import { FavoriteBookCard } from "./FavoriteBookCard";

type Props = {
    activeTab: Tab;
    onActiveTabChange: (tab: Tab) => void;
    mineSubTab: MineSubTab;
    onMineSubTabChange: (tab: MineSubTab) => void;
    favoriteBooks: FavoriteBook[];
};

export function FavoritesList({
    activeTab,
    onActiveTabChange,
    mineSubTab,
    onMineSubTabChange,
    favoriteBooks,
}: Readonly<Props>) {
    const header = (
        <BooksHeader
            activeTab={activeTab}
            onActiveTabChange={onActiveTabChange}
            mineSubTab={mineSubTab}
            onMineSubTabChange={onMineSubTabChange}
        />
    );

    return (
        <SafeAreaView style={bookListStyles.safe} edges={["top"]}>
            <FlatList
                data={favoriteBooks}
                keyExtractor={(item, index) => `${item.book_title}-${index}`}
                renderItem={({ item }) => <FavoriteBookCard item={item} />}
                contentContainerStyle={bookListStyles.list}
                ListHeaderComponent={header}
                ListEmptyComponent={
                    <EmptyState message="Personne n'a encore renseigné de coup de cœur 💔" />
                }
            />
        </SafeAreaView>
    );
}
