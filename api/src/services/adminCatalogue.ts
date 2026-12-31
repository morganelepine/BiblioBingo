import type { Db } from "../db/prisma.js";
import type {
    BingoTemplateKind,
    ThemeCategory,
    ThemePeriod,
} from "../generated/prisma/client.js";
import { HttpError } from "../lib/httpError.js";

// Backoffice catalogue: themes, and the grids it publishes (bingo_templates)
// with a theme per position. Players' own grids point to these.

export type ThemeInput = {
    label: string;
    category: ThemeCategory;
    periods: ThemePeriod[];
    recommended_book_title: string | null;
    recommended_book_author: string | null;
};

const THEME_SELECT = {
    id: true,
    label: true,
    category: true,
    periods: true,
    recommended_book_title: true,
    recommended_book_author: true,
} as const;

export function listThemes(db: Db) {
    return db.theme.findMany({
        orderBy: [{ category: "asc" }, { label: "asc" }],
        select: THEME_SELECT,
    });
}

export function createTheme(db: Db, theme: ThemeInput) {
    return db.theme.create({ data: theme, select: THEME_SELECT });
}

export async function updateTheme(
    db: Db,
    id: string,
    changes: Partial<ThemeInput>,
) {
    await findOr404(
        db.theme.findUnique({ where: { id }, select: { id: true } }),
    );
    return db.theme.update({
        where: { id },
        data: changes,
        select: THEME_SELECT,
    });
}

// Users' own grids are private: the backoffice neither lists nor edits them.
const PUBLISHED = { kind: { not: "custom" } } as const;

// Titles of the live (non-archived) grids using each theme, keyed by theme id.
export async function themeUsage(db: Db) {
    const cells = await db.bingoTemplateCell.findMany({
        where: { template: { ...PUBLISHED, archived_at: null } },
        select: { theme_id: true, template: { select: { title: true } } },
    });
    const usage: Record<string, string[]> = {};
    for (const { theme_id, template } of cells) {
        let titles = usage[theme_id];
        if (!titles) {
            titles = [];
            usage[theme_id] = titles;
        }
        titles.push(template.title);
    }
    return usage;
}

export type TemplateInput = {
    title: string;
    kind: Exclude<BingoTemplateKind, "custom">;
    grid_size: number;
    valid_from: Date;
    valid_until: Date;
};

const TEMPLATE_SELECT = {
    id: true,
    title: true,
    grid_size: true,
    kind: true,
    valid_from: true,
    valid_until: true,
    created_by: true,
    created_at: true,
    updated_at: true,
    archived_at: true,
} as const;

export function listTemplates(db: Db) {
    return db.bingoTemplate.findMany({
        where: { ...PUBLISHED, archived_at: null },
        orderBy: [{ valid_from: "asc" }, { created_at: "desc" }],
        select: TEMPLATE_SELECT,
    });
}

export function getTemplate(db: Db, id: string) {
    return findOr404(
        db.bingoTemplate.findUnique({
            where: { id, ...PUBLISHED },
            select: TEMPLATE_SELECT,
        }),
    );
}

export function createTemplate(
    db: Db,
    adminId: string,
    template: TemplateInput,
) {
    assertDateRange(template.valid_from, template.valid_until);
    return db.bingoTemplate.create({
        data: { ...template, created_by: adminId },
        select: TEMPLATE_SELECT,
    });
}

export async function updateTemplate(
    db: Db,
    id: string,
    changes: Partial<TemplateInput>,
) {
    const current = await findOr404(
        db.bingoTemplate.findUnique({
            where: { id, ...PUBLISHED },
            select: {
                grid_size: true,
                valid_from: true,
                valid_until: true,
                _count: { select: { cells: true } },
            },
        }),
    );
    // Its themes are laid out for the current size: resizing would leave
    // positions missing or out of range.
    if (
        changes.grid_size !== undefined &&
        changes.grid_size !== current.grid_size &&
        current._count.cells > 0
    ) {
        throw new HttpError(
            409,
            "Grid already has themes: its size can't change",
        );
    }
    assertDateRange(
        changes.valid_from ?? current.valid_from,
        changes.valid_until ?? current.valid_until,
    );
    return db.bingoTemplate.update({
        where: { id },
        data: changes,
        select: TEMPLATE_SELECT,
    });
}

// Its cells go with it; refused once players have added it.
export async function deleteTemplate(db: Db, id: string) {
    await assertNotInPlay(db, id);
    await db.bingoTemplate.delete({ where: { id } });
}

const TEMPLATE_CELL_SELECT = {
    id: true,
    template_id: true,
    position: true,
    theme_id: true,
    theme: { select: { id: true, label: true, category: true, periods: true } },
} as const;

export async function listTemplateCells(db: Db, templateId: string) {
    await getTemplate(db, templateId);
    return db.bingoTemplateCell.findMany({
        where: { template_id: templateId },
        orderBy: { position: "asc" },
        select: TEMPLATE_CELL_SELECT,
    });
}

// Places themes on consecutive positions from `startPosition`.
export async function addTemplateCells(
    db: Db,
    templateId: string,
    themeIds: string[],
    startPosition: number,
) {
    const template = await getTemplate(db, templateId);
    const positions = themeIds.map((_, i) => startPosition + i);
    if (positions.at(-1)! >= template.grid_size) {
        throw new HttpError(400, "Position beyond the grid size");
    }
    const taken = await db.bingoTemplateCell.count({
        where: { template_id: templateId, position: { in: positions } },
    });
    if (taken > 0) throw new HttpError(409, "Position already has a theme");
    await assertThemesExist(db, themeIds);

    await db.bingoTemplateCell.createMany({
        data: themeIds.map((theme_id, i) => ({
            template_id: templateId,
            theme_id,
            position: positions[i]!,
        })),
    });
    return listTemplateCells(db, templateId);
}

export async function changeTemplateCellTheme(
    db: Db,
    cellId: string,
    themeId: string,
) {
    const cell = await findOr404(
        db.bingoTemplateCell.findUnique({
            where: { id: cellId },
            select: { template_id: true },
        }),
    );
    // Players' filled cells keep the theme they were logged under, and a
    // yearly edition must keep the same theme at a position across its sizes.
    await assertNotInPlay(db, cell.template_id);
    await assertThemesExist(db, [themeId]);
    return db.bingoTemplateCell.update({
        where: { id: cellId },
        data: { theme_id: themeId },
        select: TEMPLATE_CELL_SELECT,
    });
}

async function assertNotInPlay(db: Db, templateId: string) {
    const template = await findOr404(
        db.bingoTemplate.findUnique({
            where: { id: templateId, ...PUBLISHED },
            select: { _count: { select: { user_bingos: true } } },
        }),
    );
    if (template._count.user_bingos > 0) {
        throw new HttpError(409, "Grid already added by players");
    }
}

async function assertThemesExist(db: Db, themeIds: string[]) {
    const found = await db.theme.count({
        where: { id: { in: [...new Set(themeIds)] } },
    });
    if (found !== new Set(themeIds).size) {
        throw new HttpError(404, "Theme not found");
    }
}

// Same rule as the database CHECK, as a 400 rather than a failed query (500).
function assertDateRange(from: Date, until: Date | null) {
    if (until && from > until)
        throw new HttpError(400, "valid_from is after valid_until");
}

async function findOr404<T>(query: Promise<T | null>): Promise<T> {
    const row = await query;
    if (!row) throw new HttpError(404, "Not found");
    return row;
}
