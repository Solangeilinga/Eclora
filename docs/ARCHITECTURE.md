# Architecture initiale

## Applications

- `frontend/`: Next.js App Router, React et TypeScript.
- `backend/`: API REST Node.js / Express 5 / TypeScript.
- `packages/`: contrats et schémas partagés (à ajouter au besoin).
- `supabase/`: migrations SQL et configuration PostgreSQL (à ajouter).

## Données et médias

- PostgreSQL héberge les données structurées : comptes applicatifs, contenus, parcours, modules, quiz et progression.
- Cloudinary héberge les fichiers médias (images, illustrations, audio et vidéo).
- La base ne conserve que les métadonnées et identifiants des médias, jamais les fichiers binaires.
- Les secrets Cloudinary restent exclusivement côté serveur. Les signatures d'upload seront générées par l'API après vérification des droits.

## Authentification

La solution d'authentification n'est pas encore activée. Décision à prendre avant de développer les comptes et les espaces privés. Ne pas créer un système maison de stockage de mots de passe.

## Principes

- API et interface séparées.
- Validation serveur de toutes les entrées.
- Autorisation vérifiée côté API, jamais uniquement dans l'interface.
- Secrets dans les variables d'environnement.
- Pas de données personnelles réelles dans les jeux de données de développement.
