import { StyleSheet } from "react-native";
import { Colors, FontSize } from "../../../constants/theme";

/** Text + switch row shared by the settings preference sections. */
export const preferenceRowStyles = StyleSheet.create({
    row: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
    },
    value: {
        fontSize: FontSize.bodyXs,
        color: Colors.ink,
        flex: 1,
    },
});
