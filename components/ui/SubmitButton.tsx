import { ActivityIndicator, TouchableOpacity } from "react-native";
import { Text } from "./Text";
import { Colors } from "../../constants/theme";
import { formStyles } from "./formStyles";

type Props = {
    label: string;
    accessibilityLabel: string;
    onPress: () => void;
    pending: boolean;
};

/** A form's main pill button, spinning while it saves. */
export function SubmitButton({
    label,
    accessibilityLabel,
    onPress,
    pending,
}: Readonly<Props>) {
    return (
        <TouchableOpacity
            style={formStyles.button}
            onPress={onPress}
            disabled={pending}
            accessibilityRole="button"
            accessibilityLabel={accessibilityLabel}
            accessibilityState={{ busy: pending, disabled: pending }}
        >
            {pending ? (
                <ActivityIndicator color={Colors.onPrimary} />
            ) : (
                <Text style={formStyles.buttonText}>{label}</Text>
            )}
        </TouchableOpacity>
    );
}
