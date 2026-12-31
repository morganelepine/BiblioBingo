import { Router } from "express";
import { z } from "zod";
import { prisma } from "../db/prisma.js";
import { currentUser } from "../middleware/auth.js";
import {
    addTemplateCells,
    changeTemplateCellTheme,
    createTemplate,
    createTheme,
    deleteTemplate,
    getTemplate,
    listTemplateCells,
    listTemplates,
    listThemes,
    themeUsage,
    updateTemplate,
    updateTheme,
} from "../services/adminCatalogue.js";
import {
    BingoTemplateKind,
    ThemeCategory,
    ThemePeriod,
} from "../generated/prisma/enums.js";
import { cellPosition, gridSize, optionalText, uuidParam } from "./schemas.js";

// Backoffice catalogue. Mounted by adminRoutes, behind requireAuth + requireAdmin.
export const adminCatalogueRoutes = Router();

const theme = z
    .object({
        label: z.string().trim().min(1).max(200),
        category: z.enum(ThemeCategory),
        periods: z.array(z.enum(ThemePeriod)).default([]),
        recommended_book_title: optionalText(300),
        recommended_book_author: optionalText(300),
    })
    .strict();

adminCatalogueRoutes.get("/admin/themes", async (_req, res) => {
    res.json(await listThemes(prisma));
});

adminCatalogueRoutes.get("/admin/themes/usage", async (_req, res) => {
    res.json(await themeUsage(prisma));
});

adminCatalogueRoutes.post("/admin/themes", async (req, res) => {
    res.status(201).json(await createTheme(prisma, theme.parse(req.body)));
});

adminCatalogueRoutes.patch("/admin/themes/:id", async (req, res) => {
    const { id } = uuidParam.parse(req.params);
    // No defaults on a partial update: an absent key stays as it is.
    const changes = theme
        .extend({ periods: z.array(z.enum(ThemePeriod)) })
        .partial()
        .parse(req.body);
    res.json(await updateTheme(prisma, id, changes));
});

const date = z.iso.date().transform((value) => new Date(value));

const template = z
    .object({
        title: z.string().trim().min(1).max(200),
        kind: z.enum(BingoTemplateKind).exclude(["custom"]),
        grid_size: gridSize,
        valid_from: date,
        valid_until: date,
    })
    .strict();

adminCatalogueRoutes.get("/admin/templates", async (_req, res) => {
    res.json(await listTemplates(prisma));
});

adminCatalogueRoutes.get("/admin/templates/:id", async (req, res) => {
    const { id } = uuidParam.parse(req.params);
    res.json(await getTemplate(prisma, id));
});

adminCatalogueRoutes.post("/admin/templates", async (req, res) => {
    res.status(201).json(
        await createTemplate(prisma, currentUser(req).id, template.parse(req.body)),
    );
});

adminCatalogueRoutes.patch("/admin/templates/:id", async (req, res) => {
    const { id } = uuidParam.parse(req.params);
    res.json(await updateTemplate(prisma, id, template.partial().parse(req.body)));
});

adminCatalogueRoutes.delete("/admin/templates/:id", async (req, res) => {
    const { id } = uuidParam.parse(req.params);
    await deleteTemplate(prisma, id);
    res.status(204).end();
});

adminCatalogueRoutes.get("/admin/templates/:id/cells", async (req, res) => {
    const { id } = uuidParam.parse(req.params);
    res.json(await listTemplateCells(prisma, id));
});

const newCells = z
    .object({
        theme_ids: z.array(z.uuid()).min(1).max(60),
        start_position: cellPosition.default(0),
    })
    .strict();

// Answers with every cell of the grid, the new ones included.
adminCatalogueRoutes.post("/admin/templates/:id/cells", async (req, res) => {
    const { id } = uuidParam.parse(req.params);
    const { theme_ids, start_position } = newCells.parse(req.body);
    res.status(201).json(
        await addTemplateCells(prisma, id, theme_ids, start_position),
    );
});

const cellTheme = z.object({ theme_id: z.uuid() }).strict();

adminCatalogueRoutes.patch("/admin/template-cells/:id", async (req, res) => {
    const { id } = uuidParam.parse(req.params);
    const { theme_id } = cellTheme.parse(req.body);
    res.json(await changeTemplateCellTheme(prisma, id, theme_id));
});
