import { Session, User } from "@supabase/supabase-js";
import { useEffect, useState } from "react";
import { signOut as authSignOut } from "../lib/auth";
import { supabase } from "../lib/supabase";
import { queryClient } from "../query/queryClient";

type AuthState = {
    session: Session | null;
    user: User | null;
    loading: boolean;
    signOut: () => Promise<void>;
};

export function useAuth(): AuthState {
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
                }
                setSession(newSession);
            },
        );

        return () => listener.subscription.unsubscribe();
    }, []);

    return {
        session,
        user: session?.user ?? null,
        loading,
        signOut: authSignOut,
    };
}
