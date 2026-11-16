import AsyncStorage from "@react-native-async-storage/async-storage";

// supabase-js kept its session (and PKCE verifier) under "sb-<project>-auth-token…".
// Inert since the move to the API: removed once at launch so no account's
// tokens linger on the device. Can go away once every install has run it.
const LEGACY_KEY = /^sb-.+-auth-token/;

export async function clearLegacySupabaseSession(): Promise<void> {
    const keys = await AsyncStorage.getAllKeys();
    const legacy = keys.filter((key) => LEGACY_KEY.test(key));
    if (legacy.length) await AsyncStorage.multiRemove(legacy);
}
