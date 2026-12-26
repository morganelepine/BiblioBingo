import { useIsRestoring } from "@tanstack/react-query";
import { PersistQueryClientProvider } from "@tanstack/react-query-persist-client";
import { Stack, useRouter, useSegments } from "expo-router";
import { StatusBar } from "expo-status-bar";
import * as SplashScreen from "expo-splash-screen";
import * as Sentry from "@sentry/react-native";
import { useEffect } from "react";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { AppAlertHost } from "../components/ui/AppAlertHost";
import { CelebrationHost } from "../components/ui/CelebrationHost";
import { ErrorBoundary } from "../components/ui/ErrorBoundary";
import { ReviewPromptHost } from "../components/ui/ReviewPromptHost";
import { SnowOverlay } from "../components/ui/SnowOverlay";
import { ToastHost } from "../components/ui/ToastHost";
import { UpdateGateHost } from "../components/ui/UpdateGateHost";
import { Colors } from "../constants/theme";
import { AuthProvider, useAuth } from "../hooks/useAuth";
import { isApiConfigured } from "../lib/api";
import { clearLegacySupabaseSession } from "../lib/legacySupabaseSession";
import { configureNotificationHandler } from "../lib/notifications";
import { hasSeenOnboarding } from "../lib/onboardingSeen";
import { preloadImages } from "../lib/preloadImages";
import { getBadgeImages } from "../lib/badgeImages";
import { getReaderStatusImages } from "../lib/readerStatus";
import { getSeason, loadSeasonalModePreference } from "../lib/season";
import { reportError } from "../lib/reportError";
import { persistOptions } from "../query/persistence";
import { queryClient } from "../query/queryClient";

SplashScreen.preventAutoHideAsync();
configureNotificationHandler();
// Fire-and-forget: local storage only, never blocks the launch.
void clearLegacySupabaseSession().catch((error) =>
    reportError("Error clearing the legacy Supabase session:", error),
);

// Fire-and-forget: warms the reader status/badge artwork into expo-image's
// memory cache while the splash/auth screens are up, so they're ready by the
// time the user reaches the profile tab (see lib/preloadImages.ts). Waits for
// the seasonal-mode preference so it warms the artwork actually displayed.
void loadSeasonalModePreference().then(() => {
    const season = getSeason();
    preloadImages([
        ...getReaderStatusImages(season),
        ...Object.values(getBadgeImages(season)),
    ]);
});

Sentry.init({
    dsn: process.env.EXPO_PUBLIC_SENTRY_DSN,

    // Set tracesSampleRate to 1.0 to capture 100% of transactions for performance monitoring.
    // We recommend adjusting this value in production, or using tracesSampler for finer control
    tracesSampleRate: 0,
});

if (!isApiConfigured) {
    Sentry.captureMessage(
        "Missing EXPO_PUBLIC_API_URL — every API call will fail.",
        "fatal",
    );
}

function AuthGuard() {
    const { session, loading } = useAuth();
    const isRestoring = useIsRestoring();
    const segments = useSegments();
    const router = useRouter();

    useEffect(() => {
        if (loading) return;
        let cancelled = false;

        (async () => {
            const inAuthGroup = segments[0] === "(auth)";
            const inResetPassword = segments.at(1) === "reset-password";
            const inOnboarding = segments[0] === "onboarding";

            if (!session && segments[0] === "friends") {
                router.replace("/(auth)/login");
                return;
            }

            const seen = await hasSeenOnboarding();
            if (cancelled) return;

            if (!seen && !inOnboarding) {
                router.replace("/onboarding");
                return;
            }

            if (session && seen && inAuthGroup && !inResetPassword) {
                router.replace("/(tabs)");
            }
        })();

        return () => {
            cancelled = true;
        };
    }, [session, loading, segments]);

    useEffect(() => {
        if (!loading && !isRestoring) {
            SplashScreen.hideAsync();
        }
    }, [loading, isRestoring]);

    return (
        <Stack>
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            <Stack.Screen name="onboarding" options={{ headerShown: false }} />
            <Stack.Screen
                name="(auth)/login"
                options={{ headerShown: false }}
            />
            <Stack.Screen
                name="(auth)/register"
                options={{ headerShown: false }}
            />
            <Stack.Screen
                name="(auth)/reset-password"
                options={{
                    title: "Nouveau mot de passe",
                    headerStyle: { backgroundColor: Colors.canvas },
                    headerTintColor: Colors.ink,
                    headerTitleStyle: { fontWeight: "700" },
                    headerBackButtonDisplayMode: "minimal",
                }}
            />
            <Stack.Screen
                name="(auth)/forgot-password"
                options={{
                    title: "Mot de passe oublié",
                    headerStyle: { backgroundColor: Colors.canvas },
                    headerTintColor: Colors.ink,
                    headerTitleStyle: { fontWeight: "700" },
                    headerBackTitle: "Connexion",
                }}
            />
            <Stack.Screen
                name="bingo/[id]"
                options={{
                    headerStyle: { backgroundColor: Colors.canvas },
                    headerTintColor: Colors.ink,
                    headerTitleStyle: { fontWeight: "700" },
                    headerBackTitle: "Retour",
                }}
            />
            <Stack.Screen
                name="friends/search"
                options={{
                    title: "Ajouter un·e ami·e",
                    headerStyle: { backgroundColor: Colors.canvas },
                    headerTintColor: Colors.ink,
                    headerTitleStyle: { fontWeight: "700" },
                    headerBackTitle: "Retour",
                }}
            />
            <Stack.Screen
                name="book/[id]"
                options={{
                    title: "Fiche du livre",
                    headerStyle: { backgroundColor: Colors.canvas },
                    headerTintColor: Colors.ink,
                    headerTitleStyle: { fontWeight: "700" },
                    headerBackTitle: "Retour",
                }}
            />
            <Stack.Screen
                name="reading-timer"
                options={{
                    headerShown: false,
                    presentation: "fullScreenModal",
                    animation: "slide_from_bottom",
                }}
            />
            <Stack.Screen
                name="friends/[id]"
                options={{
                    headerStyle: { backgroundColor: Colors.canvas },
                    headerTintColor: Colors.ink,
                    headerTitleStyle: { fontWeight: "700" },
                    headerBackTitle: "Retour",
                }}
            />
        </Stack>
    );
}

function RootLayout() {
    return (
        <SafeAreaProvider>
            <StatusBar style="dark" translucent backgroundColor="transparent" />
            <ErrorBoundary>
                <PersistQueryClientProvider
                    client={queryClient}
                    persistOptions={persistOptions}
                >
                    <AuthProvider>
                        <AuthGuard />
                        <SnowOverlay />
                        <AppAlertHost />
                        <ToastHost />
                        <CelebrationHost />
                        <ReviewPromptHost />
                        <UpdateGateHost />
                    </AuthProvider>
                </PersistQueryClientProvider>
            </ErrorBoundary>
        </SafeAreaProvider>
    );
}

export default Sentry.wrap(RootLayout);
