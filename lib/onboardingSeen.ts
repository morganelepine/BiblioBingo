import AsyncStorage from "@react-native-async-storage/async-storage";

const STORAGE_KEY = "onboarding_seen";

export async function hasSeenOnboarding(): Promise<boolean> {
    const value = await AsyncStorage.getItem(STORAGE_KEY);
    return value === "1";
}

export async function markOnboardingSeen(): Promise<void> {
    await AsyncStorage.setItem(STORAGE_KEY, "1");
}
