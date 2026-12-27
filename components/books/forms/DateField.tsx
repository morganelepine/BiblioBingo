import DateTimePicker, {
    DateTimePickerEvent,
} from "@react-native-community/datetimepicker";
import { Platform, TouchableOpacity } from "react-native";
import { Text } from "../../ui/Text";
import { Colors } from "../../../constants/theme";
import { formatLongDate } from "../../../lib/date";
import { bookFormStyles as styles } from "./bookFormLayout";

type Props = {
    label: string;
    value: Date;
    onChange: (date: Date) => void;
    open: boolean;
    setOpen: (update: (open: boolean) => boolean) => void;
    minimumDate?: Date;
    maximumDate?: Date;
};

/** A labelled date: a button showing it, opening the system picker. */
export function DateField({
    label,
    value,
    onChange,
    open,
    setOpen,
    minimumDate,
    maximumDate,
}: Readonly<Props>) {
    return (
        <>
            <Text style={styles.fieldLabel}>{label}</Text>
            <TouchableOpacity
                style={styles.dateButton}
                onPress={() => setOpen((v) => !v)}
                accessibilityRole="button"
                accessibilityLabel={`${label} : ${formatLongDate(value)}`}
                accessibilityState={{ expanded: open }}
            >
                <Text style={styles.dateButtonText}>
                    {formatLongDate(value)}
                </Text>
            </TouchableOpacity>
            {open && (
                <DateTimePicker
                    value={value}
                    mode="date"
                    display={Platform.OS === "ios" ? "spinner" : "default"}
                    style={Platform.OS === "ios" ? styles.picker : undefined}
                    textColor={Platform.OS === "ios" ? Colors.ink : undefined}
                    themeVariant="light"
                    onChange={(_: DateTimePickerEvent, date?: Date) => {
                        if (Platform.OS === "android") setOpen(() => false);
                        if (date) onChange(date);
                    }}
                    minimumDate={minimumDate}
                    maximumDate={maximumDate}
                    locale="fr-FR"
                />
            )}
        </>
    );
}
