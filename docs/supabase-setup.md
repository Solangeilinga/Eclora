# Connexion Supabase — guide de configuration

## 1. Créer le projet

1. Créer un projet dans Supabase.
2. Dans Project Settings → API, récupérer l'URL du projet et la clé publique (anon/publishable).
3. Dans Project Settings → Database, récupérer la chaîne de connexion PostgreSQL.
4. Utiliser une chaîne de connexion adaptée à Prisma : connexion directe pour les migrations si disponible, ou le pooler en mode session selon l'environnement.

## 2. Variables serveur

Copier `backend/.env.example` vers `backend/.env`, puis renseigner :

- `SUPABASE_URL` : URL du projet Supabase.
- `SUPABASE_ANON_KEY` : clé publique du projet. Elle ne remplace pas la validation des JWT.
- `SUPABASE_JWT_SECRET` : uniquement si le projet utilise encore la signature JWT HS256 historique. Ne jamais publier cette valeur.
- `DATABASE_URL` : connexion PostgreSQL utilisée par Prisma.
- `DIRECT_URL` : connexion directe utilisée pour les migrations si le pooler est utilisé dans DATABASE_URL.

Ne jamais placer de clé `service_role`, de secret JWT ou de secret de base de données dans le frontend ou dans Git.

## 3. Authentification

Supabase Auth gère les inscriptions, connexions, sessions, mots de passe et réinitialisations. Le frontend transmet à l'API Express le jeton d'accès avec :

`Authorization: Bearer <access_token>`

L'API vérifie la signature, l'émetteur et l'audience du jeton avant d'accéder aux données du membre. Le rôle administrateur doit être défini dans les claims contrôlés côté serveur (`app_metadata.role`), jamais dans les métadonnées modifiables par le membre (`user_metadata`).

Configurer les URL autorisées de redirection dans Authentication → URL Configuration avant d'activer les liens de confirmation et de récupération de mot de passe.

## 4. Base de données

Depuis le dossier backend :

- `pnpm install` à la racine du dépôt.
- `pnpm --filter @eclora/api db:generate`
- `pnpm --filter @eclora/api db:migrate -- --name init`
- `pnpm --filter @eclora/api db:seed`

Le seed crée les cinq univers initiaux. Il ne crée aucun compte membre et ne publie pas de contenu sensible.

## 5. Endpoints disponibles après migration

- `GET /api/health` — état de l'API.
- `GET /api/v1/universes` — univers publiés.
- `GET /api/v1/journeys/:slug` — détail d'un parcours publié.
- `GET /api/v1/lessons/:slug` — leçon publiée.
- `GET /api/v1/me` — profil du membre connecté.
- `POST /api/v1/progress/lessons/:lessonId/start` — démarrer une leçon.
- `POST /api/v1/progress/lessons/:lessonId/complete` — terminer une leçon.

Les routes de profil et de progression exigent un jeton Supabase valide.

## 6. Avant la mise en production

- Configurer les politiques de sécurité et vérifier les rôles de connexion PostgreSQL.
- Ajouter les limites de débit et la journalisation sans jetons ni données personnelles.
- Définir les règles de conservation et de suppression des comptes.
- Réaliser une revue de sécurité et de protection des mineures.
- Faire relire les contenus sensibles par des personnes qualifiées.
