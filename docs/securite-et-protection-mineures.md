# Sécurité éditoriale et protection des mineures

## Mode de test actuel

Pendant la phase de test, Éclora ne filtre pas les fonctionnalités ni les contenus selon la tranche d'âge déclarée. Aucune tranche d'âge n'est demandée à l'entrée de l'espace membre. Les parcours, leçons et quiz publiés sont accessibles de la même manière à tous les comptes de test.

Les champs d'âge minimum et maximum du CMS sont conservés comme indications éditoriales éventuelles ; ils ne constituent pas actuellement des règles d'accès. Les contenus restent soumis aux règles éditoriales communes : seuls les contenus publiés et de sensibilité GENERAL sont servis par les routes membres. Cette règle est liée au statut éditorial et non à l'âge.

La tranche d'âge déclarée et les règles d'accès par âge pourront être réintroduites ou adaptées avant le lancement public, après validation juridique et opérationnelle au Burkina Faso. Le mode de test ne vaut pas validation du lancement public ni conformité juridique.

## Règles de sécurité conservées pendant les tests

- Ne collecter que les informations nécessaires au fonctionnement du service.
- Ne pas demander une date de naissance complète.
- Ne pas activer de messagerie privée libre entre membres dans la première version.
- Ne pas rendre un journal personnel accessible aux administrateurs ou à d'autres membres par défaut.
- Ne pas présenter Éclora comme un service médical ou un service d'urgence.
- Prévoir des ressources d'aide et d'orientation adaptées au pays de lancement.
- Faire relire les contenus de santé, de sexualité, de consentement et de sécurité par des professionnelles compétentes.

## Workflow éditorial de l'administration

1. Créer une leçon : elle est enregistrée en brouillon.
2. Ajouter le contenu et les médias.
3. Faire relire le contenu par une professionnelle lorsque le sujet l'exige.
4. Pour une leçon PERSONAL ou SENSITIVE, l'administratrice doit attester que la revue a été effectuée avant de pouvoir la publier.
5. Conserver une trace interne du processus de revue hors de la simple case de publication.

La case de revue dans l'interface est une attestation humaine. Elle ne prouve pas à elle seule la qualification de la personne ayant relu le contenu.

## À valider avant l'ouverture publique au Burkina Faso

- Déterminer les règles d'accès applicables aux mineures, les obligations de consentement parental éventuelles et les éventuelles obligations d'assurance d'âge.
- Obtenir un avis écrit d'un juriste burkinabè sur les traitements de données de mineures, la capacité et la représentation légale.
- Définir les règles d'accès par pays, consentement et niveau de sensibilité.
- Réaliser l'analyse d'impact relative à la protection des données lorsque requise, notamment pour le journal et les données sensibles.
- Tester la suppression complète de compte et l'export des données dans tous les scénarios, y compris les erreurs du fournisseur d'authentification.
- Définir une politique de conservation et de suppression des journaux.
- Faire réaliser une revue indépendante du modèle de chiffrement du journal, de la gestion/rotation/sauvegarde des clés et des procédures de restauration.
- Vérifier que les outils d'observabilité, les journaux d'erreurs, les outils d'analyse et les services tiers ne reçoivent jamais le texte des notes.
- Inventorier les prestataires cloud, leurs lieux d'hébergement, leurs sous-traitants et les transferts internationaux.
- Prévoir la gestion des incidents, les demandes de signalement et les contacts d'aide.
- Valider les CGU, la politique de confidentialité, la politique de conservation et les règles de modération.

## Journal personnel

Le journal dispose d'un chiffrement AES-256-GCM côté serveur et d'une isolation des notes par compte. Le serveur peut techniquement déchiffrer les notes : ce n'est pas du chiffrement de bout en bout. La fonction reste contrôlée par le paramètre global `JOURNAL_ENABLED` et doit être activée uniquement après configuration et revue de sécurité. Cette désactivation éventuelle s'applique à tous les comptes, indépendamment de l'âge.

Les routes du journal et l'export personnel renvoient des en-têtes `Cache-Control: private, no-store` et `Pragma: no-cache`. La liste des notes n'affiche pas d'extrait du texte. L'interface explique que le chiffrement est effectué côté serveur et que l'équipe technique qui détient la clé pourrait techniquement déchiffrer les notes.

### Conditions techniques à traiter avant activation du journal

1. Définir une durée de conservation par défaut, une politique d'effacement des sauvegardes et un processus de purge vérifiable.
2. Documenter l'emplacement de la clé, les personnes autorisées à la manipuler, sa sauvegarde hors ligne, la procédure de rotation et le plan de restauration. La perte de la clé rend les notes chiffrées irrécupérables ; une rotation nécessite un mécanisme de rechiffrement des entrées.
3. Faire réaliser une revue indépendante du chiffrement, des contrôles d'accès, des journaux techniques, des sauvegardes, des risques d'accès administrateur et des scénarios de suppression.
4. Tester avec plusieurs comptes que lecture, modification et suppression sont strictement limitées au propriétaire ; tester les exports, les suppressions de compte et les échecs partiels.

Ne jamais promettre une confidentialité absolue, un chiffrement de bout en bout ou une absence d'accès technique.
