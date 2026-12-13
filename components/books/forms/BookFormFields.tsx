import DateTimePicker, {
    DateTimePickerEvent,
} from "@react-native-community/datetimepicker";
import { Platform, Text, TextInput, TouchableOpacity } from "react-native";
import { Colors } from "../../../constants/theme";
import { formatLongDate } from "../../../lib/date";
import { useBookFormFields } from "../../../hooks/books/useBookFormFields";
import { StarPicker } from "../../bingo/detail/StarPicker";
import { BookSearchBar } from "../search/BookSearchBar";
import { bookFormStyles as styles } from "./bookFormLayout";

// DB constraints
const NOTE_MAX_LENGTH = 500;

type BookForm = ReturnType<typeof useBookFormFields>;

type Props = {
    form: BookForm;
    searchBarKey?: string;
    dateBounds?: { minimumDate?: Date; maximumDate: Date };
    /** Only the review fields: the book itself is already chosen. */
    reviewOnly?: boolean;
};

export function BookFormFields({
    form,
    searchBarKey,
    dateBounds,
    reviewOnly = false,
}: Readonly<Props>) {
    return (
        <>
            {!reviewOnly && (
                <BookFields form={form} searchBarKey={searchBarKey} />
            )}

            {dateBounds && (
                <>
                    <Text style={styles.fieldLabel}>Ma note</Text>
                    <StarPicker value={form.rating} onChange={form.setRating} />

                    <Text style={styles.fieldLabel}>Mon avis (privé)</Text>
                    <TextInput
                        style={styles.noteInput}
                        placeholder="Ce que je retiendrai de cette lecture"
                        placeholderTextColor={`${Colors.ink}55`}
                        value={form.note}
                        onChangeText={form.setNote}
                        multiline
                        maxLength={NOTE_MAX_LENGTH}
                        textAlignVertical="top"
                        accessibilityLabel="Mon avis sur ce livre"
                    />

                    <Text style={styles.fieldLabel}>Date de lecture</Text>
                    <TouchableOpacity
                        style={styles.dateButton}
                        onPress={() => form.setShowPicker((v) => !v)}
                        accessibilityRole="button"
                        accessibilityLabel={`Date de lecture : ${formatLongDate(form.readAt)}`}
                    >
                        <Text style={styles.dateButtonText}>
                            {formatLongDate(form.readAt)}
                        </Text>
                    </TouchableOpacity>
                    {form.showPicker && (
                        <DateTimePicker
                            value={form.readAt}
                            mode="date"
                            display={
                                Platform.OS === "ios" ? "spinner" : "default"
                            }
                            style={
                                Platform.OS === "ios"
                                    ? styles.picker
                                    : undefined
                            }
                            textColor={
                                Platform.OS === "ios" ? Colors.ink : undefined
                            }
                            themeVariant="light"
                            onChange={(_: DateTimePickerEvent, date?: Date) => {
                                if (Platform.OS === "android")
                                    form.setShowPicker(false);
                                if (date) form.setReadAt(date);
                            }}
                            minimumDate={dateBounds.minimumDate}
                            maximumDate={dateBounds.maximumDate}
                            locale="fr-FR"
                        />
                    )}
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
                        placeholderTextColor={`${Colors.ink}55`}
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
                        placeholderTextColor={`${Colors.ink}55`}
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
