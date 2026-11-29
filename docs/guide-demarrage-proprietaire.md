# Guide de mise en route — Éclora

Ce guide liste uniquement les actions qui nécessitent l'intervention de la propriétaire du projet. Les modifications de code réalisables directement dans le dépôt sont prises en charge séparément.

## 1. Comptes et services à créer

### Supabase
1. Créer un projet Supabase dans le tableau de bord.
2. Choisir une région adaptée aux utilisatrices ciblées et conserver la région choisie dans la documentation du projet.
3. Dans Project Settings → API, récupérer :
   - Project URL ;
   - anon/public key.
4. Dans Project Settings → Database, récupérer les chaînes de connexion PostgreSQL :
   - une connexion adaptée au runtime (pooler si nécessaire) pour `DATABASE_URL` ;
   - une connexion directe pour `DIRECT_URL`.
5. Dans Authentication → URL Configuration, ajouter :
   - Site URL : URL locale pendant le développement ;
   - Redirect URL : `http://localhost:3000/auth/callback`.
6. Dans Authentication → Providers → Email, configurer la confirmation d'adresse e-mail et personnaliser le message de confirmation.
7. Ne pas désactiver la confirmation d'e-mail pour un lancement public.

### Cloudinary
1. Créer un compte Cloudinary.
2. Dans le tableau de bord, relever le cloud name, l'API key et l'API secret.
3. Garder l'API secret exclusivement côté serveur.
4. Ne jamais placer l'API secret dans une variable `NEXT_PUBLIC_*` ni dans le frontend.

## 2. Préparer les variables locales

À la racine du dépôt, installer Node.js 20.9+ et pnpm 10+.

Créer `frontend/.env.local` à partir de `frontend/.env.example` et renseigner :
- `NEXT_PUBLIC_API_URL=http://localhost:4000`
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`

Créer `backend/.env` à partir de `backend/.env.example` et renseigner :
- `PORT=4000`
- `FRONTEND_URL=http://localhost:3000`
- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`
- `DATABASE_URL`
- `DIRECT_URL`
- `CLOUDINARY_CLOUD_NAME`
- `CLOUDINARY_API_KEY`
- `CLOUDINARY_API_SECRET`
- `JOURNAL_ENABLED=false` (laisser désactivé tant que les validations de sécurité et de protection des mineures ne sont pas terminées)
- `JOURNAL_ENCRYPTION_KEY` (clé aléatoire de 32 octets encodée en Base64 ; générer avec `openssl rand -base64 32`, garder hors Git et sauvegarder dans un gestionnaire de secrets sécurisé)

Le secret JWT historique n'est à renseigner que si le projet Supabase utilise encore la signature HS256 et que le backend en a besoin. Ne pas inventer cette valeur.

Ne jamais envoyer ces secrets dans un message, une capture d'écran ou un commit Git.

## 3. Installer et initialiser

Depuis la racine du dépôt :

```bash
pnpm install
pnpm --filter @eclora/api db:generate
pnpm --filter @eclora/api db:migrate --name init
pnpm --filter @eclora/api db:seed
```

La première migration sera créée dans `backend/prisma/migrations/`. Après vérification, ajoute ce dossier au dépôt Git et pousse-le sur GitHub afin que les environnements de test et de production utilisent exactement la même structure. Ne pousse jamais les fichiers `.env`.

Si la commande de migration échoue, conserver le message d'erreur complet sans publier de secrets. Ne pas supprimer la base pour contourner une erreur.

## 4. Démarrer et vérifier

Dans un terminal :

```bash
pnpm dev
```

Vérifier :
- frontend : http://localhost:3000
- connexion : http://localhost:3000/connexion
- espace membre : http://localhost:3000/espace
- santé de l'API : http://localhost:4000/api/health

Créer un compte de test avec une adresse e-mail que tu contrôles, confirmer l'adresse, puis tester la connexion, la déconnexion, le choix obligatoire de la tranche d'âge, les contenus filtrés, l'export de tes données et la suppression d'un compte de test.

La tranche d'âge demandée après la première connexion est déclarative (13–15, 16–17 ou 18+). Aucune date de naissance complète n'est collectée. Cette étape adapte les contenus mais ne vérifie pas l'âge réel et ne remplace pas les obligations légales applicables aux mineures.

### Activer ton accès administratrice
1. Créer et confirmer ton propre compte Éclora.
2. Ajouter temporairement la clé Supabase `service_role` dans `backend/.env` sous `SUPABASE_SERVICE_ROLE_KEY`. Cette clé est extrêmement sensible : ne jamais la mettre dans le frontend, dans GitHub ou dans une capture d'écran.
3. Depuis la racine, exécuter :

```bash
pnpm --filter @eclora/api admin:promote -- ton-adresse@example.com
```

4. La clé `SUPABASE_SERVICE_ROLE_KEY` est également utilisée par la route de suppression complète du compte. Si tu souhaites activer cette fonction, conserve-la uniquement dans `backend/.env` en local et dans les variables secrètes du serveur backend en production. Elle ne doit jamais être exposée au frontend. Si tu la retires, la suppression complète du compte sera désactivée et renverra une erreur de configuration.
5. Se déconnecter puis se reconnecter. L'administration est accessible à `/administration`.

Ce script attribue le rôle admin dans les métadonnées serveur Supabase. Ne jamais attribuer ce rôle à un compte membre ordinaire.

## 5. Préparer les premiers contenus dans l'administration

Après avoir démarré le projet, connecté Supabase et activé ton rôle administratrice :

1. Ouvrir `http://localhost:3000/administration`.
2. Les cinq univers de départ sont déjà créés par le script de seed.
3. Créer une leçon dans le bon univers. Elle est enregistrée en brouillon.
4. Ajouter le texte et, si nécessaire, une image, une vidéo ou une piste audio. Les médias téléversés sont publics et sont donc limités aux leçons de sensibilité GENERAL.
5. Créer un parcours dans le même univers.
6. Dans la liste des parcours, ouvrir « Associer les leçons » et sélectionner les étapes dans l'ordre souhaité.
7. Publier d'abord les leçons générales, puis publier le parcours. Un parcours ne peut pas être publié sans au moins une leçon générale publiée.
8. Les contenus PERSONAL et SENSITIVE restent bloqués dans l'API publique tant que les contrôles d'âge et la diffusion privée ne sont pas implémentés. Le CMS permet aussi de créer et modifier les quiz des leçons générales ; les bonnes réponses ne sont jamais envoyées par l'API de lecture.

Ne téléverse aucune donnée personnelle, image privée ou information intime d'une utilisatrice sur Cloudinary avec ce système de médias publics.

Le journal est désactivé par défaut. Son chiffrement actuel est effectué côté serveur en AES-256-GCM : l'accès aux notes est limité au compte propriétaire dans l'API, mais le serveur détient la clé et peut techniquement les déchiffrer. L'espace membre propose également un export JSON des données Éclora et une demande de suppression de compte ; ces fonctions doivent être testées sur un compte de test avant toute ouverture publique. Ce n'est pas un chiffrement de bout en bout. Ne passe pas `JOURNAL_ENABLED=true` avant revue indépendante de la sécurité, validation juridique et mise en place des règles de protection adaptées aux mineures. Ne change jamais la clé sans procédure de migration des données ; conserve une sauvegarde sécurisée de la clé.

## 6. Avant toute mise en ligne

- Choisir l'hébergeur du backend et créer son service.
- Déployer le frontend sur Vercel et le backend sur un hébergeur Node compatible.
- Ajouter toutes les variables d'environnement dans les tableaux de bord des hébergeurs.
- Mettre à jour les URL Supabase autorisées avec les domaines de production.
- Configurer HTTPS et un domaine personnalisé si souhaité.
- Configurer les sauvegardes PostgreSQL et tester une restauration.
- Vérifier les journaux, alertes et limites de coûts.
- Faire examiner les textes sensibles par des professionnelles qualifiées.
- Faire valider les règles de protection des mineures, le consentement parental lorsque requis, la confidentialité, les durées de conservation et les obligations légales dans les pays ciblés.
- Tester les parcours d'inscription, de suppression de compte, d'accès aux données et de signalement.
- Ne pas ouvrir publiquement les fonctions de journal intime ou de contenus sensibles tant que leurs règles de confidentialité et leur sécurité n'ont pas été validées.

## 7. Ce qui n'est pas encore activé

À ce stade, l'inscription Supabase et les premières routes API sont préparées dans le code, mais l'intégration réelle dépend de la configuration des services. Le tableau de bord éditorial de base est accessible sur `/administration` après activation du rôle administratrice. Il permet de créer les univers, parcours et leçons, de téléverser des médias sur Cloudinary et de publier des contenus après les contrôles prévus. La vérification d'âge, les règles pays par pays, le consentement parental lorsque requis, la revue indépendante du chiffrement et la mise en service du journal, les paiements et le déploiement ne doivent pas être considérés comme opérationnels tant qu'ils n'ont pas été développés, configurés et testés. Consulter aussi `docs/securite-et-protection-mineures.md`.
