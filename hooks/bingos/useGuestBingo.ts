import { useQuery } from "@tanstack/react-query";
import { pick } from "../../lib/pick";
import { seededShuffle, uuidToSeed } from "../../lib/shuffle";
import { supabase } from "../../lib/supabase";
import { Bingo, BingoCell, Theme } from "../../types";

export const GUEST_BINGO_QUERY_KEY = ["bingos", "guest-template"] as const;

type RawTemplateCell = {
    position: number;
    theme_id: string;
    themes?: Theme | Theme[] | null;
};

type RawTemplateRow = {
    id: string;
    title: string;
    grid_size: 3 | 6 | 9 | 12 | 24 | 36 | 48 | 60;
    created_at: string;
    updated_at?: string;
    bingo_template_cells: RawTemplateCell[];
};

const GUEST_TEMPLATE_SELECT =
    "id, title, grid_size, created_at, updated_at, bingo_template_cells(position, theme_id, themes(*))";

/**
 * The base "constant" reading challenge shown to signed-out visitors on the Bingos tab.
 */
export function useGuestBingoTemplate() {
    return useQuery({
        queryKey: GUEST_BINGO_QUERY_KEY,
        queryFn: async (): Promise<Bingo | null> => {
            const { data, error } = await supabase
                .from("bingo_templates")
                .select(GUEST_TEMPLATE_SELECT)
                .eq("kind", "constant")
                .eq("grid_size", 12)
                .is("archived_at", null)
                .limit(1)
                .maybeSingle();

            if (error) throw error;
            if (!data) return null;

            const template = data as RawTemplateRow;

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
                    [...template.bingo_template_cells]
                        .sort((a, b) => a.position - b.position)
                        .map(
                            (cell): BingoCell => ({
                                id: `guest-${cell.position}`,
                                user_bingo_id: "guest",
                                position: cell.position,
                                theme_id: cell.theme_id,
                                themes: pick(cell.themes),
                                completed: false,
                            }),
                        ),
                    uuidToSeed(template.id),
                ),
            };
        },
    });
}
