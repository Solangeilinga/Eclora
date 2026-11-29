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

## Contrôle par tranche d'âge actuellement implémenté

Le profil conserve uniquement une tranche déclarée (`13–15`, `16–17` ou `18+`), sans date de naissance complète. Les routes de catalogue, de parcours, de leçons, de quiz et de progression exigent une session authentifiée et une tranche d'âge renseignée. Les leçons et parcours peuvent définir un âge minimum et maximum conseillé ; l'API ne délivre le contenu que si toute la tranche du membre est incluse dans la plage autorisée. Les contenus PERSONAL et SENSITIVE restent bloqués dans les routes membres actuelles.

Ce mécanisme est un filtre de contenu fondé sur une déclaration, pas une vérification d'âge. Il ne permet pas de prouver l'âge réel ni de satisfaire à lui seul les obligations légales. Ne pas ouvrir le service aux mineures avant une analyse juridique et une méthode de vérification/assurance d'âge proportionnée au risque et aux pays ciblés.

Les quiz associés suivent les mêmes restrictions.

## Workflow éditorial de l'administration

1. Créer une leçon : elle est enregistrée en brouillon.
2. Ajouter le contenu et les médias.
3. Faire relire le contenu par une professionnelle lorsque le sujet l'exige.
4. Pour une leçon PERSONAL ou SENSITIVE, l'administratrice doit attester que la revue a été effectuée avant de pouvoir la publier.
5. Conserver une trace interne du processus de revue hors de la simple case de publication.

La case de revue dans l'interface est une attestation humaine. Elle ne prouve pas à elle seule la qualification de la personne ayant relu le contenu.

## À développer avant l'ouverture publique

- Vérification/assurance d'âge adaptée au risque et aux pays ciblés ; la tranche déclarée actuellement collectée ne suffit pas.
- Règles d'accès par pays, consentement parental lorsque requis et niveau de sensibilité.
- Information claire des mineures et, lorsque la loi l'exige, consentement parental.
- Tester la suppression complète de compte et l'export des données dans tous les scénarios, y compris les erreurs du fournisseur d'authentification et la suppression des données liées.
- Politique de conservation et suppression des journaux.
- Revue indépendante du modèle de chiffrement du journal, de la gestion/rotation/sauvegarde des clés et des procédures de restauration ; ne pas présenter le chiffrement serveur comme un chiffrement de bout en bout.
- Gestion des incidents, demandes de signalement et contacts d'aide.
- Revue juridique pays par pays pour les marchés visés.

Le journal dispose maintenant d'un chiffrement AES-256-GCM côté serveur et d'une isolation des notes par compte. Le serveur peut techniquement déchiffrer les notes : ce n'est pas du chiffrement de bout en bout. La fonction est désactivée par défaut via JOURNAL_ENABLED=false. Ne l'activer qu'après revue juridique, validation de la politique de confidentialité, de la conservation, des sauvegardes et des règles adaptées aux mineures.

Ne pas ouvrir les contenus sensibles, le journal intime persistant ou les fonctions sociales avant validation de ces points.


## Renforcements ajoutés le 29 novembre 2026

- Les routes du journal et l'export personnel renvoient désormais des en-têtes `Cache-Control: private, no-store` et `Pragma: no-cache` afin d'éviter la mise en cache HTTP de réponses contenant des notes.
- La liste des notes n'affiche plus d'extrait du texte ; elle indique seulement « Note personnelle ».
- L'interface explique explicitement que le chiffrement est effectué côté serveur et que l'équipe technique qui détient la clé pourrait techniquement déchiffrer les notes.
- Le journal demeure désactivé par défaut. Ces protections ne constituent pas une validation de sécurité ni une autorisation d'activation.

### Conditions techniques encore bloquantes pour le journal

1. Définir une durée de conservation par défaut, une politique d'effacement des sauvegardes et un processus de purge vérifiable.
2. Documenter l'emplacement de la clé, les personnes autorisées à la manipuler, sa sauvegarde hors ligne, la procédure de rotation et le plan de restauration. La perte de la clé rend les notes chiffrées irrécupérables ; une rotation nécessite un mécanisme de rechiffrement des entrées.
3. Faire réaliser une revue indépendante du chiffrement, des contrôles d'accès, des journaux techniques, des sauvegardes, des risques d'accès administrateur et des scénarios de suppression.
4. Vérifier que les outils d'observabilité, les journaux d'erreurs, les outils d'analyse et les services tiers ne reçoivent jamais le texte des notes.
5. Tester avec plusieurs comptes que lecture, modification et suppression sont strictement limitées au propriétaire ; tester les exports, les suppressions de compte et les échecs partiels.
6. Réaliser l'analyse d'impact et la validation juridique avant toute activation pour les mineures.

Ne jamais promettre une confidentialité absolue, un chiffrement de bout en bout ou une absence d'accès technique. Tant que ces conditions ne sont pas remplies, conserver `JOURNAL_ENABLED=false`.
