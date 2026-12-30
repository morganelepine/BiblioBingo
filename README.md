# 📚 BiblioBingo

**L'app qui transforme ta pile à lire en grille de bingo**

BiblioBingo est une app React Native / Expo pour Android & iOS, avec une API Express (TypeScript, Prisma, Postgres sur Neon, authentification Better Auth).

<p align="center">
  <img src="docs/screenshots/mes-bingos.jpeg" width="200" alt="Écran d'accueil listant les grilles de bingo en cours" />
  <img src="docs/screenshots/bingo-detail.jpeg" width="200" alt="Détail d'une grille de bingo annuelle avec cases colorées" />
  <img src="docs/screenshots/bibliotheque.jpeg" width="200" alt="Bibliothèque personnelle des livres lus et à lire" />
  <img src="docs/screenshots/profil-badges.jpeg" width="200" alt="Profil utilisateur avec badges débloqués" />
</p>

## ✨ Fonctionnalités

- **Grille annuelle** — un défi de lecture principal (12 à 60 cases), avec des thèmes à valider en lisant un livre correspondant.
- **Grilles thématiques** — des défis saisonniers en complément de la grille annuelle (Halloween, Été, Noël…), avec fenêtre de validité.
- **Bibliothèque personnelle** — suivi des livres lus, à lire, et des coups de cœur de la communauté, avec notation et couverture récupérée automatiquement (scan ISBN ou recherche Google Books).
- **Badges & cartes** — badges de progression (nombre de livres lus, diversité des thèmes, régularité…) et cartes à usage unique (Joker pour valider une case sans lire le livre correspondant, Coup de pouce pour piocher une suggestion).
- **Communauté** — ajout d'ami·e·s, consultation de leurs grilles.
- **Notifications** — rappels de relance en cas d'inactivité prolongée.

<p align="center">
  <img src="docs/screenshots/thematic-picker.jpeg" width="200" alt="Sélecteur de grilles thématiques disponibles" />
  <img src="docs/screenshots/thematic-detail.jpeg" width="200" alt="Détail d'une grille thématique en cours" />
  <img src="docs/screenshots/communaute.jpeg" width="200" alt="Écran communauté listant les ami·e·s et demandes reçues" />
</p>

## 🛠 Stack technique

- **App :** Expo ~54 · expo-router ~6 · React Native 0.81 · TypeScript · TanStack Query v5
- **API (`api/`) :** Express 5 · Prisma 7 · Postgres (Neon) · Better Auth · zod, déployée sur Vercel (avec deux tâches planifiées : renouvellement annuel de la grille, rappels d'inactivité)
- **Tests :** vitest + supertest sur un vrai Postgres (branche Neon dédiée)
- **Monitoring :** Sentry

## 📂 Structure du projet

```
app/                # Routes expo-router (file-based)
components/         # Composants UI regroupés par domaine (bingo, books, friends, profile, ui)
constants/theme.ts  # Source unique des tokens de design (couleurs, typo, spacing)
hooks/              # Toute la logique de data-fetching (TanStack Query → API)
lib/                # Client de l'API et de l'authentification, helpers
types/index.ts      # Types partagés
api/                # API Express : routes fines, services testés, schéma Prisma, tests
```

Voir [AGENTS.md](AGENTS.md) pour les conventions détaillées du projet, et [DESIGN.md](DESIGN.md) pour le design system complet.

## 🚀 Lancer le projet en local

1. Copier `.env.example` en `.env` et renseigner `EXPO_PUBLIC_API_URL`.
2. `npm install`
3. `npm start` puis choisir Android / iOS

Pour l'API (`api/`), sa base de données et ses tests : voir [AGENTS.md](AGENTS.md).
