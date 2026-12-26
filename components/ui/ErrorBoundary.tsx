import * as Sentry from "@sentry/react-native";
import { Component, type ErrorInfo, type ReactNode } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import {
    BorderRadius,
    Colors,
    FontFamily,
    FontSize,
    FontWeight,
    Spacing,
} from "../../constants/theme";

interface Props {
    children: ReactNode;
    message?: string;
}

interface State {
    hasError: boolean;
}

export class ErrorBoundary extends Component<Props, State> {
    state: State = { hasError: false };

    static getDerivedStateFromError(): State {
        return { hasError: true };
    }

    componentDidCatch(error: unknown, errorInfo: ErrorInfo) {
        console.error("Unhandled render error:", error);
        Sentry.captureException(error, {
            extra: { componentStack: errorInfo.componentStack },
        });
    }

    reset = () => this.setState({ hasError: false });

    render() {
        if (this.state.hasError) {
            return (
                <View
                    style={styles.container}
                    accessibilityLabel="Une erreur est survenue"
                >
                    <Text style={styles.title} accessibilityRole="alert">
                        Une erreur est survenue
                    </Text>
                    <Text style={styles.message}>
                        {this.props.message ??
                            "Oops quelque chose s'est mal passé... Réessaie !"}
                    </Text>
                    <TouchableOpacity
                        style={styles.button}
                        onPress={this.reset}
                        accessibilityRole="button"
                        accessibilityLabel="Réessayer"
                    >
                        <Text style={styles.buttonText}>Réessayer</Text>
                    </TouchableOpacity>
                </View>
            );
        }
        return this.props.children;
    }
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        padding: Spacing.xl,
        gap: Spacing.sm,
        backgroundColor: Colors.canvas,
    },
    title: {
        fontSize: FontSize.bodyLg,
        fontWeight: FontWeight.bold,
        color: Colors.ink,
        textAlign: "center",
    },
    message: {
        fontFamily: FontFamily.mono,
        fontSize: FontSize.bodySm,
        color: Colors.inkSubtle,
        textAlign: "center",
        marginBottom: Spacing.sm,
    },
    button: {
        backgroundColor: Colors.primary,
        borderRadius: BorderRadius.pill,
        paddingVertical: Spacing.sm,
        paddingHorizontal: Spacing.lg,
    },
    buttonText: {
        fontSize: FontSize.bodyXs,
        fontWeight: FontWeight.semibold,
        color: Colors.onPrimary,
    },
});
