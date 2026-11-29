# Sécurité éditoriale et protection des mineures

## Règles de base

- Ne collecter que les informations nécessaires au fonctionnement du service.
- Ne pas demander une date de naissance complète si une tranche d'âge suffit.
- Ne pas activer de messagerie privée libre entre membres dans la première version.
- Ne pas rendre un journal personnel accessible aux administrateurs ou à d'autres membres par défaut.
- Ne pas présenter Éclora comme un service médical ou un service d'urgence.
- Prévoir des ressources d'aide et d'orientation adaptées aux pays de résidence.
- Faire relire les contenus de santé, de sexualité, de consentement et de sécurité par des professionnelles compétentes.
- Prévoir des règles distinctes pour les mineures et les adultes, après analyse juridique des pays ciblés.

## Blocage de publication actuellement appliqué

Tant que le système de tranches d'âge et ses contrôles d'accès ne sont pas implémentés, l'API publique ne sert que les leçons dont le niveau de sensibilité est GENERAL. Les leçons PERSONAL et SENSITIVE restent inaccessibles par les routes publiques, même si elles sont marquées comme publiées.

Les quiz associés suivent la même restriction.

## Workflow éditorial de l'administration

1. Créer une leçon : elle est enregistrée en brouillon.
2. Ajouter le contenu et les médias.
3. Faire relire le contenu par une professionnelle lorsque le sujet l'exige.
4. Pour une leçon PERSONAL ou SENSITIVE, l'administratrice doit attester que la revue a été effectuée avant de pouvoir la publier.
5. Conserver une trace interne du processus de revue hors de la simple case de publication.

La case de revue dans l'interface est une attestation humaine. Elle ne prouve pas à elle seule la qualification de la personne ayant relu le contenu.

## À développer avant l'ouverture publique

- Onboarding par tranche d'âge et vérification adaptée au risque.
- Règles d'accès par tranche d'âge, pays et niveau de sensibilité.
- Information claire des mineures et, lorsque la loi l'exige, consentement parental.
- Tester la suppression complète de compte et l'export des données dans tous les scénarios, y compris les erreurs du fournisseur d'authentification et la suppression des données liées.
- Politique de conservation et suppression des journaux.
- Revue indépendante du modèle de chiffrement du journal, de la gestion/rotation/sauvegarde des clés et des procédures de restauration ; ne pas présenter le chiffrement serveur comme un chiffrement de bout en bout.
- Gestion des incidents, demandes de signalement et contacts d'aide.
- Revue juridique pays par pays pour les marchés visés.

Le journal dispose maintenant d'un chiffrement AES-256-GCM côté serveur et d'une isolation des notes par compte. Le serveur peut techniquement déchiffrer les notes : ce n'est pas du chiffrement de bout en bout. La fonction est désactivée par défaut via JOURNAL_ENABLED=false. Ne l'activer qu'après revue juridique, validation de la politique de confidentialité, de la conservation, des sauvegardes et des règles adaptées aux mineures.

Ne pas ouvrir les contenus sensibles, le journal intime persistant ou les fonctions sociales avant validation de ces points.
