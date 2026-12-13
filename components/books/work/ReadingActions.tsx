import { useState } from "react";
import { useBingosQuery } from "../../../hooks/bingos/useBingos";
import { useConfirmDeleteCell } from "../../../hooks/bingos/useConfirmDeleteCell";
import { useConfirmDeleteUserBook } from "../../../hooks/books/useConfirmDeleteUserBook";
import { useReadingStatusActions } from "../../../hooks/books/useReadingStatusActions";
import { useUserBooksQuery } from "../../../hooks/books/useUserBooks";
import type { BingoCell, UserBook } from "../../../types";
import { LogCellModal } from "../../bingo/detail/LogCellModal";
import { ActionSheet, type SheetAction } from "../../ui/ActionSheet";
import {
    AddUserBookModal,
    type AddUserBookConfig,
} from "../modals/AddUserBookModal";
import { ApplyUserBookModal } from "../modals/ApplyUserBookModal";
import { MoveBookModal } from "../modals/MoveBookModal";

export type ReadingRef = { kind: "cell" | "userBook"; id: string };

type Props = {
    reading: ReadingRef | null;
    onClose: () => void;
};

// The actions the library's detail modals offer, for one reading of the page.
// They work on the full rows the rest of the app already caches.
export function ReadingActions({ reading, onClose }: Readonly<Props>) {
    const { data: bingos } = useBingosQuery();
    const { data: userBooks } = useUserBooksQuery();
    const confirmDeleteCell = useConfirmDeleteCell();
    const deleteUserBook = useConfirmDeleteUserBook();
    const readingStatus = useReadingStatusActions();
    const [editingCell, setEditingCell] = useState<BingoCell | null>(null);
    const [movingCell, setMovingCell] = useState<BingoCell | null>(null);
    const [editingUserBook, setEditingUserBook] =
        useState<AddUserBookConfig | null>(null);
    const [applyingUserBook, setApplyingUserBook] = useState<UserBook | null>(
        null,
    );

    const cell =
        reading?.kind === "cell"
            ? bingos
                  ?.flatMap((bingo) => bingo.cells)
                  .find((c) => c.id === reading.id)
            : undefined;
    const userBook =
        reading?.kind === "userBook"
            ? userBooks?.find((book) => book.id === reading.id)
            : undefined;

    let actions: SheetAction[] = [];
    if (cell) {
        actions = [
            {
                label: "Modifier",
                icon: "create-outline",
                onPress: () => setEditingCell(cell),
            },
            {
                label: "Changer de case",
                icon: "swap-horizontal-outline",
                onPress: () => setMovingCell(cell),
            },
            {
                label: "Supprimer",
                icon: "trash-outline",
                destructive: true,
                onPress: () => confirmDeleteCell(cell),
            },
        ];
    } else if (userBook) {
        actions = [
            ...readingStatusActions(userBook),
            {
                label: "Assigner à une case",
                icon: "grid-outline",
                onPress: () => setApplyingUserBook(userBook),
            },
            {
                label: "Modifier",
                icon: "create-outline",
                onPress: () =>
                    setEditingUserBook({ status: userBook.status, userBook }),
            },
            {
                label: "Supprimer",
                icon: "trash-outline",
                destructive: true,
                onPress: () => deleteUserBook.confirm(userBook),
            },
        ];
    }

    function readingStatusActions(book: UserBook): SheetAction[] {
        if (book.status === "idea") {
            return [
                {
                    label: "Commencer la lecture",
                    icon: "book-outline",
                    onPress: () => readingStatus.start(book),
                },
            ];
        }
        if (book.status === "reading") {
            return [
                {
                    label: "Je l'ai fini",
                    icon: "checkmark",
                    onPress: () =>
                        setEditingUserBook({ status: "read", userBook: book }),
                },
                {
                    label: "Mettre de côté",
                    icon: "pause-outline",
                    onPress: () => readingStatus.setAside(book),
                },
            ];
        }
        return [];
    }

    return (
        <>
            <ActionSheet
                visible={actions.length > 0}
                title="Cette lecture"
                actions={actions}
                onClose={onClose}
            />
            <LogCellModal
                cell={editingCell}
                bingo={bingos?.find((b) => b.id === editingCell?.user_bingo_id)}
                onClose={() => setEditingCell(null)}
            />
            <MoveBookModal
                sourceCell={movingCell}
                onClose={() => setMovingCell(null)}
            />
            <AddUserBookModal
                config={editingUserBook}
                onClose={() => setEditingUserBook(null)}
                onSavedForAssign={(book) => {
                    setEditingUserBook(null);
                    setApplyingUserBook(book);
                }}
            />
            <ApplyUserBookModal
                userBook={applyingUserBook}
                onClose={() => setApplyingUserBook(null)}
            />
        </>
    );
}
