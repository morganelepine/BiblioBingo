// Short, human-readable label for a user_cards.granted_reason value.
// Written by the API's services: startingCards, milestoneCards, gridLifecycle
// (main_grid_tier:<edition year>, thematic_bingo:<template>) and profile (review_prompt).
export function describeGrantReason(reason: string | null | undefined): string {
    if (!reason) return "Récompense";
    if (reason.startsWith("starting")) return "Première connexion";
    if (reason.startsWith("main_grid_tier")) return "Grille agrandie";
    if (reason.startsWith("thematic_bingo")) return "Grille thématique ajoutée";
    if (reason === "review_prompt") return "Avis sur l'app";

    const milestoneMatch =
        /^(?:joker|reco|grid|late|flashback|swap)_books_(\d+)$/.exec(reason);
    if (milestoneMatch) return `${milestoneMatch[1]} livres casés`;

    return "Récompense";
}
