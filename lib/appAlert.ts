export type AppAlertButton = {
    text: string;
    onPress?: () => void;
    style?: "default" | "cancel";
};

export type AppAlertState = {
    title: string;
    message?: string;
    buttons: AppAlertButton[];
} | null;

type Listener = (state: AppAlertState) => void;

let currentState: AppAlertState = null;
let listeners: Listener[] = [];

function notify() {
    listeners.forEach((listener) => listener(currentState));
}

function alert(
    title: string,
    message?: string,
    buttons: AppAlertButton[] = [{ text: "OK" }],
) {
    currentState = { title, message, buttons };
    notify();
}

export function hideAppAlert() {
    currentState = null;
    notify();
}

export function subscribeAppAlert(listener: Listener): () => void {
    listeners.push(listener);
    listener(currentState);
    return () => {
        listeners = listeners.filter((l) => l !== listener);
    };
}

/** Drop-in styled replacement for React Native's `Alert.alert`. */
export const AppAlert = { alert };
