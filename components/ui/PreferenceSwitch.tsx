import { Switch, StyleSheet } from "react-native";
import { Colors } from "../../constants/theme";

type Props = {
    value: boolean;
    onValueChange: (value: boolean) => void;
    disabled?: boolean;
    accessibilityLabel: string;
};

export function PreferenceSwitch({
    value,
    onValueChange,
    disabled,
    accessibilityLabel,
}: Readonly<Props>) {
    return (
        <Switch
            value={value}
            onValueChange={onValueChange}
            disabled={disabled}
            trackColor={{ false: Colors.hairline, true: Colors.ink }}
            thumbColor={Colors.canvas}
            style={styles.switch}
            accessibilityRole="switch"
            accessibilityLabel={accessibilityLabel}
            accessibilityState={{ checked: value }}
        />
    );
}

const styles = StyleSheet.create({
    switch: {
        transform: [{ scale: 1.25 }],
    },
});
