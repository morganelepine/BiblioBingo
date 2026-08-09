import { useRouter } from "expo-router";
import { useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import {
    Colors,
    FontFamily,
    FontSize,
    FontWeight,
    Spacing,
} from "../../../constants/theme";
import { ModalSheet } from "../../ui/ModalSheet";
import { SectionCard } from "../sections/SectionCard";
import { TextActionLink } from "../sections/TextActionLink";

const RULE_SECTIONS = [
    {
        title: "Le principe",
        text: "Choisis une grille de bingo et complète ses cases au fil de l'année en lisant des livres qui correspondent aux thèmes proposés.",
    },
    {
        title: "Valider une case",
        text: "Quand un livre lu correspond au thème d'une case, ouvre la case et renseigne le livre pour la valider.\nSi tu lis finalement un livre qui correspond mieux à cette case, tu pourras le changer de case plus tard.",
    },
    {
        title: "Les catégories de thèmes",
        text: "Chaque case appartient à une catégorie : thème sur l'auteur·ice, thème sur le titre, thème sur la couverture, thème sur le genre, thème sur la lecture.",
    },
    {
        title: "Grille annuelle",
        text: "Tu peux choisir entre 5 grilles annuelles différentes comportant 12, 24, 36, 48 ou 60 cases.\nLa plus petite grille comporte 12 thèmes ; la deuxième comporte ces mêmes 12 thèmes + 12 thèmes supplémentaires ; la troisième comporte ces mêmes 24 thèmes + 12 thèmes supplémentaires, etc.\nIl est donc ainsi possible de changer de grille en cours d'année. En revanche, si tu passes d'une grande grille à une plus petite et que tu avais déjà coché des cases qui ne sont pas disponibles dans la plus petite grille, ces cases seront perdues.",
    },
    {
        title: "Grilles thématiques",
        text: "En plus de ta grille annuelle, tu peux rejoindre des grilles thématiques ponctuelles (3 à 9 cases).\nUne fois leur date de validité dépassée, elles restent consultables mais ne peuvent plus être modifiées.",
    },
    {
        title: "Relever des défis",
        text: 'Plus tu lis, plus tu as de chance de gagner des badges : compléter une grille, cocher 15 cases de thème "couverture", avoir 12 auteur·ice·s différent·e·s dans une grille...\nRetrouve les 15 badges dans l\'onglet Badges de ton profil !',
    },
    {
        title: "Suivre ses lectures",
        text: "Tous les livres enregistrés se retrouvent dans l'onglet Bibli.\nTu peux corriger un livre en cliquant sur son titre.\nTu gagneras des badges lorsque tu passeras certains paliers de lecture (25/50/100/150 livres lus)",
    },
    {
        title: "Construire une communauté",
        text: "Recherche tes ami·e·s via leur pseudo dans l'onglet Communauté pour suivre leur avancement dans les grilles et peut-être trouver de l'inspiration pour les tiennes\u00A0!\nTu gagneras un badge en ajoutant ton·a premier·ère ami·e.",
    },
    {
        title: "Partager ses coups de cœur",
        text: "Une case de bingo demande de lire l'un des coups de cœur de la communauté, alors n'hésites pas à renseigner le tien dans ton profil.\nTu gagneras même un badge en l'ajoutant\u00A0!",
    },
];

export function RulesSection() {
    const [visible, setVisible] = useState(false);
    const router = useRouter();

    function replayOnboarding() {
        setVisible(false);
        router.push("/onboarding");
    }

    return (
        <>
            <SectionCard
                label="Fonctionnement de l'app"
                accessibilityLabel="Fonctionnement de l'app"
                inline
            >
                <TextActionLink
                    label="Consulter"
                    onPress={() => setVisible(true)}
                    accessibilityLabel="Consulter le fonctionnement de l'app"
                />
            </SectionCard>

            <ModalSheet
                visible={visible}
                onClose={() => setVisible(false)}
                testID="rules-modal"
            >
                <ScrollView contentContainerStyle={styles.content}>
                    <Text style={styles.title}>Fonctionnement de l'app</Text>
                    {RULE_SECTIONS.map((rule) => (
                        <View key={rule.title} style={styles.ruleBlock}>
                            <Text style={styles.ruleTitle}>{rule.title}</Text>
                            <Text style={styles.ruleText}>{rule.text}</Text>
                        </View>
                    ))}

                    <View style={styles.replayLink}>
                        <TextActionLink
                            label="Revoir le tutoriel de bienvenue"
                            onPress={replayOnboarding}
                        />
                    </View>
                </ScrollView>
            </ModalSheet>
        </>
    );
}

const styles = StyleSheet.create({
    content: {
        paddingHorizontal: Spacing.lg,
        paddingBottom: Spacing.xl,
        gap: Spacing.md,
    },
    title: {
        fontSize: FontSize.headline,
        fontWeight: FontWeight.bold,
        color: Colors.ink,
        marginBottom: Spacing.xs,
    },
    ruleBlock: {
        gap: Spacing.xxs,
    },
    ruleTitle: {
        fontFamily: FontFamily.mono,
        fontSize: FontSize.bodyXs,
        fontWeight: FontWeight.semibold,
        color: Colors.inkSecondary,
        textTransform: "uppercase",
        letterSpacing: 0.4,
    },
    ruleText: {
        fontSize: FontSize.bodySm,
        color: Colors.ink,
        lineHeight: 22,
    },
    replayLink: {
        alignItems: "center",
        marginTop: Spacing.sm,
    },
});
