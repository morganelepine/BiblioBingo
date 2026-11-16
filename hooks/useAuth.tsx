import {
    createContext,
    ReactNode,
    useContext,
    useEffect,
    useMemo,
    useRef,
} from "react";
import { signOut as authSignOut } from "../lib/auth";
import { authClient } from "../lib/authClient";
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

    // undefined until the stored session is restored: that first value is
    // not a sign-in, only a later change of user is.
    const previousUserId = useRef<string | null | undefined>(undefined);
    useEffect(() => {
        if (isPending) return;
        const previous = previousUserId.current;
        previousUserId.current = userId;
        if (previous === undefined || previous === userId) return;
        // Another account (or none): nothing cached may leak across.
        queryClient.clear();
        if (userId) void applyPendingPushToken();
    }, [isPending, userId]);

    const value: AuthState = useMemo(
        () => ({
            session: data?.session ?? null,
            user: data?.user ?? null,
            loading: isPending,
            signOut: authSignOut,
        }),
        [data, isPending],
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
