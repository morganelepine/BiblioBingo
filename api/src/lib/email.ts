import { Resend } from "resend";
import { env } from "../env.js";

export type Email = {
    to: string;
    subject: string;
    text: string;
    html: string;
};

// Without a Resend key (tests, local work), e-mails are kept here instead of being sent,
// so tests can assert on them and grab the links they contain.
export const outbox: Email[] = [];

const resend = env.RESEND_API_KEY ? new Resend(env.RESEND_API_KEY) : null;

export async function sendEmail(email: Email): Promise<void> {
    if (!resend) {
        outbox.push(email);
        return;
    }
    const { error } = await resend.emails.send({
        from: env.EMAIL_FROM,
        ...email,
    });
    if (error) throw new Error(`Resend: ${error.message}`);
}

function escapeHtml(value: string): string {
    return value
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;");
}

const SIGNATURE = "Belles lectures,\nMorgane, pour BiblioBingo";

// One paragraph per entry; the action link sits between `before` and `after`.
function buildEmail(
    to: string,
    subject: string,
    content: {
        before: string[];
        action: { label: string; url: string };
        after: string[];
    },
): Email {
    const paragraphs = (lines: string[]) =>
        lines.map((line) => `<p>${escapeHtml(line)}</p>`).join("");
    const signature = SIGNATURE.split("\n").map(escapeHtml).join("<br>");
    const { before, action, after } = content;

    return {
        to,
        subject,
        text: [
            ...before,
            `${action.label} : ${action.url}`,
            ...after,
            SIGNATURE,
        ].join("\n\n"),
        html:
            paragraphs(before) +
            `<p><a href="${escapeHtml(action.url)}">${escapeHtml(action.label)}</a></p>` +
            paragraphs(after) +
            `<p>${signature}</p>`,
    };
}

export function verificationEmail(to: string, url: string): Email {
    return buildEmail(to, "Confirme ton adresse e-mail BiblioBingo", {
        before: [
            "Bonjour,",
            "Bienvenue sur BiblioBingo ! Pour activer ton compte, il te suffit de confirmer ton adresse e-mail :",
        ],
        action: { label: "Confirmer mon adresse", url },
        after: [
            "Si tu n'es pas à l'origine de cette inscription, tu peux ignorer ce message.",
        ],
    });
}

export function resetPasswordEmail(to: string, url: string): Email {
    return buildEmail(to, "Choisis un nouveau mot de passe BiblioBingo", {
        before: [
            "Bonjour,",
            "Tu as demandé à changer ton mot de passe BiblioBingo. Tu peux en choisir un nouveau ici :",
        ],
        action: { label: "Choisir mon mot de passe", url },
        after: [
            "Ce lien reste valable une heure.",
            "Si tu n'es pas à l'origine de cette demande, tu peux ignorer ce message : ton mot de passe actuel ne change pas.",
        ],
    });
}
