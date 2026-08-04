import AsyncStorage from "@react-native-async-storage/async-storage";

function storageKey(userId: string): string {
    return `onboarding_seen:${userId}`;
}

export async function hasSeenOnboarding(userId: string): Promise<boolean> {
    const value = await AsyncStorage.getItem(storageKey(userId));
    return value === "1";
}

export async function markOnboardingSeen(userId: string): Promise<void> {
    await AsyncStorage.setItem(storageKey(userId), "1");
}
