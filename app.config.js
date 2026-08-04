const VARIANTS = {
    development: {
        name: "BiblioBingo Dev",
        applicationId: "com.merrymate.bibliobingo.dev",
    },
    preview: {
        name: "BiblioBingo Preview",
        applicationId: "com.merrymate.bibliobingo.preview",
    },
    production: {
        name: "BiblioBingo",
        applicationId: "com.merrymate.bibliobingo",
    },
};

const variant = VARIANTS[process.env.APP_VARIANT] ?? VARIANTS.production;

module.exports = {
    expo: {
        name: variant.name,
        slug: "bibliobingo",
        scheme: "bibliobingo",
        version: "1.0.0",
        orientation: "portrait",
        icon: "./assets/icon.png",
        userInterfaceStyle: "automatic",
        ios: {
            supportsTablet: true,
            bundleIdentifier: variant.applicationId,
        },
        android: {
            adaptiveIcon: {
                backgroundColor: "#f7f7f5",
                foregroundImage: "./assets/android-icon-foreground.png",
                backgroundImage: "./assets/android-icon-background.png",
                monochromeImage: "./assets/android-icon-monochrome.png",
            },
            predictiveBackGestureEnabled: false,
            googleServicesFile: "./google-services.json",
            package: variant.applicationId,
        },
        web: {
            favicon: "./assets/favicon.png",
        },
        splash: {
            image: "./assets/splash-icon.png",
            resizeMode: "contain",
            backgroundColor: "#EAB8FF",
        },
        plugins: [
            "expo-router",
            "@react-native-community/datetimepicker",
            "expo-secure-store",
            "expo-notifications",
            [
                "expo-camera",
                {
                    cameraPermission:
                        "BiblioBingo a besoin d'utiliser l'appareil photo pour scanner le code-barre ISBN d'un livre.",
                    microphonePermission: false,
                    recordAudioAndroid: false,
                },
            ],
            [
                "@sentry/react-native/expo",
                {
                    url: "https://sentry.io/",
                    organization: "bibliobingo",
                    project: "react-native",
                },
            ],
        ],
        runtimeVersion: {
            policy: "fingerprint",
        },
        updates: {
            url: "https://u.expo.dev/8392a9ec-f55b-4c5b-8e69-e7d86b7dbc2d",
        },
        extra: {
            router: {},
            eas: {
                projectId: "8392a9ec-f55b-4c5b-8e69-e7d86b7dbc2d",
            },
        },
    },
};
