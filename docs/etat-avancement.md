# État d'avancement — Éclora

Dernière mise à jour : 2026-11-29.

## Présent dans le dépôt

- Monorepo pnpm avec frontend Next.js et backend Express.
- Identité visuelle et première landing page.
- Espace membre responsive en version aperçu.
- Page d'inscription / connexion Supabase SSR.
- Callback de confirmation d'e-mail.
- Proxy Next.js 16 pour rafraîchir les sessions Supabase et synchroniser les cookies.
- Protection serveur de la route /espace.
- Schéma Prisma pour univers, parcours, leçons, médias, quiz, profils et progression.
- Seed initial des cinq univers.
- Middleware de vérification JWT Supabase et contrôle de rôle admin.
- API publique du catalogue, des parcours et des leçons.
- API protégée du profil et de la progression des leçons.
- API de lecture de quiz qui ne renvoie pas les réponses correctes.
- API protégée de validation d'une réponse à un quiz.
- Pages de détail d'un parcours et d'une leçon, avec suivi de progression et restauration des étapes terminées.
- Client frontend pour appeler l'API avec le jeton Supabase.
- Documentation de démarrage propriétaire.

## En cours / incomplet

- Le catalogue de l'espace membre commence à lire les univers depuis l'API, mais les parcours et leçons détaillés ne sont pas encore entièrement intégrés dans l'interface.
- L'espace membre contient encore des contenus de démonstration.
- La progression est enregistrable depuis le lecteur de leçon et les étapes terminées sont affichées dans le détail d'un parcours.
- Le profil est récupéré depuis l'API ; l'édition du profil reste à connecter dans l'interface.
- Le journal est volontairement non persistant dans la maquette. Ne pas y saisir de données intimes réelles.
- Le téléversement signé Cloudinary est préparé côté administration ; la livraison optimisée/privée des médias et les tests de formats restent à finaliser.
- Le CMS couvre la création des univers, parcours et leçons, l'association des étapes et l'ajout de médias. L'édition avancée des contenus, la gestion des quiz, l'archivage et la prévisualisation restent à développer.
- Les règles d'accès selon les tranches d'âge ne sont pas encore implémentées. En attendant, l'API publique bloque les contenus PERSONAL et SENSITIVE.
- Les abonnements et paiements ne sont pas développés.
- Les pages légales ne sont pas rédigées.
- Le schéma Prisma inclut les versions Cloudinary ; la migration correspondante n'a pas encore été générée ni exécutée avec un projet Supabase configuré.
- Les tests réels n'ont pas été exécutés avec un projet Supabase configuré.
- Un workflow GitHub Actions de typecheck et build est ajouté ; son résultat n'a pas encore été vérifié dans cette session.
- Aucun déploiement de production n'est confirmé.

## Critère de lancement

Éclora ne doit pas être présentée comme prête pour le public tant que les tests, la sécurité des mineures, les validations éditoriales, les politiques de confidentialité, les sauvegardes et le déploiement n'ont pas été vérifiés.
