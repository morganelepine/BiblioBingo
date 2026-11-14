export type PushMessage = { to: string; title: string; body: string };
export type PushResult = { success: true } | { success: false; error: string };

// Sends push notifications, one result per message, in the same order.
// Injected into the services that send, so tests never reach Expo.
export type PushSender = (messages: PushMessage[]) => Promise<PushResult[]>;

const EXPO_PUSH_URL = "https://exp.host/--/api/v2/push/send";
// Expo's limit per request.
const BATCH_SIZE = 100;

type ExpoTicket = { status: "ok" | "error"; message?: string };

async function sendBatch(messages: PushMessage[]): Promise<PushResult[]> {
    const response = await fetch(EXPO_PUSH_URL, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
        },
        body: JSON.stringify(messages),
    });
    if (!response.ok) {
        return messages.map(() => ({
            success: false,
            error: `HTTP ${response.status}`,
        }));
    }
    const { data } = (await response.json()) as { data?: ExpoTicket[] };
    return messages.map((_, index) => {
        const ticket = data?.[index];
        return ticket?.status === "ok"
            ? { success: true }
            : {
                  success: false,
                  error: ticket?.message ?? "unknown Expo push error",
              };
    });
}

// One request per 100 messages; with today's user count, a single one.
export const sendExpoPush: PushSender = async (messages) => {
    const batches = Array.from(
        { length: Math.ceil(messages.length / BATCH_SIZE) },
        (_, index) =>
            messages.slice(index * BATCH_SIZE, (index + 1) * BATCH_SIZE),
    );
    return (await Promise.all(batches.map(sendBatch))).flat();
};
