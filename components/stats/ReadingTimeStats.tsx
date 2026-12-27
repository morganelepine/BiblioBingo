import { StyleSheet, View } from "react-native";
import { Colors, Spacing } from "../../constants/theme";
import { useReadingSessionStats } from "../../hooks/reading/useReadingSessionStats";
import { formatDuration } from "../../lib/date";
import { StatTile, StatTileRow } from "../ui/StatTile";
import { ByMonthChart } from "./ByMonthChart";

type Props = { year: number };

// Narrow columns: "3h", "45′" above the bars.
const formatMonthTime = (seconds: number) => ({
    short:
        seconds >= 3600
            ? `${Math.round(seconds / 3600)}h`
            : `${Math.max(1, Math.round(seconds / 60))}′`,
    spoken: formatDuration(seconds),
});

/** The time read with the timer during `year`; hidden until a reading was timed. */
export function ReadingTimeStats({ year }: Readonly<Props>) {
    const { data } = useReadingSessionStats(year);
    if (!data?.session_count) return null;

    return (
        <View style={styles.container}>
            <StatTileRow>
                <StatTile
                    color={Colors.blockSky}
                    value={formatDuration(data.total_seconds)}
                    label={"Temps de\nlecture"}
                />
                <StatTile
                    color={Colors.blockLavender}
                    value={data.pages_per_hour ?? "–"}
                    label={"Pages\npar heure"}
                />
                <StatTile
                    color={Colors.blockPeriwinkle}
                    value={formatDuration(data.average_session_seconds ?? 0)}
                    label={"Session\nmoyenne"}
                />
            </StatTileRow>
            <ByMonthChart
                label="Temps de lecture par mois"
                values={data.seconds_by_month}
                color={Colors.blockSky}
                format={formatMonthTime}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: { gap: Spacing.xs },
});
