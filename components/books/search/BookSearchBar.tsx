import { useEffect, useState } from "react";
import {
    ActivityIndicator,
    Image,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import { AntDesign } from "@expo/vector-icons";
import { useDebouncedValue } from "../../../hooks/useDebouncedValue";
import {
    Colors,
    FontFamily,
    FontSize,
    FontWeight,
    Spacing,
} from "../../../constants/theme";
import {
    MIN_BOOK_QUERY_LENGTH as MIN_QUERY_LENGTH,
    useBookByIsbn,
    useBookSearch,
} from "../../../hooks/books/useBookCatalogue";
import type { CatalogueEntry } from "../../../types";
import { SearchBar } from "../../ui/SearchBar";
import { IsbnScannerModal } from "./IsbnScannerModal";

interface BookSearchBarProps {
    onSelect: (entry: CatalogueEntry) => void;
    onNoResults?: (query: string) => void;
    onScanNotFound?: () => void;
}

const SEARCH_DEBOUNCE_MS = 350;

export function BookSearchBar({
    onSelect,
    onNoResults,
    onScanNotFound,
}: Readonly<BookSearchBarProps>) {
    const [query, setQuery] = useState("");
    const [showScanner, setShowScanner] = useState(false);
    const [scannedIsbn, setScannedIsbn] = useState("");
    const [scanNotFound, setScanNotFound] = useState(false);

    const debounced = useDebouncedValue(query.trim(), SEARCH_DEBOUNCE_MS);
    // A cleared field (e.g. after picking a book) hides the results right away.
    const debouncedQuery = query.trim() ? debounced : "";

    const { data: results, isLoading, isError } = useBookSearch(debouncedQuery);

    const { data: scannedBook, isLoading: isScanLoading } =
        useBookByIsbn(scannedIsbn);

    function handleSelect(entry: CatalogueEntry) {
        onSelect(entry);
        setQuery("");
    }

    useEffect(() => {
        if (!scannedIsbn || isScanLoading) return;
        if (scannedBook) {
            onSelect(scannedBook);
        } else {
            setScanNotFound(true);
            onScanNotFound?.();
        }
        setScannedIsbn("");
        // onSelect/onScanNotFound are provided by the parent and may not be
        // stable across renders — only re-run when the scan itself settles.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [scannedIsbn, isScanLoading, scannedBook]);

    const showResults =
        debouncedQuery.length >= MIN_QUERY_LENGTH &&
        (isLoading || (!isError && (results?.length ?? 0) > 0));
    const showError =
        debouncedQuery.length >= MIN_QUERY_LENGTH && !isLoading && isError;
    const showNoResults =
        debouncedQuery.length >= MIN_QUERY_LENGTH &&
        !isLoading &&
        !isError &&
        results?.length === 0;

    useEffect(() => {
        if (showNoResults || showError) onNoResults?.(debouncedQuery);
    }, [showNoResults, showError, debouncedQuery, onNoResults]);

    return (
        <View>
            <SearchBar
                value={query}
                onChangeText={setQuery}
                placeholder="Chercher un livre"
                accessibilityLabel="Rechercher un livre"
                accessibilityHint="Entrez le titre ou l'auteur pour obtenir des suggestions"
                rightAccessory={
                    <TouchableOpacity
                        onPress={() => {
                            setScanNotFound(false);
                            setShowScanner(true);
                        }}
                        accessibilityRole="button"
                        accessibilityLabel="Scanner le code-barre ISBN d'un livre"
                    >
                        <AntDesign
                            name="scan"
                            size={22}
                            color={Colors.inkSubtle}
                        />
                    </TouchableOpacity>
                }
            />

            <IsbnScannerModal
                visible={showScanner}
                onClose={() => setShowScanner(false)}
                onScanned={(isbn) => {
                    setShowScanner(false);
                    setScannedIsbn(isbn);
                }}
            />

            {scanNotFound && (
                <Text style={styles.noResults}>
                    Aucun livre trouvé pour ce code-barre — renseigne-le
                    manuellement ci-dessous ou cherche-le via la barre de
                    recherche.
                </Text>
            )}

            {(isLoading && debouncedQuery.length >= MIN_QUERY_LENGTH) ||
            (isScanLoading && scannedIsbn) ? (
                <ActivityIndicator
                    size="small"
                    color={Colors.inkSubtle}
                    style={styles.loader}
                />
            ) : null}

            {showResults &&
                !isLoading &&
                results?.map((book, index) => (
                    <TouchableOpacity
                        // The position keeps keys unique even if two results share an id.
                        key={`${index}:${resultKey(book)}`}
                        style={styles.resultRow}
                        onPress={() => handleSelect(book)}
                        accessibilityRole="button"
                        accessibilityLabel={[
                            book.title,
                            book.authors[0],
                            book.first_published_year,
                        ]
                            .filter(Boolean)
                            .join(", ")}
                    >
                        {book.cover_url ? (
                            <Image
                                source={{ uri: book.cover_url }}
                                style={styles.thumbnail}
                                accessible={false}
                            />
                        ) : (
                            <View style={styles.thumbnailPlaceholder} />
                        )}
                        <View style={styles.resultText}>
                            <Text style={styles.resultTitle} numberOfLines={1}>
                                {book.title}
                            </Text>
                            {(book.authors.length > 0 ||
                                book.first_published_year) && (
                                <Text
                                    style={styles.resultAuthor}
                                    numberOfLines={1}
                                >
                                    {[
                                        book.authors[0],
                                        book.first_published_year,
                                    ]
                                        .filter(Boolean)
                                        .join(" · ")}
                                </Text>
                            )}
                        </View>
                    </TouchableOpacity>
                ))}

            {showNoResults && (
                <Text style={styles.noResults}>
                    Aucun résultat — renseigne le livre manuellement ci-dessous.
                </Text>
            )}

            {showError && (
                <Text style={styles.noResults} accessibilityRole="alert">
                    Recherche indisponible — renseigne le livre manuellement
                    ci-dessous.
                </Text>
            )}
        </View>
    );
}

function resultKey(entry: CatalogueEntry): string {
    if (entry.work_id) return entry.work_id;
    if (!entry.ref) return entry.title;
    return "isbn13" in entry.ref
        ? entry.ref.isbn13
        : `${entry.ref.source}:${entry.ref.source_id}`;
}

const THUMB_W = 36;
const THUMB_H = 52;

const styles = StyleSheet.create({
    loader: {
        marginTop: Spacing.xs,
    },
    resultRow: {
        flexDirection: "row",
        alignItems: "center",
        gap: Spacing.sm,
        paddingVertical: Spacing.sm,
        borderBottomWidth: 1,
        borderBottomColor: Colors.hairlineSoft,
    },
    thumbnail: {
        width: THUMB_W,
        height: THUMB_H,
        borderRadius: 3,
        backgroundColor: Colors.hairline,
    },
    thumbnailPlaceholder: {
        width: THUMB_W,
        height: THUMB_H,
        borderRadius: 3,
        backgroundColor: Colors.hairline,
    },
    resultText: {
        flex: 1,
        gap: 2,
    },
    resultTitle: {
        fontSize: FontSize.body,
        fontWeight: FontWeight.medium,
        color: Colors.ink,
    },
    resultAuthor: {
        fontFamily: FontFamily.mono,
        fontSize: FontSize.caption,
        color: Colors.inkSubtle,
    },
    noResults: {
        fontSize: FontSize.caption,
        color: Colors.textOrange,
        marginTop: Spacing.xs,
        fontStyle: "italic",
    },
});
