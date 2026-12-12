import { useRouter } from "expo-router";

/** Opens the work page of a catalogue edition; false for a free-text book. */
export function useOpenBookPage() {
    const router = useRouter();
    return (bookId: string | null | undefined): boolean => {
        if (!bookId) return false;
        router.push(`/book/${bookId}`);
        return true;
    };
}
