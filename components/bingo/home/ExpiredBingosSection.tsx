import { CollapsibleSection } from "../../ui/CollapsibleSection";
import { Colors } from "../../../constants/theme";
import { Bingo } from "../../../types";
import { BingoCard } from "./BingoCard";

type Props = {
    bingos: Bingo[];
    onPress: (bingo: Bingo) => void;
    /** id → background color, from assignBlockColorsByOrder over the full
     * active+expired sequence, so an expired grid keeps the same color it
     * had while active. */
    accentByBingoId: Map<string, string>;
};

export function ExpiredBingosSection({
    bingos,
    onPress,
    accentByBingoId,
}: Readonly<Props>) {
    return (
        <CollapsibleSection label="les grilles expirées" count={bingos.length}>
            {bingos.map((bingo) => (
                <BingoCard
                    key={bingo.id}
                    bingo={bingo}
                    onPress={onPress}
                    accent={accentByBingoId.get(bingo.id) ?? Colors.blockMauve}
                />
            ))}
        </CollapsibleSection>
    );
}
