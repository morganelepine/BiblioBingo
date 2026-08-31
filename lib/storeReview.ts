import { Linking } from "react-native";
import * as StoreReview from "expo-store-review";
import { reportError } from "./reportError";

/**
 * Opens the native App Store / Play Store review sheet,
 * if the platform supports it (see StoreReview.hasAction —
 * false on web, or on Android <5.0 without a configured Play Store URL).
 * Silent no-op otherwise: this is only ever called right after the user
 * has told us they're enjoying the app (see ReviewPromptModal),
 * so there's nothing useful to fall back to if the native sheet isn't available.
 */
export async function requestStoreReview() {
    try {
        if (await StoreReview.hasAction()) {
            await StoreReview.requestReview();
        }
    } catch (error) {
        reportError("Error requesting store review:", error);
    }
}

export async function openStoreListing() {
    const url = StoreReview.storeUrl();
    if (!url) {
        reportError(
            "Error opening store listing:",
            new Error("No store URL configured for this platform"),
        );
        return;
    }
    try {
        await Linking.openURL(url);
    } catch (error) {
        reportError("Error opening store listing:", error);
    }
}
