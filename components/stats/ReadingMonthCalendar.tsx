import { Image } from "expo-image";
import { useMemo, useState } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import {
    BorderRadius,
    Colors,
    FontFamily,
    FontSize,
    FontWeight,
    Spacing,
} from "../../constants/theme";
import { useReadingMonth } from "../../hooks/reading/useReadingStreak";
import { formatMonthName, getLocalMonth, getLocalToday } from "../../lib/date";
import { pagesRead, plural } from "../../lib/plural";
import { SectionCard } from "../ui/SectionCard";
import { TabSwitcher } from "../ui/TabSwitcher";
import { MonthBarChart } from "./MonthBarChart";
import { LateDayActions } from "./LateDayActions";
import { dayText, type MonthDay, type MonthDaysViewProps } from "./monthDays";
import { PeriodNav } from "./PeriodNav";

const WEEKDAYS = ["L", "M", "M", "J", "V", "S", "D"];

type MonthView = "calendar" | "chart";

type Props = {
    /** The arrows stay within this year; it opens on its last month so far. */
    year: number;
};

/** The pages read each day of a month, as a calendar or a bar chart. */
export function ReadingMonthCalendar({ year: shownYear }: Readonly<Props>) {
    // Offsets from the current month: January of shownYear, and its last month so far.
    const now = new Date();
    const firstOffset = (shownYear - now.getFullYear()) * 12 - now.getMonth();
    const lastOffset = Math.min(firstOffset + 11, 0);
    const [offset, setOffset] = useState(lastOffset);
    const [view, setView] = useState<MonthView>("calendar");
    const [selected, setSelected] = useState<number | null>(null);
    const month = getLocalMonth(offset);
    const { data } = useReadingMonth(month);
    // The year is in the pills above.
    const monthName = formatMonthName(month);
    const monthWord = monthName.toLowerCase();

    const [year, monthIndex] = month.split("-").map(Number);
    const today = getLocalToday();
    // Rebuilt only when the month or its log changes, not on each tap.
    const days = useMemo<MonthDay[]>(() => {
        const logByDay = new Map(data?.days.map((d) => [d.day, d]));
        const dayCount = new Date(year, monthIndex, 0).getDate();
        return Array.from({ length: dayCount }, (_, i) => {
            const key = `${month}-${String(i + 1).padStart(2, "0")}`;
            const log = logByDay.get(key);
            return {
                key,
                dayNumber: i + 1,
                label: `${i + 1} ${monthWord}`,
                pages: log?.pages,
                bookTitle: log?.book_title ?? null,
                coverUrl: log?.cover_url ?? null,
                books: log?.books ?? [],
                addedLater: log?.added_later ?? false,
                isToday: key === today,
                // YYYY-MM-DD strings sort as dates.
                isFuture: key > today,
            };
        });
    }, [data, month, monthWord, year, monthIndex, today]);
    const monthPages = data?.pages ?? 0;
    const selectedDay = selected === null ? null : days[selected - 1];

    function changeMonth(step: number) {
        setOffset((o) => o + step);
        setSelected(null);
    }

    const viewProps: MonthDaysViewProps = {
        days,
        selected,
        onSelect: (dayNumber) =>
            setSelected((current) =>
                current === dayNumber ? null : dayNumber,
            ),
    };

    return (
        <SectionCard
            label={
                <PeriodNav
                    title={`Mes pages — ${monthName}`}
                    previousLabel="Mois précédent"
                    nextLabel="Mois suivant"
                    onPrevious={() => changeMonth(-1)}
                    onNext={() => changeMonth(1)}
                    canGoToPrevious={offset > firstOffset}
                    canGoToNext={offset < lastOffset}
                />
            }
        >
            <TabSwitcher
                style={styles.switcher}
                active={view}
                onChange={setView}
                tabs={[
                    {
                        key: "calendar",
                        label: "Calendrier",
                        icon: "calendar-outline",
                    },
                    {
                        key: "chart",
                        label: "Graphique",
                        icon: "bar-chart-outline",
                    },
                ]}
            />
            {view === "calendar" ? (
                <CalendarGrid
                    {...viewProps}
                    // Monday first: blanks before the 1st.
                    leading={
                        (new Date(year, monthIndex - 1, 1).getDay() + 6) % 7
                    }
                />
            ) : (
                <MonthBarChart {...viewProps} />
            )}
            {/* Announced when it changes: it answers the tap on a day. */}
            <Text style={styles.total} accessibilityLiveRegion="polite">
                {selectedDay
                    ? `${selectedDay.label} : ${dayText(selectedDay)}`
                    : `${pagesRead(monthPages)} sur ${plural(
                          data?.days.length ?? 0,
                          "jour",
                      )} de lecture`}
            </Text>
            {selectedDay && <LateDayActions day={selectedDay} />}
        </SectionCard>
    );
}

function CalendarGrid({
    days,
    selected,
    onSelect,
    leading,
}: Readonly<MonthDaysViewProps & { leading: number }>) {
    return (
        <View style={styles.grid}>
            {WEEKDAYS.map((letter, i) => (
                <Text
                    key={`weekday-${i}`}
                    style={[styles.cell, styles.weekday]}
                    accessibilityElementsHidden
                    importantForAccessibility="no"
                >
                    {letter}
                </Text>
            ))}
            {Array.from({ length: leading }, (_, i) => (
                <View key={`blank-${i}`} style={styles.cell} />
            ))}
            {days.map((day) => (
                <DayCell
                    key={day.dayNumber}
                    day={day}
                    isSelected={selected === day.dayNumber}
                    onPress={() => onSelect(day.dayNumber)}
                />
            ))}
        </View>
    );
}

function DayCell({
    day,
    isSelected,
    onPress,
}: Readonly<{ day: MonthDay; isSelected: boolean; onPress: () => void }>) {
    const read = day.pages !== undefined;
    return (
        <TouchableOpacity
            style={styles.cell}
            onPress={onPress}
            disabled={day.isFuture}
            accessibilityRole="button"
            accessibilityLabel={`${day.label} : ${dayText(day)}`}
            accessibilityState={{
                selected: isSelected,
                disabled: day.isFuture,
            }}
        >
            <View
                style={[
                    styles.day,
                    read && styles.readDay,
                    day.isFuture && styles.future,
                ]}
            >
                {day.coverUrl ? (
                    // The day's book stands in for its number.
                    <Image
                        source={{ uri: day.coverUrl }}
                        style={StyleSheet.absoluteFill}
                        contentFit="cover"
                        accessible={false}
                    />
                ) : (
                    <Text style={[styles.dayNumber, read && styles.readNumber]}>
                        {day.dayNumber}
                    </Text>
                )}
                {/* Over the cover, so the outline stays visible. */}
                <View
                    style={[
                        styles.ring,
                        day.isToday && styles.today,
                        isSelected && styles.selected,
                    ]}
                    pointerEvents="none"
                />
            </View>
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    switcher: { alignSelf: "center" },
    grid: { flexDirection: "row", flexWrap: "wrap" },
    cell: { width: `${100 / 7}%`, aspectRatio: 1, padding: 2 },
    weekday: {
        aspectRatio: undefined,
        textAlign: "center",
        fontFamily: FontFamily.mono,
        fontSize: FontSize.bodyXxs,
        color: Colors.inkFaint,
        paddingBottom: Spacing.xxs,
    },
    day: {
        flex: 1,
        borderRadius: BorderRadius.sm,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: Colors.surfaceSoft,
        overflow: "hidden",
    },
    ring: { ...StyleSheet.absoluteFillObject, borderRadius: BorderRadius.sm },
    readDay: { backgroundColor: Colors.blockYellow },
    future: { opacity: 0.35 },
    today: { borderWidth: 1, borderColor: Colors.ink },
    selected: { borderWidth: 2.5, borderColor: Colors.textYellow },
    dayNumber: { fontSize: FontSize.caption, color: Colors.inkSecondary },
    readNumber: { color: Colors.ink, fontWeight: FontWeight.bold },
    total: {
        textAlign: "center",
        fontSize: FontSize.bodyXs,
        color: Colors.inkSecondary,
    },
});
