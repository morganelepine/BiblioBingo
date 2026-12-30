import { useState } from "react";
import { Alert } from "react-native";
import { reportError } from "../../lib/reportError";
import { seededShuffle } from "../../lib/shuffle";
import { BingoCell, SwapTheme } from "../../types";
import { useDrawSwapThemes, useUseSwapCard } from "./useCards";

const PASSING_THEMES = 6;

type Draw = {
    cell: BingoCell;
    themes: SwapTheme[];
    index: number;
    reel: SwapTheme[];
};

// The theme drawn, some others passing by, then the one shown until now.
function buildReel(
    themes: SwapTheme[],
    index: number,
    previous: SwapTheme | undefined,
): SwapTheme[] {
    const drawn = themes[index];
    const others = themes.filter(
        ({ id }) => id !== drawn.id && id !== previous?.id,
    );
    const passing = seededShuffle(
        others,
        Math.floor(Math.random() * 2 ** 32),
    ).slice(0, PASSING_THEMES);
    return [drawn, ...passing, ...(previous ? [previous] : [])];
}

type Options = {
    /** The theme was changed, and the card spent. */
    onKept: () => void;
    /** Left without keeping any theme. */
    onCancel?: () => void;
};

/** As many draws as wanted for a cell: the "swap" (Bonne pioche) card is only
 * spent once a theme is kept. `sheet` holds the props of SwapDrawModal. */
export function useSwapDraw({ onKept, onCancel }: Options) {
    const drawThemes = useDrawSwapThemes();
    const swapCard = useUseSwapCard();
    const [draw, setDraw] = useState<Draw | null>(null);

    async function start(cell: BingoCell) {
        try {
            const themes = await drawThemes.mutateAsync({ cell });
            if (themes.length === 0) {
                Alert.alert(
                    "Pioche vide",
                    "Il n'y a pas d'autre thème à piocher pour cette case.",
                );
                return;
            }
            setDraw({
                cell,
                themes,
                index: 0,
                reel: buildReel(themes, 0, cell.theme),
            });
        } catch (error) {
            reportError("Error drawing swap themes:", error);
            Alert.alert(
                "Erreur",
                "Impossible de piocher un thème pour cette case.",
            );
        }
    }

    async function keep() {
        if (!draw) return;
        try {
            await swapCard.mutateAsync({
                cell: draw.cell,
                themeId: draw.themes[draw.index].id,
            });
            setDraw(null);
            onKept();
        } catch (error) {
            reportError("Error using swap card:", error);
            Alert.alert("Erreur", "Impossible de changer le thème.");
        }
    }

    function redraw() {
        if (!draw) return;
        const { themes, index } = draw;
        const next = (index + 1) % themes.length;
        setDraw({
            ...draw,
            index: next,
            reel: buildReel(themes, next, themes[index]),
        });
    }

    return {
        start,
        isDrawing: drawThemes.isPending,
        sheet: {
            cell: draw?.cell ?? null,
            reel: draw?.reel ?? null,
            canRedraw: (draw?.themes.length ?? 0) > 1,
            isBusy: swapCard.isPending,
            onKeep: keep,
            onRedraw: redraw,
            onClose: () => {
                setDraw(null);
                onCancel?.();
            },
        },
    };
}
