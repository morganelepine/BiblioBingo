import { Image } from "expo-image";
import { StyleSheet, View } from "react-native";
import { BorderRadius, Colors, CoverSize } from "../../constants/theme";

type Props = {
    uri: string | null;
    size?: keyof typeof CoverSize;
};

/** Small decorative cover in a list row; a blank tile when there is none. */
export function CoverThumb({ uri, size = "thumb" }: Readonly<Props>) {
    return uri ? (
        <Image
            source={{ uri }}
            style={[styles.cover, CoverSize[size], styles.outlined]}
            contentFit="cover"
            accessible={false}
        />
    ) : (
        <View style={[styles.cover, CoverSize[size]]} />
    );
}

const styles = StyleSheet.create({
    cover: {
        borderRadius: BorderRadius.xs,
        backgroundColor: Colors.hairline,
    },
    // Keeps a white cover from melting into a white background.
    outlined: { borderWidth: 1, borderColor: Colors.hairline },
});
