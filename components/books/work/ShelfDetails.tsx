import type { BookPage, WorkEdition } from "../../../types";
import { FORMAT_LABELS } from "./editionLabels";
import { InfoRows } from "./InfoRows";

type Props = Pick<BookPage, "genres"> & {
    edition: WorkEdition | undefined;
};

export function ShelfDetails({ genres, edition }: Readonly<Props>) {
    return (
        <InfoRows
            rows={[
                ["Pages", edition?.page_count],
                ["Parution", edition?.published_year],
                ["Genre", genres.map((genre) => genre.label).join(", ")],
                [
                    "Format",
                    edition?.format ? FORMAT_LABELS[edition.format] : null,
                ],
                ["ISBN", edition?.isbn13],
                ["Éditeur", edition?.publisher],
                ["Collection", edition?.collection],
            ]}
        />
    );
}
