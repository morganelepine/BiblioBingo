import { describe, expect, it } from "vitest";
import { cleanBnfSummary } from "../src/lib/bookSources/bnf.js";

describe("cleanBnfSummary", () => {
    it("restores elisions and paragraphs", () => {
        expect(
            cleanBnfSummary(
                "Un homme s apprête, l effort. Qu il parte !  L Homme n y va pas.",
            ),
        ).toBe("Un homme s'apprête, l'effort. Qu'il parte !\n\nL'Homme n'y va pas.");
    });

    it("also splits on non-breaking spaces, but keeps a single one", () => {
        expect(cleanBnfSummary("Pourquoi ?   Au départ")).toBe(
            "Pourquoi ?\n\nAu départ",
        );
    });

    it("leaves ordinary words alone", () => {
        const text = "Il est là, à Paris : des amis et un ours.";
        expect(cleanBnfSummary(text)).toBe(text);
    });
});
