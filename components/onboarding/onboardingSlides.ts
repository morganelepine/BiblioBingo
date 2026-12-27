import type { ImageSourcePropType } from "react-native";
import { Colors } from "../../constants/theme";

export type OnboardingSlideContent = {
    cat: ImageSourcePropType;
    color: string;
    title: string;
    body: string;
    /**
     * Longer version of `body`, shown when the onboarding is reopened
     * from the profile rather than seen for the first time.
     * First contact stays short so it doesn't discourage new users.
     */
    detailedBody: string;
    notificationCta?: boolean;
};

export const ONBOARDING_SLIDES: OnboardingSlideContent[] = [
    {
        cat: require("../../assets/cats/onboarding/dancing.png"),
        color: Colors.blockPeriwinkle,
        title: "Bienvenue sur BiblioBingo",
        body: "Ici, tes lectures prennent la forme d'une grille où chaque case est un défi de lecture.\n\nPrêt·e à jouer ?",
        detailedBody:
            "Ici, tes lectures prennent la forme d'une grille où chaque case est un défi de lecture.\n\nComplète les cases de ta grille au fil de l'année en lisant des livres qui correspondent aux thèmes proposés.",
    },

    {
        cat: require("../../assets/cats/onboarding/pencil.png"),
        color: Colors.blockSky,
        title: "Une grille annuelle",
        body: "Ta grille de départ comporte 12 cases = 12 livres à lire au cours de l'année.\n\nEnvie d'un plus grand défi ?\nChange la taille de ta grille depuis ton profil.",
        detailedBody:
            "Ta grille de départ comporte 12 cases mais tu peux choisir entre 5 tailles différentes : 12, 24, 36, 48 ou 60 cases.\n\nChaque grille plus grande reprend les thèmes de la précédente et en ajoute de nouveaux, tu peux donc changer de taille en cours d'année depuis ton profil tout en conservant les cases déjà cochées.\n\nAttention : si tu repasses à une grille plus petite, les cases déjà cochées qui n'existent plus dans cette grille seront perdues.",
    },
    {
        cat: require("../../assets/cats/onboarding/finished.png"),
        color: Colors.blockLavender,
        title: "1 case = 1 thème = 1 livre",
        body: "Quand un livre que tu as lu correspond à un thème, ouvre la case et renseigne le titre pour la valider.",
        detailedBody:
            "Quand un livre que tu as lu correspond à un thème, ouvre la case et renseigne le titre pour la valider.\n\nSi tu lis finalement un livre qui correspond mieux à cette case, tu pourras le changer de case plus tard.\n\nChaque case appartient à une catégorie, qui a sa propre couleur : thème sur l'auteur·ice, sur le titre, sur la couverture, sur l'histoire, sur le genre ou sur la lecture.",
    },
    {
        cat: require("../../assets/cats/onboarding/resting.png"),
        color: Colors.blockPowder,
        title: "Suis tes lectures",
        body: "Chaque livre que tu valides dans une case se retrouve dans l'onglet Bibli pour garder un suivi de tes lectures.\n\nActive les rappels pour ne pas oublier de compléter ta grille !",
        detailedBody:
            "Chaque livre que tu valides dans une case se retrouve dans l'onglet Bibli pour garder un suivi de tes lectures.\n\nTu peux corriger un livre à tout moment en cliquant sur son titre.\n\nTu gagneras des badges en passant certains paliers de lecture (25, 50, 100 ou 150 livres lus).\n\nActive les rappels pour ne pas oublier de compléter ta grille !",
        notificationCta: true,
    },
    {
        cat: require("../../assets/cats/onboarding/pile.png"),
        color: Colors.blockSalmon,
        title: "Relève des défis",
        body: "En plus de ta grille annuelle, tu peux ajouter des grilles thématiques bonus pour les saisons ou les fêtes.\n\nPlus tu lis, plus tu as de chance de gagner des badges et des cartes à jouer : retrouve-les dans ton profil !",
        detailedBody:
            'En plus de ta grille annuelle, tu peux rejoindre des grilles thématiques ponctuelles (3 à 9 cases) pour les saisons ou les fêtes.\n\nUne fois leur date de validité dépassée, elles restent consultables mais ne peuvent plus être modifiées.\n\nPlus tu lis, plus tu as de chance de gagner des badges et des cartes à jouer : compléter une grille, cocher 15 cases de thème "couverture", avoir 12 auteur·ice·s différent·e·s dans une grille...\n\nRetrouve les 15 badges dans l\'onglet Badges de ton profil !',
    },
    {
        cat: require("../../assets/cats/onboarding/together.png"),
        color: Colors.blockCoral,
        title: "Partage tes lectures",
        body: "Ajoute tes proches pour suivre leurs lectures et trouver de l'inspiration pour tes propres grilles.",
        detailedBody:
            "Recherche tes proches via leur pseudo dans l'onglet Communauté pour suivre leur avancement dans les grilles et trouver de l'inspiration pour les tiennes !\n\nTu gagneras un badge en ajoutant ton·a premier·ère ami·e.\n\nUne case de bingo demande de lire l'un des coups de cœur de la communauté : renseigne le tien dans ton profil, tu gagneras même un badge en l'ajoutant !",
    },
];
