import type { Db } from "../db/prisma.js";
import { currentConstantEdition } from "./templates.js";

const STARTER_GRID_SIZE = 12;

// Every new account gets a profile plus a 12-cell main grid on the current constant edition.
// Idempotent, so it can safely be re-run for an account whose first attempt failed.
export async function createProfileForNewUser(
    db: Db,
    userId: string,
): Promise<void> {
    await db.$transaction(async (tx) => {
        const profile = await tx.profile.upsert({
            where: { id: userId },
            create: { id: userId },
            update: {},
            select: { main_user_bingo_id: true },
        });
        if (profile.main_user_bingo_id) return;

        const template = await tx.bingoTemplate.findFirst({
            ...currentConstantEdition(STARTER_GRID_SIZE),
            select: { id: true, title: true },
        });
        if (!template) return;

        const bingo = await tx.userBingo.create({
            data: {
                user_id: userId,
                template_id: template.id,
                title: template.title,
                grid_size: STARTER_GRID_SIZE,
                is_main: true,
            },
            select: { id: true },
        });
        await tx.profile.update({
            where: { id: userId },
            data: {
                main_grid_size: STARTER_GRID_SIZE,
                main_user_bingo_id: bingo.id,
            },
        });
    });
}
