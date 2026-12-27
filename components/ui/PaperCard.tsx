import { View, type ViewProps } from "react-native";
import { paperStyles } from "./paperStyles";

/** A sheet of white paper laid on the screen. */
export function PaperCard({ style, ...props }: Readonly<ViewProps>) {
    return <View {...props} style={[paperStyles.card, style]} />;
}
