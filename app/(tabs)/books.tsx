import { useRouter } from "expo-router";
import { useState } from "react";
import { FavoritesList } from "../../components/books/favorite/FavoritesList";
import { MineSubTab, Tab } from "../../components/books/BooksHeader";
import { MyGridBooksList } from "../../components/books/lists/MyGridBooksList";
import { UserBooksList } from "../../components/books/lists/UserBooksList";
import { ErrorState } from "../../components/ui/ErrorState";
import { LoadingIndicator } from "../../components/ui/LoadingIndicator";
import { useAuth } from "../../hooks/useAuth";
import { useBingosQuery } from "../../hooks/bingos/useBingos";
import { useBooksQuery } from "../../hooks/books/useBooks";
import { useFavoriteBooksQuery } from "../../hooks/books/useFavoriteBooks";
import { useUserBooksQuery } from "../../hooks/books/useUserBooks";
import { getCurrentYear } from "../../lib/date";

export default function BooksScreen() {
    const { loading: authLoading } = useAuth();

    if (authLoading) {
        return <LoadingIndicator />;
    }

    return <BooksScreenContent />;
}

function BooksScreenContent() {
    const [activeTab, setActiveTab] = useState<Tab>("mine");
    const [mineSubTab, setMineSubTab] = useState<MineSubTab>("withCell");

    const currentYear = getCurrentYear();

    const { data: books, isLoading, isLoadingError: isError, refetch } = useBooksQuery();
    const { data: bingos } = useBingosQuery();
    const {
        data: userBooks,
        isLoading: isUserBooksLoading,
        isLoadingError: isUserBooksError,
        refetch: refetchUserBooks,
    } = useUserBooksQuery();
    const {
        data: favoriteBooks,
        isLoading: isFavoritesLoading,
        isLoadingError: isFavoritesError,
        refetch: refetchFavorites,
    } = useFavoriteBooksQuery();

    const router = useRouter();

    const loading =
        activeTab === "favorites"
            ? isFavoritesLoading
            : mineSubTab === "withCell"
              ? isLoading
              : isUserBooksLoading;
    const error =
        activeTab === "favorites"
            ? isFavoritesError
            : mineSubTab === "withCell"
              ? isError
              : isUserBooksError;

    if (loading) {
        return <LoadingIndicator />;
    }

    if (error) {
        return (
            <ErrorState
                message="Oops... Une erreur est survenue lors du chargement de tes livres"
                onRetry={() => {
                    if (activeTab === "favorites") refetchFavorites();
                    else if (mineSubTab === "withCell") refetch();
                    else refetchUserBooks();
                }}
            />
        );
    }

    if (activeTab === "favorites") {
        return (
            <FavoritesList
                activeTab={activeTab}
                onActiveTabChange={setActiveTab}
                mineSubTab={mineSubTab}
                onMineSubTabChange={setMineSubTab}
                favoriteBooks={favoriteBooks ?? []}
            />
        );
    }

    if (mineSubTab !== "withCell") {
        const data = (userBooks ?? []).filter((book) =>
            mineSubTab === "withoutCell"
                ? book.status === "read"
                : book.status !== "read",
        );
        // "Lus" books are read, so rank the most recently read first —
        // ideas have no read_at yet, so they keep the hook's created_at order.
        if (mineSubTab === "withoutCell") {
            data.sort((a, b) =>
                (b.read_at ?? "").localeCompare(a.read_at ?? ""),
            );
        }
        return (
            <UserBooksList
                activeTab={activeTab}
                onActiveTabChange={setActiveTab}
                mineSubTab={mineSubTab}
                onMineSubTabChange={setMineSubTab}
                data={data}
                currentYear={currentYear}
            />
        );
    }

    return (
        <MyGridBooksList
            activeTab={activeTab}
            onActiveTabChange={setActiveTab}
            mineSubTab={mineSubTab}
            onMineSubTabChange={setMineSubTab}
            books={books ?? []}
            bingos={bingos}
            currentYear={currentYear}
            onNavigateHome={() => router.navigate("/")}
        />
    );
}
