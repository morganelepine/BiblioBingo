import { supabase } from "./supabase";

const AUTH_ERROR_MESSAGES: Record<string, string> = {
    "Invalid login credentials": "Email ou mot de passe incorrect.",
    "Email not confirmed":
        "Veuillez confirmer votre email avant de vous connecter.",
    "User already registered": "Un compte existe déjà avec cet email.",
    "Password should be at least 10 characters":
        "Le mot de passe doit contenir au moins 10 caractères.",
    "Unable to validate email address: invalid format":
        "Adresse email invalide.",
    "Email rate limit exceeded": "Trop de tentatives. Réessayez plus tard.",
    "Invalid email or password": "Email ou mot de passe incorrect.",
    "For security purposes, you can only request this after 8 seconds.":
        "Pour des raisons de sécurité, vous ne pourrez effectuer cette demande qu'après 8 secondes.",
    "New password should be different from the old password":
        "Le nouveau mot de passe doit être différent de l'ancien mot de passe.",
    "Network request failed":
        "Impossible de se connecter au serveur. Vérifiez votre connexion internet.",
};

export function translateAuthError(error: unknown): string {
    if (!(error instanceof Error)) return "Une erreur est survenue.";
    for (const [key, msg] of Object.entries(AUTH_ERROR_MESSAGES)) {
        if (error.message.toLowerCase().includes(key.toLowerCase())) return msg;
    }
    return error.message;
}

export async function signInWithEmail(email: string, password: string) {
    const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
    });
    if (error) throw error;
    return data;
}

export async function signUpWithEmail(
    email: string,
    password: string,
    redirectTo: string,
) {
    const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { emailRedirectTo: redirectTo },
    });
    if (error) throw error;
    return data;
}

export async function resetPasswordForEmail(email: string, redirectTo: string) {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo,
    });
    if (error) throw error;
}

export async function updatePassword(password: string) {
    const { error } = await supabase.auth.updateUser({ password });
    if (error) throw error;
}

export async function signOut() {
    const { error } = await supabase.auth.signOut();
    if (error) {
        // Global sign-out failed (e.g. account deleted); clear local session anyway
        await supabase.auth.signOut({ scope: "local" });
    }
}
