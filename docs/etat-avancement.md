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
- API d'administration pour créer, modifier et supprimer les quiz des leçons générales.
- Éditeur de quiz dans le CMS avec questions, réponses et choix de la bonne réponse.
- Affichage des quiz dans le lecteur de leçon ; les réponses correctes restent côté serveur.
- Pages de détail d'un parcours et d'une leçon, avec suivi de progression et restauration des étapes terminées.
- Client frontend pour appeler l'API avec le jeton Supabase.
- Documentation de démarrage propriétaire.

## En cours / incomplet

- Le catalogue, les parcours détaillés et le lecteur de leçons sont connectés à l'API. L'expérience reste à tester avec des contenus réels.
- L'espace membre contient encore des contenus de démonstration.
- La progression est enregistrable depuis le lecteur de leçon et les étapes terminées sont affichées dans le détail d'un parcours.
- Le profil est récupéré et le nom affiché peut être modifié depuis l'espace membre. L'export JSON des données applicatives et la suppression de compte via Supabase Admin API sont ajoutés ; la suppression complète dépend de la clé service_role côté serveur et doit être testée sur un compte de test.
- Le journal dispose d'une interface de notes, d'une API authentifiée et d'un chiffrement AES-256-GCM côté serveur. Les notes sont isolées par compte et peuvent être modifiées/supprimées. Les réponses journal/export ont des en-têtes anti-cache et la liste des notes n'affiche plus d'extraits. Le serveur peut techniquement déchiffrer les notes : ce n'est pas du chiffrement de bout en bout. La fonction reste désactivée par défaut (`JOURNAL_ENABLED=false`) jusqu'à revue indépendante, politique de conservation, gestion/rotation des clés, analyse d'impact et validation juridique.
- Le téléversement signé Cloudinary et la livraison des médias publics sont préparés. Les transformations optimisées, la diffusion privée et les tests de formats restent à finaliser.
- Le CMS couvre la création des univers, parcours et leçons, l'association des étapes, l'ajout de médias et la gestion des quiz. L'édition avancée du texte des leçons, l'archivage et la prévisualisation restent à développer.
- Attestation déclarative d'âge minimum de 13 ans à l'inscription et onboarding de tranche d'âge (13–15, 16–17, 18+), sans date de naissance complète. Les routes de catalogue, parcours, leçons, quiz et progression sont authentifiées et filtrent les contenus selon la plage d'âge recommandée. Ce n'est pas une vérification d'âge ; une assurance d'âge proportionnée, les règles pays par pays et le consentement parental lorsque requis restent à définir. Les contenus PERSONAL et SENSITIVE restent bloqués.
- Les abonnements et paiements ne sont pas développés.
- Une analyse juridique préliminaire des mineures a été ajoutée pour le Burkina Faso, le Bénin, le Sénégal, le Maroc et la France. Elle reste à faire valider par des juristes locaux et à compléter pour les pays de lancement définitifs. Les pages légales ne sont pas encore rédigées.
- Le schéma Prisma inclut les versions Cloudinary et les entrées de journal chiffrées ; les migrations sont présentes dans le dépôt mais ne sont pas encore exécutées sur une base de données configurée.
- Le CMS permet de marquer une leçon comme nécessitant une revue experte même si elle est classée GENERAL. La publication des leçons PERSONAL/SENSITIVE ou marquées comme nécessitant une revue experte exige la date, le nom et la qualification déclarée de la personne ayant relu le contenu. Toute modification importante invalide la revue précédente et renvoie une leçon publiée en statut REVIEW. Ces champs restent une déclaration humaine, pas une vérification de diplôme.
- Un guide éditorial et un premier backlog de contenus ont été ajoutés. Aucun de ces contenus n'est considéré comme rédigé ou validé par une professionnelle à ce stade.
- Les tests réels n'ont pas été exécutés avec un projet Supabase configuré.
- Le workflow GitHub Actions de typecheck et build a été exécuté avec succès sur le commit `1777ec1` (29 novembre 2026).
- Aucun déploiement de production n'est confirmé.

## Critère de lancement

Éclora ne doit pas être présentée comme prête pour le public tant que les tests, la sécurité des mineures, les validations éditoriales, les politiques de confidentialité, les sauvegardes et le déploiement n'ont pas été vérifiés.
