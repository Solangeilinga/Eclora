# Analyse juridique préliminaire — Burkina Faso

**Périmètre de lancement retenu : Burkina Faso uniquement.**

Dernière mise à jour : 29 novembre 2026.
Statut : repérage documentaire initial, non un avis juridique et non une validation de lancement.

## 1. Portée et limites

Éclora vise des adolescentes de 13 à 17 ans et des adultes de 18 ans et plus. Le pays de lancement retenu est le Burkina Faso. Cette note se concentre donc sur le droit burkinabè. Elle ne vaut pas avis juridique et doit être validée par un juriste burkinabè avant toute ouverture publique aux mineures.

L'applicabilité d'une loi dépend notamment du lieu d'établissement de l'entité qui exploite Éclora, des personnes ciblées, des lieux où les données sont collectées ou traitées, de l'offre de services, des sous-traitants et des transferts internationaux. Une interface en français ne suffit pas à déterminer le droit applicable.

## 2. Résultats de première lecture par pays

### Burkina Faso

- Une nouvelle loi n°037-2026/ALP du 3 août 2026 portant protection des personnes à l'égard du traitement des données personnelles a été promulguée par le décret n°2026-1034/PF du 22 septembre 2026. Son article 68 abroge la loi n°001-2021/AN et les dispositions antérieures contraires. L'article 67 prévoit un délai de mise en conformité de six mois à compter de son entrée en vigueur ; la date exacte d'entrée en vigueur et le régime transitoire doivent être confirmés avec la CIL ou un juriste local.
- Son champ d'application vise aussi, sous conditions, les responsables non établis au Burkina Faso qui offrent des services ou traitent les données de personnes situées dans le pays (article 3).
- Le consentement préalable est le principe général, avec plusieurs exceptions (article 11). Les données de santé, de vie sexuelle et d'autres catégories sensibles sont encadrées spécifiquement (article 26).
- Une analyse d'impact est requise dans certains traitements à risque élevé, notamment les données de mineurs à grande échelle, les données de santé à grande échelle et l'utilisation de systèmes d'IA (article 28).
- Le texte prévoit une notification à l'autorité dans les 48 heures pour certaines violations présentant un risque pour les droits et libertés (article 24).
- Les transferts vers l'étranger figurent parmi les traitements soumis à autorisation préalable (article 37). Les articles 46 à 48 prévoient en plus un régime d'adéquation, des clauses de confidentialité et de réversibilité ainsi que des garanties techniques. Ce point est déterminant si Éclora utilise des prestataires cloud dont les données sont hébergées hors du Burkina Faso.
- La recherche du texte n'a pas fait apparaître de disposition explicite fixant un âge numérique de consentement spécifique aux mineurs. Cela ne signifie pas qu'aucune règle de capacité, de représentation ou de protection de l'enfant ne s'applique : ce point doit être confirmé par un juriste burkinabè.

Source principale : décret de promulgation et loi n°037-2026/ALP publiés par la CIL : https://cil.bf/wp-content/uploads/2026/10/DECRET-N%C2%B02026-1034-PF.pdf

## 3. Mode de test et conséquences pour Éclora

Pendant les tests, toutes les utilisatrices disposent des mêmes fonctionnalités, y compris le journal personnel, les parcours, les leçons et les quiz. Les contenus sont néanmoins personnalisés selon une tranche d'âge déclarative afin de proposer des sujets, exemples et quiz adaptés à chaque étape de vie. Cette déclaration ne constitue pas une vérification de l'âge et ne tranche pas les obligations juridiques applicables. Avant le lancement au Burkina Faso, les règles d'accès, de capacité, de consentement parental éventuel et de protection des données devront être validées par un juriste local.

## 4. Conséquences à traiter avant le lancement

1. Le choix actuel d'une tranche déclarée (13–15, 16–17, 18+) ne vérifie pas l'âge réel. La nouvelle loi doit être lue avec les règles burkinabè de capacité, de représentation et de protection de l'enfant afin de déterminer quand l'accord d'un représentant légal est requis.
2. Il faut établir une matrice pays × tranche d'âge × type de données × base légale × consentement parental × formalité réglementaire × transfert international.
3. Le journal peut contenir spontanément des données de santé, de vie sexuelle, de violence ou d'autres données sensibles. Il faut traiter le journal comme un traitement à risque élevé, réaliser une analyse d'impact, définir une durée de conservation, un accès strict, les procédures de suppression et le sort des sauvegardes.
4. Les prestataires cloud (authentification, base de données, médias, hébergement, e-mail, analytics) doivent être inventoriés avec leur pays d'hébergement, leurs sous-traitants ultérieurs, leurs contrats, leurs accès de support et leurs mécanismes de transfert.
5. Éclora doit prévoir une information courte et compréhensible pour les adolescentes, une politique complète pour les adultes et responsables légaux, un canal d'exercice des droits, une procédure de retrait du consentement et un protocole de violation de données.
6. Les contenus de santé, sexualité, consentement, violences et sécurité doivent être validés par des personnes qualifiées ; la validation éditoriale ne remplace pas la validation juridique.

## 5. Décisions à prendre avant l'ouverture aux mineures

- Confirmer que le Burkina Faso est le seul pays d'ouverture initiale et définir les conditions d'accès depuis l'étranger.
- Identifier l'entité juridique responsable du traitement et son établissement.
- Obtenir un avis écrit d'un juriste burkinabè sur les traitements de données de mineures, la capacité et la représentation légale.
- Confirmer auprès de l'ARCOP/autorité de protection compétente (dénomination et compétences issues de la réforme 2026 à confirmer) les formalités préalables, déclarations ou autorisations.
- Valider le mécanisme d'assurance d'âge et de consentement parental pays par pays.
- Faire l'analyse d'impact relative à la protection des données (AIPD/DPIA), en particulier pour le journal et les données sensibles.
- Valider les transferts internationaux et les contrats des sous-traitants, en particulier si Supabase, Cloudinary, Vercel ou l'hébergement de la base stockent ou traitent des données hors du Burkina Faso.
- Rédiger les CGU, politique de confidentialité, politique de conservation, règles de modération et protocole de signalement.
- Ne pas activer le journal persistant ni les contenus sensibles pour les mineures avant ces validations.

## 6. Questions ouvertes pour le conseil juridique

- L'accès à une bibliothèque pédagogique sans profil public ni interaction sociale constitue-t-il, dans chaque pays, une offre directe de service de la société de l'information aux mineurs au sens des règles applicables ?
- Quelle preuve de l'autorité parentale est proportionnée et acceptable, sans collecter excessivement de documents d'identité ?
- Quelles formalités sont nécessaires pour traiter les notes du journal qui peuvent révéler la santé ou la vie sexuelle ?
- Le contenu du journal peut-il être qualifié de données de santé selon les usages et les finalités effectives d'Éclora ?
- Quelles obligations s'appliquent aux transferts vers les fournisseurs cloud et aux sauvegardes ?
- Quelles règles encadrent les demandes d'accès ou de suppression formulées par une mineure et les éventuelles demandes de son représentant légal ?
- Quelles obligations de signalement ou de protection s'appliquent si une utilisatrice révèle une situation de violence, d'exploitation ou un danger imminent ?

Cette note doit être actualisée et validée par un conseil burkinabè avant toute ouverture publique à des mineures.
