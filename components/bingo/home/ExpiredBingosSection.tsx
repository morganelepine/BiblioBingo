import { CollapsibleSection } from "../../ui/CollapsibleSection";
import { Bingo } from "../../../types";
import { BingoCard } from "./BingoCard";

type Props = {
    bingos: Bingo[];
    onPress: (bingo: Bingo) => void;
};

export function ExpiredBingosSection({ bingos, onPress }: Readonly<Props>) {
    return (
        <CollapsibleSection label="les grilles expirées" count={bingos.length}>
            {bingos.map((bingo) => (
                <BingoCard key={bingo.id} bingo={bingo} onPress={onPress} />
            ))}
        </CollapsibleSection>
    );
}
