import type { ComponentProps } from "react";
import { StyleSheet } from "react-native";
import { Colors, Spacing } from "../../constants/theme";
import { TapeButton } from "./TapeButton";

type Props = Pick<
    ComponentProps<typeof TapeButton>,
    "label" | "accessibilityLabel" | "onPress" | "pending"
>;

/** Signing in, signing up and the password: a blue strip, apart from the
 * salmon "add" ones. */
export function AuthButton(props: Readonly<Props>) {
    return (
        <TapeButton
            {...props}
            icon={null}
            color={Colors.blockSky}
            style={styles.button}
        />
    );
}

const styles = StyleSheet.create({
    button: { marginTop: Spacing.sm },
});
