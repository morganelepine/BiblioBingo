import { Image } from "expo-image";
import { StyleSheet, TouchableOpacity } from "react-native";
import { BorderRadius, Colors, Spacing } from "../../../constants/theme";
import { getEditionYear } from "../../../lib/date";
import { useSeason } from "../../../lib/season";
import { Bingo } from "../../../types";
import { CardHeader } from "./CardHeader";
import { ProgressBar, progressBarStyles } from "./ProgressBar";
import { CardCaption } from "./CardCaption";
import { PillBadge, pillBadgeStyles } from "../../ui/PillBadge";

type Props = {
    mainBingo?: Bingo;
    onPress: () => void;
};

export function GlobalBingoCard({ mainBingo, onPress }: Readonly<Props>) {
    const completed = mainBingo
        ? mainBingo.cells.filter((c) => c.completed).length
        : 0;
    const total = mainBingo ? mainBingo.grid_size : 0;
    const progress = total > 0 ? completed / total : 0;

    const year = getEditionYear(mainBingo?.valid_from);
    const title = mainBingo ? mainBingo.title : `Le challenge ${year}`;
    const a11yLabel = `${title}, ${completed} sur ${total} cases complétées`;
    const season = useSeason();

    return (
        <TouchableOpacity
            style={styles.card}
            onPress={onPress}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel={a11yLabel}
        >
            {season === "christmas" && (
                <Image
                    source={require("../../../assets/seasonal/main-card-snow.png")}
                    style={styles.background}
                    contentFit="cover"
                    cachePolicy="memory"
                    accessible={false}
                />
            )}

            <PillBadge
                label={`Challenge ${year}`}
                tone="onDark"
                style={pillBadgeStyles.leading}
            />

            <CardHeader
                title={title}
                progress={progress}
                titleColor={Colors.inverseInk}
            />

            <ProgressBar
                completed={completed}
                total={total}
                color={Colors.inverseInk}
                backgroundColor="rgba(255,255,255,0.2)"
                style={progressBarStyles.inCard}
            />

            <CardCaption
                completed={completed}
                total={total}
                color={Colors.inverseInk}
                marginTop={Spacing.sm}
            />
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    card: {
        backgroundColor: Colors.blockNavy,
        borderRadius: BorderRadius.lg,
        padding: Spacing.lg,
        marginBottom: Spacing.xs,
    },
    background: {
        ...StyleSheet.absoluteFillObject,
        borderRadius: BorderRadius.lg,
    },
});
