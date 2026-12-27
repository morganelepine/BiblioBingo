import { View } from "react-native";
import {
    getCalendarSeason,
    setSeasonalModeEnabled,
    useSeason,
} from "../../../lib/season";
import { PreferenceSwitch } from "../../ui/PreferenceSwitch";
import { SectionCard } from "../sections/SectionCard";
import { Text } from "../../ui/Text";

export function SeasonalModeSection() {
    const enabled = useSeason() !== null;

    if (getCalendarSeason() !== "christmas") return null;

    return (
        <SectionCard
            label="Activation du mode Noël"
            accessibilityLabel="Activer le mode Noël"
            inline
        >
            <PreferenceSwitch
                value={enabled}
                onValueChange={(value) => void setSeasonalModeEnabled(value)}
                accessibilityLabel="Afficher la neige et les visuels de Noël"
            />
        </SectionCard>
    );
}
