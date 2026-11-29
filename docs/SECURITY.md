# Sécurité et protection des utilisatrices

Ces règles sont des exigences de conception, pas une déclaration de conformité juridique.

- Collecter le minimum de données personnelles nécessaire.
- Ne jamais stocker de mots de passe en clair.
- Ne jamais exposer les secrets Supabase ou Cloudinary dans le navigateur.
- Vérifier l'authentification et les droits sur chaque route privée de l'API.
- Protéger les formulaires contre les entrées invalides et limiter les tailles de requêtes.
- Prévoir limitation de débit, journalisation prudente et surveillance des erreurs avant la production.
- Ne pas journaliser le contenu des journaux intimes, les mots de passe, les tokens ou les données sensibles.
- Aucun système de messagerie privée libre entre membres dans le MVP.
- Prévoir un mécanisme de signalement et une procédure de modération des contenus.
- Concevoir une expérience adaptée aux mineures : règles d'âge, consentement et obligations légales à définir selon les pays ciblés.
- Les journaux personnels doivent être privés par défaut, avec des règles d'accès et de suppression explicites.
- Faire relire les contenus liés à la santé et aux sujets sensibles par des professionnelles qualifiées.
- Réaliser une revue de sécurité et de confidentialité avant tout lancement public.
