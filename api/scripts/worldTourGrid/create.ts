import type { Prisma } from "../../src/generated/prisma/client.js";
import { createYearlyAuthorGrid } from "../yearlyGrid/create.js";

// 24 countries: their number must be a valid grid size.
export const ORIGINS = [
    "d'Italie",
    "d'Espagne",
    "d'Islande",
    "de Grèce",
    "d'Irlande",
    "du Royaume-Uni",
    "de Pologne",
    "du Nigeria",
    "du Sénégal",
    "d'Algérie",
    "de Norvège",
    "du Liban",
    "d'Iran",
    "de Turquie",
    "du Japon",
    "de Corée du Sud",
    "de Chine",
    "d'Inde",
    "du Canada",
    "d'Haïti",
    "du Mexique",
    "de Colombie",
    "d'Argentine",
    "d'Australie",
];

const themeLabel = (origin: string) =>
    `Un livre d'un·e auteur·ice originaire ${origin}`;

export function createWorldTourGrid(tx: Prisma.TransactionClient) {
    return createYearlyAuthorGrid(tx, "Tour du monde", ORIGINS.map(themeLabel));
}
