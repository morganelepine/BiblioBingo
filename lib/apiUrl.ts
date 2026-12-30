import Constants from "expo-constants";

const LAN_HOST = /^http:\/\/(?:10|192\.168|172\.(?:1[6-9]|2\d|3[01]))\.[\d.]+(?=[:/]|$)/;
const IPV4 = /^\d{1,3}(?:\.\d{1,3}){3}$/;

// The computer's LAN IP changes with the network: in dev, a local API is
// reached on the address Expo was just loaded from. A remote API, a tunnel or
// localhost (an Android emulator only forwards Expo's port) keep the .env value.
function resolveApiUrl(): string {
    const configured = process.env.EXPO_PUBLIC_API_URL ?? "";
    if (!__DEV__) return configured;
    const host = Constants.expoConfig?.hostUri?.split(":")[0] ?? "";
    if (!IPV4.test(host) || host.startsWith("127.")) return configured;
    return configured.replace(LAN_HOST, `http://${host}`);
}

export const API_URL = resolveApiUrl();
