import type { ComponentProps, Ref } from "react";
import { TextInput as RNTextInput } from "react-native";
import { bodyFont } from "../../lib/bodyFont";

type Props = ComponentProps<typeof RNTextInput> & { ref?: Ref<RNTextInput> };

/** The native input's type, for refs. */
export type TextInput = RNTextInput;

/** The app's input: use it instead of React Native's, which ignores our fonts. */
export function TextInput({ style, ...props }: Readonly<Props>) {
    return <RNTextInput {...props} style={[style, bodyFont(style)]} />;
}
