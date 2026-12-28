import type { ReactNode } from "react";
import { TouchableOpacity } from "react-native";
import { Text } from "../../ui/Text";
import { TextInput } from "../../ui/TextInput";
import { Colors } from "../../../constants/theme";
import { useBookFormFields } from "../../../hooks/books/useBookFormFields";
import { StarPicker } from "../../bingo/detail/StarPicker";
import { BookSearchBar } from "../search/BookSearchBar";
import { bookFormStyles as styles } from "./bookFormLayout";
import { DateField } from "./DateField";

// DB constraints
const NOTE_MAX_LENGTH = 500;

type BookForm = ReturnType<typeof useBookFormFields>;

type Props = {
    form: BookForm;
    searchBarKey?: string;
    dateBounds?: { minimumDate?: Date; maximumDate: Date };
    /** Only the review fields: the book itself is already chosen. */
    reviewOnly?: boolean;
    /** Shown under the search until a book is chosen. */
    ideas?: ReactNode;
};

export function BookFormFields({
    form,
    searchBarKey,
    dateBounds,
    reviewOnly = false,
    ideas,
}: Readonly<Props>) {
    return (
        <>
            {!reviewOnly && (
                <BookFields form={form} searchBarKey={searchBarKey} />
            )}

            {!form.showManual && ideas}

            {dateBounds && (
                <>
                    <Text style={styles.fieldLabel}>Ma note</Text>
                    <StarPicker value={form.rating} onChange={form.setRating} />

                    <Text style={styles.fieldLabel}>Mon avis (privé)</Text>
                    <TextInput
                        style={styles.noteInput}
                        placeholder="Ce que je retiendrai de cette lecture"
                        placeholderTextColor={Colors.inkFaint}
                        value={form.note}
                        onChangeText={form.setNote}
                        multiline
                        maxLength={NOTE_MAX_LENGTH}
                        textAlignVertical="top"
                        accessibilityLabel="Mon avis sur ce livre"
                    />

                    <DateField
                        label="Date de lecture"
                        value={form.readAt}
                        onChange={form.setReadAt}
                        open={form.showPicker}
                        setOpen={form.setShowPicker}
                        minimumDate={dateBounds.minimumDate}
                        maximumDate={dateBounds.maximumDate}
                    />
                </>
            )}
        </>
    );
}

function BookFields({
    form,
    searchBarKey,
}: Readonly<Pick<Props, "form" | "searchBarKey">>) {
    return (
        <>
            <BookSearchBar
                key={searchBarKey}
                onSelect={(entry) => {
                    form.selectEntry(entry);
                    form.setShowManual(true);
                }}
                onNoResults={(query) => {
                    form.setBookTitle((prev) => prev || query);
                    form.setShowManual(true);
                }}
                onScanNotFound={() => {
                    form.setShowManual(true);
                }}
            />

            <TouchableOpacity
                onPress={() => form.setShowManual((v) => !v)}
                accessibilityRole="button"
                accessibilityLabel={
                    form.showManual
                        ? "Masquer les champs"
                        : "Renseigner le livre manuellement"
                }
                accessibilityState={{ expanded: form.showManual }}
                style={styles.toggleManual}
            >
                <Text style={styles.toggleManualText}>
                    {form.showManual
                        ? "— Masquer les champs"
                        : "+ Renseigner le livre manuellement"}
                </Text>
            </TouchableOpacity>

            {form.showManual && (
                <>
                    <Text style={styles.fieldLabel}>Titre du livre *</Text>
                    <TextInput
                        style={styles.input}
                        placeholder="Ex : La Nuit des temps"
                        placeholderTextColor={Colors.inkFaint}
                        value={form.bookTitle}
                        onChangeText={(text) => {
                            form.setBookTitle(text);
                            form.detachFromCatalogue();
                        }}
                        accessibilityLabel="Titre du livre"
                    />

                    <Text style={styles.fieldLabel}>Auteur·ice</Text>
                    <TextInput
                        style={styles.input}
                        placeholder="Ex : René Barjavel"
                        placeholderTextColor={Colors.inkFaint}
                        value={form.bookAuthor}
                        onChangeText={(text) => {
                            form.setBookAuthor(text);
                            form.detachFromCatalogue();
                        }}
                        accessibilityLabel="Auteur ou autrice"
                    />
                </>
            )}
        </>
    );
}
