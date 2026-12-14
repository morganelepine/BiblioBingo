import { Image } from "expo-image";
import { StyleSheet, View } from "react-native";
import { BorderRadius, Colors, CoverSize } from "../../constants/theme";

/** Small decorative cover in a list row; a blank tile when there is none. */
export function CoverThumb({ uri }: Readonly<{ uri: string | null }>) {
    return uri ? (
        <Image
            source={{ uri }}
            style={[styles.cover, styles.outlined]}
            contentFit="cover"
            accessible={false}
        />
    ) : (
        <View style={styles.cover} />
    );
}

const styles = StyleSheet.create({
    cover: {
        ...CoverSize.thumb,
        borderRadius: BorderRadius.xs,
        backgroundColor: Colors.hairline,
    },
    // Keeps a white cover from melting into a white background.
    outlined: { borderWidth: 1, borderColor: Colors.hairline },
});
