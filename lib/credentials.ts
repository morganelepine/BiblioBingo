import * as SecureStore from "expo-secure-store";

const KEY_EMAIL = "saved_email";
const KEY_PASSWORD = "saved_password";

export async function saveCredentials(email: string, password: string) {
    await SecureStore.setItemAsync(KEY_EMAIL, email);
    await SecureStore.setItemAsync(KEY_PASSWORD, password);
}

export async function loadCredentials(): Promise<{
    email: string;
    password: string;
} | null> {
    const email = await SecureStore.getItemAsync(KEY_EMAIL);
    const password = await SecureStore.getItemAsync(KEY_PASSWORD);
    if (email && password) return { email, password };
    return null;
}

export async function clearCredentials() {
    await SecureStore.deleteItemAsync(KEY_EMAIL);
    await SecureStore.deleteItemAsync(KEY_PASSWORD);
}
