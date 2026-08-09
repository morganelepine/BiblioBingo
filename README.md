# 📚 BiblioBingo

**L'app qui transforme ta pile à lire en grille de bingo**

BiblioBingo est une app React Native / Expo pour Android & iOS, avec un backend Supabase (auth, base de données, Edge Functions).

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
- **Badges & cartes** — badges de progression (nombre de livres lus, diversité des thèmes, régularité…) et cartes à usage unique (Joker pour valider une case sans lire le livre correspondant, Reco pour piocher une suggestion).
- **Communauté** — ajout d'ami·e·s, consultation de leurs grilles.
- **Notifications** — rappels de relance en cas d'inactivité prolongée.

<p align="center">
  <img src="docs/screenshots/thematic-picker.jpeg" width="200" alt="Sélecteur de grilles thématiques disponibles" />
  <img src="docs/screenshots/thematic-detail.jpeg" width="200" alt="Détail d'une grille thématique en cours" />
  <img src="docs/screenshots/communaute.jpeg" width="200" alt="Écran communauté listant les ami·e·s et demandes reçues" />
</p>

## 🛠 Stack technique

- **App :** Expo ~54 · expo-router ~6 · React Native 0.81 · TypeScript
- **Data :** Supabase (auth + Postgres + RLS) · TanStack Query v5
- **Edge Functions :** Deno/TypeScript (attribution des badges, rappels d'inactivité), testées avec `deno test`
- **Monitoring :** Sentry

## 📂 Structure du projet

```
app/                # Routes expo-router (file-based)
components/         # Composants UI regroupés par domaine (bingo, books, friends, profile, ui)
constants/theme.ts  # Source unique des tokens de design (couleurs, typo, spacing)
hooks/              # Toute la logique de data-fetching (TanStack Query + Supabase)
lib/                # Client Supabase, helpers, logique métier partagée
supabase/functions/ # Edge Functions Deno (logique testée dans _shared/, handlers HTTP fins)
types/index.ts      # Types partagés
```

Voir [AGENTS.md](AGENTS.md) pour les conventions détaillées du projet, et [DESIGN.md](DESIGN.md) pour le design system complet.

> Le schéma de base de données (`supabase/migrations/`) n'est volontairement pas inclus dans ce dépôt public.

## 🚀 Lancer le projet en local

1. Copier `.env.example` en `.env` et renseigner `EXPO_PUBLIC_SUPABASE_URL` et `EXPO_PUBLIC_SUPABASE_KEY`.
2. `npm install`
3. `npm start` puis choisir Android / iOS / web

Détails complets (Supabase CLI, Edge Functions, tests) dans [AGENTS.md](AGENTS.md).
