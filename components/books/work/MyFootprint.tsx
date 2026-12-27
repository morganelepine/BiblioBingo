import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Text } from "../../ui/Text";
import { Colors, Spacing } from "../../../constants/theme";
import {
    countReadingDays,
    formatDuration,
    formatNumericDate,
} from "../../../lib/date";
import { plural } from "../../../lib/plural";
import type { BookPage, UserBookStatus } from "../../../types";
import { DetailRow } from "../../ui/DetailRow";
import { ReadingActions, type ReadingRef } from "./ReadingActions";
import { ReadingActionsButton, ReadingCard } from "./ReadingCard";
import { InfoRows } from "./InfoRows";
import { ReadingProgressPanel } from "./ReadingProgressPanel";
import { WorkRating } from "./WorkRating";
import { workTextStyles } from "./workTextStyles";
import { SectionCard } from "../../ui/SectionCard";

type Props = Pick<
    BookPage,
    "book_id" | "my_cells" | "my_user_books" | "my_reading_time"
>;

const ASLEEP_CAT = require("../../../assets/cats/asleep.png");

// Not read yet: one line instead of the grid and date tiles.
const UNREAD_TEXT: Record<Exclude<UserBookStatus, "read">, string> = {
    reading: "En cours de lecture",
    idea: "J'aimerais le lire",
};

function dateTile(readAt: string | null) {
    return {
        label: "Date",
        value: readAt ? formatNumericDate(readAt) : "—",
        color: Colors.blockPeriwinkle,
    };
}

// How long the reading took, when it was started from the app.
function durationTiles(startedAt?: string | null, readAt?: string | null) {
    if (!startedAt || !readAt) return [];
    const days = countReadingDays(startedAt, readAt);
    return [
        {
            label: "Lu en",
            value: plural(days, "jour"),
            color: Colors.blockLavender,
        },
    ];
}

function getCornerReading(
    cells: Props["my_cells"],
    userBooks: Props["my_user_books"],
    inProgress?: { id: string },
): ReadingRef | null {
    if (inProgress) return { kind: "userBook", id: inProgress.id };
    if (cells.length + userBooks.length !== 1) return null;
    return cells[0]
        ? { kind: "cell", id: cells[0].id }
        : { kind: "userBook", id: userBooks[0].id };
}

export function MyFootprint({
    book_id,
    my_cells,
    my_user_books,
    my_reading_time,
}: Readonly<Props>) {
    const router = useRouter();
    const [reading, setReading] = useState<ReadingRef | null>(null);
    const isEmpty = my_cells.length === 0 && my_user_books.length === 0;

    // The API keeps one rating and one note per work, on every read reading.
    const readBooks = my_user_books.filter((book) => book.status === "read");
    const review = my_cells[0] ?? readBooks[0];
    const readingTime = my_reading_time
        ? formatDuration(my_reading_time.seconds)
        : undefined;
    // The book in progress shows its reading time with its progress.
    const inProgress = my_user_books.find(
        (book) => book.status === "reading" && book.current_page != null,
    );
    const showsProgress = !!inProgress;
    // Actions in the section's corner, for the content to take the full width:
    // those of the progress, or of the only reading there is.
    const cornerReading = getCornerReading(my_cells, my_user_books, inProgress);

    return (
        <SectionCard
            label="Mon empreinte"
            action={
                cornerReading ? (
                    <ReadingActionsButton
                        onPress={() => setReading(cornerReading)}
                    />
                ) : null
            }
        >
            {isEmpty ? (
                <View style={styles.empty}>
                    <Image
                        source={ASLEEP_CAT}
                        style={styles.cat}
                        contentFit="contain"
                        cachePolicy="memory"
                        accessible={false}
                    />
                    <Text style={[workTextStyles.muted, styles.emptyText]}>
                        Tu n'as pas encore noté ce livre. Il t'attend peut-être
                        sur une case ?
                    </Text>
                </View>
            ) : (
                <View style={styles.list}>
                    {review ? (
                        <WorkRating
                            bookId={book_id}
                            rating={review.book_rating}
                        />
                    ) : null}
                    {my_cells.map((cell) => (
                        <ReadingCard
                            key={cell.id}
                            onActions={
                                cornerReading?.id === cell.id
                                    ? undefined
                                    : () =>
                                          setReading({
                                              kind: "cell",
                                              id: cell.id,
                                          })
                            }
                            tiles={[
                                {
                                    label: "Grille",
                                    value: cell.user_bingo_title,
                                    color: Colors.blockSky,
                                },
                                dateTile(cell.read_at),
                                ...durationTiles(cell.started_at, cell.read_at),
                            ]}
                            side={{
                                label: "Thème",
                                value: cell.theme_label,
                                color: Colors.blockSalmon,
                            }}
                            onPress={() =>
                                router.push(`/bingo/${cell.user_bingo_id}`)
                            }
                            pressLabel={`Ouvrir la grille ${cell.user_bingo_title}`}
                        />
                    ))}
                    {my_user_books.map((userBook) => {
                        const onActions =
                            cornerReading?.id === userBook.id
                                ? undefined
                                : () =>
                                      setReading({
                                          kind: "userBook",
                                          id: userBook.id,
                                      });
                        const { current_page } = userBook;
                        if (
                            userBook.status === "reading" &&
                            current_page != null
                        ) {
                            return (
                                <ReadingCard key={userBook.id}>
                                    <ReadingProgressPanel
                                        reading={{ ...userBook, current_page }}
                                        readingTime={readingTime}
                                    />
                                </ReadingCard>
                            );
                        }
                        return userBook.status === "read" ? (
                            <ReadingCard
                                key={userBook.id}
                                onActions={onActions}
                                tiles={[
                                    {
                                        label: "Grille",
                                        value: "Hors grille",
                                        color: Colors.blockSky,
                                    },
                                    dateTile(userBook.read_at),
                                    ...durationTiles(
                                        userBook.started_at,
                                        userBook.read_at,
                                    ),
                                ]}
                            />
                        ) : (
                            <ReadingCard
                                key={userBook.id}
                                text={UNREAD_TEXT[userBook.status]}
                                onActions={onActions}
                            />
                        );
                    })}
                    {readingTime && !showsProgress ? (
                        <InfoRows rows={[["Temps de lecture", readingTime]]} />
                    ) : null}
                    {review?.book_note ? (
                        <DetailRow
                            label="Mon avis privé"
                            value={review.book_note}
                            quote
                        />
                    ) : null}
                </View>
            )}
            <ReadingActions
                reading={reading}
                onClose={() => setReading(null)}
            />
        </SectionCard>
    );
}

const styles = StyleSheet.create({
    list: { gap: Spacing.sm },
    empty: { alignItems: "center", gap: Spacing.xs },
    emptyText: { textAlign: "center" },
    cat: { width: 104, height: 78 },
});
