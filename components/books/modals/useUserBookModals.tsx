import { useState } from "react";
import type { UserBook } from "../../../types";
import { AddUserBookModal, type AddUserBookConfig } from "./AddUserBookModal";
import { ApplyUserBookModal } from "./ApplyUserBookModal";
import { UserBookDetailModal } from "./UserBookDetailModal";

type Options = {
    /** The cell an idea is pinned to, shown in the detail modal. */
    linkedLabelOf?: (cellId?: string) => string | undefined;
};

/**
 * The library book's detail, form and "assign to a cell" modals, chained:
 * the detail opens the form or the assignment, and the form can hand over
 * to the assignment. Render `modals` once; open them with the setters.
 */
export function useUserBookModals({ linkedLabelOf }: Options = {}) {
    const [detail, setDetail] = useState<UserBook | null>(null);
    const [form, setForm] = useState<AddUserBookConfig | null>(null);
    const [applying, setApplying] = useState<UserBook | null>(null);

    function fromDetail(open: (book: UserBook) => void) {
        if (detail) open(detail);
        setDetail(null);
    }

    const modals = (
        <>
            <UserBookDetailModal
                userBook={detail}
                linkedLabel={linkedLabelOf?.(detail?.linked_cell_id)}
                onClose={() => setDetail(null)}
                onEdit={() =>
                    fromDetail((book) =>
                        setForm({ status: book.status, userBook: book }),
                    )
                }
                onApply={() => fromDetail(setApplying)}
                onFinish={() =>
                    fromDetail((book) =>
                        setForm({ status: "read", userBook: book }),
                    )
                }
            />
            <AddUserBookModal
                config={form}
                onClose={() => setForm(null)}
                onSavedForAssign={(book) => {
                    setForm(null);
                    setApplying(book);
                }}
            />
            <ApplyUserBookModal
                userBook={applying}
                onClose={() => setApplying(null)}
            />
        </>
    );

    return {
        showDetail: setDetail,
        showForm: setForm,
        showApply: setApplying,
        modals,
    };
}
