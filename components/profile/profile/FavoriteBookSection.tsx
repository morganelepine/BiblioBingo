import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Text } from "../../ui/Text";
import { TextInput } from "../../ui/TextInput";
import { Colors, FontSize } from "../../../constants/theme";
import { useUpdateFavoriteBook } from "../../../hooks/profile/useProfile";
import { AppAlert } from "../../../lib/appAlert";
import { showBadgeToasts } from "../../../lib/appToast";
import { FormActionButtons } from "../sections/FormActionButtons";
import { formStyles } from "../../ui/formStyles";
import { SectionCard, sectionRowStyle } from "../sections/SectionCard";
import { TextActionLink } from "../../ui/TextActionLink";

interface Props {
    title?: string;
    author?: string;
}

// Same limit as the API (PATCH /me).
const FAVORITE_BOOK_MAX_LENGTH = 200;

export function FavoriteBookSection({ title, author }: Readonly<Props>) {
    const updateFavoriteBook = useUpdateFavoriteBook();
    const [editing, setEditing] = useState(false);
    const [titleInput, setTitleInput] = useState("");
    const [authorInput, setAuthorInput] = useState("");

    function startEditing() {
        setTitleInput(title ?? "");
        setAuthorInput(author ?? "");
        setEditing(true);
    }

    async function save() {
        const trimmedTitle = titleInput.trim();
        const trimmedAuthor = authorInput.trim();
        if (!trimmedTitle || !trimmedAuthor) {
            AppAlert.alert("Erreur", "Le titre et l'auteur·ice sont requis");
            return;
        }
        try {
            const newBadges = await updateFavoriteBook.mutateAsync({
                title: trimmedTitle,
                author: trimmedAuthor,
            });
            setEditing(false);
            showBadgeToasts(newBadges);
        } catch {
            AppAlert.alert("Erreur", "Impossible de sauvegarder ce livre");
        }
    }

    const hasValue = Boolean(title && author);

    return (
        <SectionCard
            label="Mon dernier coup de coeur"
            accessibilityLabel="Mon dernier coup de cœur"
        >
            {editing ? (
                <>
                    <TextInput
                        style={formStyles.underlineInput}
                        value={titleInput}
                        onChangeText={setTitleInput}
                        placeholder="Titre du livre"
                        placeholderTextColor={Colors.ink + "4D"}
                        autoFocus
                        maxLength={FAVORITE_BOOK_MAX_LENGTH}
                        returnKeyType="next"
                        accessibilityLabel="Titre du livre"
                    />
                    <TextInput
                        style={formStyles.underlineInput}
                        value={authorInput}
                        onChangeText={setAuthorInput}
                        placeholder="Auteur·ice"
                        placeholderTextColor={Colors.ink + "4D"}
                        maxLength={FAVORITE_BOOK_MAX_LENGTH}
                        returnKeyType="done"
                        onSubmitEditing={save}
                        accessibilityLabel="Auteur·ice du livre"
                    />
                    <FormActionButtons
                        onCancel={() => setEditing(false)}
                        onSave={save}
                        saving={updateFavoriteBook.isPending}
                        saveAccessibilityLabel="Sauvegarder le coup de cœur"
                    />
                </>
            ) : (
                <View style={sectionRowStyle.row}>
                    {hasValue ? (
                        <View style={styles.valueBlock}>
                            <Text
                                style={sectionRowStyle.value}
                                accessibilityLabel={title}
                            >
                                {title}
                            </Text>
                            <Text
                                style={styles.author}
                                accessibilityLabel={author}
                            >
                                de {author}
                            </Text>
                        </View>
                    ) : (
                        <Text
                            style={sectionRowStyle.value}
                            accessibilityLabel={"Aucun coup de cœur renseigné"}
                        >
                            —
                        </Text>
                    )}

                    <TextActionLink
                        label={hasValue ? "Modifier" : "Ajouter"}
                        onPress={startEditing}
                        accessibilityLabel={
                            hasValue
                                ? "Modifier le coup de cœur"
                                : "Ajouter un coup de cœur"
                        }
                    />
                </View>
            )}
        </SectionCard>
    );
}

const styles = StyleSheet.create({
    valueBlock: {
        flex: 1,
    },
    author: {
        fontSize: FontSize.bodyXs,
        color: Colors.inkSecondary,
    },
});
