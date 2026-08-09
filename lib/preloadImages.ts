import { Image as ExpoImage } from "expo-image";
import { Image as RNImage, ImageSourcePropType } from "react-native";

/**
 * Warms expo-image's in-memory cache for a set of bundled `require()` images,
 * so their first real render doesn't pay the decode cost.
 * Meant to be called once at app startup (see app/_layout.tsx)
 */
export function preloadImages(sources: ImageSourcePropType[]) {
    const uris = sources
        .map((source) => RNImage.resolveAssetSource(source)?.uri)
        .filter((uri): uri is string => !!uri);

    if (uris.length) {
        void ExpoImage.prefetch(uris, "memory");
    }
}
