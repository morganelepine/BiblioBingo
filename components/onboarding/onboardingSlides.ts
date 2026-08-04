import { ComponentProps } from "react";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "../../constants/theme";

export type OnboardingSlideContent = {
    icon: ComponentProps<typeof Ionicons>["name"];
    color: string;
    title: string;
    body: string;
    notificationCta?: boolean;
};

export const ONBOARDING_SLIDES: OnboardingSlideContent[] = [
    {
        icon: "library-outline",
        color: Colors.blockMauve,
        title: "Bienvenue sur BiblioBingo",
        body: "Ici, tes lectures prennent la forme d'une grille où chaque case est un\u00A0défi.\n\nPrêt·e à jouer ?",
    },

    {
        icon: "grid-outline",
        color: Colors.blockGreen,
        title: "Une grille annuelle",
        body: "Ta grille de départ comporte 12\u00A0cases\u00A0=\u00A012\u00A0livres à lire au cours de l'année.\n\nEnvie d'un plus grand défi ?\nChange la taille de ta grille depuis ton profil.",
    },
    {
        icon: "checkmark-done-outline",
        color: Colors.blockCream,
        title: "1\u00A0case =\u00A01\u00A0thème =\u00A01\u00A0livre",
        body: "Quand un livre que tu as lu correspond à un thème, ouvre la case et renseigne le titre pour la valider.",
    },
    {
        icon: "bookmark-outline",
        color: Colors.blockOrange,
        title: "Suis tes lectures",
        body: "Chaque livre que tu valides dans une case se retrouve dans l'onglet Bibli pour garder un suivi de tes lectures.\n\nActive les rappels pour ne pas oublier de compléter ta grille\u00A0!",
        notificationCta: true,
    },
    {
        icon: "sparkles-outline",
        color: Colors.blockBlue,
        title: "Relève des défis",
        body: "En plus de ta grille annuelle, tu peux ajouter des grilles thématiques bonus pour les saisons ou les fêtes.\n\nPlus tu lis, plus tu as de chance de gagner des badges : retrouve-les dans ton profil !",
    },
    {
        icon: "people-outline",
        color: Colors.blockYellow,
        title: "Partage tes lectures",
        body: "Ajoute tes ami·e·s pour suivre leurs lectures et trouver de l'inspiration pour tes propres grilles.",
    },
];
