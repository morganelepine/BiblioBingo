import { Alert } from "react-native";
import { reportError } from "../../lib/reportError";
import type { UserBook } from "../../types";
import { useDeleteUserBook } from "./useUserBooks";

/** Asks, then deletes a library book (an idea is also unpinned from its cell). */
export function useConfirmDeleteUserBook() {
    const deleteUserBook = useDeleteUserBook();

    const confirm = (userBook: UserBook, onDeleted?: () => void) => {
        Alert.alert("Supprimer", `Supprimer « ${userBook.book_title} » ?`, [
            {
                text: "Supprimer",
                onPress: async () => {
                    try {
                        await deleteUserBook.mutateAsync({ id: userBook.id });
                        onDeleted?.();
                    } catch (error) {
                        reportError("Error deleting user book:", error);
                        Alert.alert(
                            "Erreur",
                            "Impossible de supprimer ce livre.",
                        );
                    }
                },
            },
            { text: "Annuler", style: "cancel" },
        ]);
    };
    return { confirm, isPending: deleteUserBook.isPending };
}
