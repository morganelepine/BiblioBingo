import {
    createContext,
    ReactNode,
    useContext,
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";
import { signOut as authSignOut } from "../lib/auth";
import { authClient } from "../lib/authClient";
import { cachePersister } from "../query/persistence";
import { queryClient } from "../query/queryClient";
import { applyPendingPushToken } from "./profile/useProfile";

type SessionData = typeof authClient.$Infer.Session;

type AuthState = {
    session: SessionData["session"] | null;
    user: SessionData["user"] | null;
    loading: boolean;
    signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: Readonly<{ children: ReactNode }>) {
    const { data, isPending } = authClient.useSession();
    const userId = data?.user.id ?? null;
    const [hasNoCookie, setHasNoCookie] = useState(false);
    // isPending stays true until the server answers, even once the Expo plugin
    // has restored the stored session, or when there is none to check: don't
    // hold the splash screen for a cold API.
    const loading = isPending && !data && !hasNoCookie;

    useEffect(() => {
        authClient
            .getCookie()
            .then((cookie) => setHasNoCookie(!cookie))
            // Unreadable storage: the server's answer decides.
            .catch(() => undefined);
    }, []);

    // undefined until the stored session is restored: that first value is
    // not a sign-in, only a later change of user is.
    const previousUserId = useRef<string | null | undefined>(undefined);
    useEffect(() => {
        if (loading) return;
        const previous = previousUserId.current;
        previousUserId.current = userId;
        if (previous === undefined || previous === userId) return;
        // Another account (or none): nothing cached may leak across.
        queryClient.clear();
        void cachePersister.removeClient();
        if (userId) void applyPendingPushToken();
    }, [loading, userId]);

    const value: AuthState = useMemo(
        () => ({
            session: data?.session ?? null,
            user: data?.user ?? null,
            loading,
            signOut: authSignOut,
        }),
        [data, loading],
    );

    return (
        <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
    );
}

export function useAuth(): AuthState {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error("useAuth must be used within an AuthProvider");
    }
    return context;
}
