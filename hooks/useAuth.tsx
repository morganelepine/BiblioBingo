import { Session, User } from "@supabase/supabase-js";
import {
    createContext,
    ReactNode,
    useContext,
    useEffect,
    useMemo,
    useState,
} from "react";
import { signOut as authSignOut } from "../lib/auth";
import { supabase } from "../lib/supabase";
import { queryClient } from "../query/queryClient";
import { applyPendingPushToken } from "./profile/useProfile";

type AuthState = {
    session: Session | null;
    user: User | null;
    loading: boolean;
    signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: Readonly<{ children: ReactNode }>) {
    const [session, setSession] = useState<Session | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        supabase.auth.getSession().then(({ data }) => {
            setSession(data.session);
            setLoading(false);
        });

        const { data: listener } = supabase.auth.onAuthStateChange(
            (event, newSession) => {
                if (event === "SIGNED_IN" || event === "SIGNED_OUT") {
                    queryClient.clear();
                }
                if (event === "SIGNED_IN") {
                    // Fire-and-forget: idempotent server-side (no-op past the first login),
                    // so it's safe to call on every sign-in
                    // rather than only wiring it into the registration flow.
                    void supabase.functions.invoke("grant-starting-cards");
                    void applyPendingPushToken();
                }
                setSession(newSession);
            },
        );

        return () => listener.subscription.unsubscribe();
    }, []);

    const value: AuthState = useMemo(
        () => ({
            session,
            user: session?.user ?? null,
            loading,
            signOut: authSignOut,
        }),
        [session, loading],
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
