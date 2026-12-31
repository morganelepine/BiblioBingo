import { usePreventRemove } from "@react-navigation/native";
import { useNavigation } from "expo-router";
import { useCallback, useRef } from "react";
import { AppAlert } from "../lib/appAlert";
import { useAuth } from "./useAuth";

type Options = {
    hasChanges: boolean;
    /** Leaving waits for the answer, which navigates by itself. */
    isSaving: boolean;
};

/**
 * Asks before the screen is left (back button, swipe) with unsaved changes.
 * Navigate through the returned function once they are saved.
 */
export function useConfirmLeave({ hasChanges, isSaving }: Options) {
    const navigation = useNavigation();
    const { session } = useAuth();
    const isSaved = useRef(false);

    // Signed out (expired session), the redirection to the login must go through.
    usePreventRemove(!!session && (hasChanges || isSaving), ({ data }) => {
        const leave = () => navigation.dispatch(data.action);
        if (isSaved.current) {
            leave();
            return;
        }
        if (isSaving) return;
        AppAlert.alert(
            "Quitter sans enregistrer ?",
            "Tes changements seront perdus.",
            [
                { text: "Rester ici" },
                { text: "Quitter", style: "cancel", onPress: leave },
            ],
        );
    });

    return useCallback((navigate: () => void) => {
        isSaved.current = true;
        navigate();
    }, []);
}
