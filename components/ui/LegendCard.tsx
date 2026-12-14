import { type ReactNode, useState } from "react";
import {
    type LayoutChangeEvent,
    StyleSheet,
    View,
    type ViewStyle,
} from "react-native";
import { BorderRadius, Colors, Spacing } from "../../constants/theme";
import { PillBadge } from "./PillBadge";

type Props = {
    /** Centred astride the top border, announced as the block's heading. */
    label: string;
    children: ReactNode;
    style?: ViewStyle;
};

/** A bordered block titled by a badge set on its top border, like a legend. */
export function LegendCard({ label, children, style }: Readonly<Props>) {
    // Measured, so the border runs through the badge's middle at any text size.
    const [labelHeight, setLabelHeight] = useState<number | null>(null);

    function handleLayout({ nativeEvent }: LayoutChangeEvent) {
        setLabelHeight(nativeEvent.layout.height);
    }

    return (
        <View style={[styles.card, style]}>
            <View
                onLayout={handleLayout}
                style={[
                    styles.labelRow,
                    // Hidden for the frame before its height is known.
                    labelHeight === null
                        ? styles.measuring
                        : { top: -labelHeight / 2 },
                ]}
            >
                <PillBadge label={label} tone="surface" header />
            </View>
            {children}
        </View>
    );
}

const styles = StyleSheet.create({
    card: {
        backgroundColor: Colors.canvas,
        borderWidth: 1,
        borderColor: Colors.hairline,
        borderRadius: BorderRadius.lg,
        paddingHorizontal: Spacing.lg,
        paddingTop: Spacing.xl,
        paddingBottom: Spacing.base,
        gap: Spacing.sm,
    },
    // A full-width row: an absolute child isn't centred by alignSelf.
    labelRow: { position: "absolute", left: 0, right: 0, alignItems: "center" },
    measuring: { opacity: 0 },
});
