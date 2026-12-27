import { Bingo } from "../../../types";
import { CollapsibleSection } from "../../ui/CollapsibleSection";
import { BingoCardGrid } from "./BingoCardGrid";

type Props = {
    bingos: Bingo[];
    onPress: (bingo: Bingo) => void;
    /** id → color, from assignBlockColorsByOrder over the full active+expired
     * sequence, so an expired grid keeps the same color it had while active. */
    accentByBingoId: Map<string, string>;
};

export function ExpiredBingosSection(props: Readonly<Props>) {
    return (
        <CollapsibleSection
            label="les grilles expirées"
            count={props.bingos.length}
        >
            <BingoCardGrid {...props} />
        </CollapsibleSection>
    );
}
