import { useQuery } from "@tanstack/react-query";
import { api } from "../../lib/api";
import { seededShuffle, uuidToSeed } from "../../lib/shuffle";
import { PERSISTED_QUERY } from "../../query/persistence";
import { Bingo, BingoCell, GridSize, Theme } from "../../types";

export const GUEST_BINGO_QUERY_KEY = ["bingos", "guest-template"] as const;

// GET /templates/guest: cells already sorted by position.
type GuestTemplate = {
    id: string;
    title: string;
    grid_size: GridSize;
    created_at: string;
    updated_at?: string;
    cells: { position: number; theme_id: string; theme: Theme }[];
};

/**
 * The base "constant" reading challenge shown to signed-out visitors on the Bingos tab.
 * null when no edition is in force.
 */
export function useGuestBingoTemplate() {
    return useQuery({
        ...PERSISTED_QUERY,
        queryKey: GUEST_BINGO_QUERY_KEY,
        queryFn: async (): Promise<Bingo | null> => {
            const template = await api<GuestTemplate | null>(
                "GET",
                "/templates/guest",
            );
            if (!template) return null;

            return {
                id: template.id,
                user_id: "",
                template_id: template.id,
                title: template.title,
                grid_size: template.grid_size,
                kind: "constant",
                created_at: template.created_at,
                updated_at: template.updated_at,
                cells: seededShuffle(
                    template.cells.map(
                        (cell): BingoCell => ({
                            id: `guest-${cell.position}`,
                            user_bingo_id: "guest",
                            position: cell.position,
                            theme_id: cell.theme_id,
                            theme: cell.theme,
                            completed: false,
                        }),
                    ),
                    uuidToSeed(template.id),
                ),
            };
        },
    });
}
