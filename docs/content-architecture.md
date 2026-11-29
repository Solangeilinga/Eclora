# Architecture des contenus — Éclora

## Objectif

Organiser les ressources pédagogiques de façon à pouvoir publier des articles, des leçons, des parcours guidés, des vidéos, des audios et des quiz sans mélanger le contenu éditorial et les données de progression des membres.

## Univers

1. **Mon corps, moi** — puberté, cycle menstruel, hygiène et connaissance du corps.
2. **Ma confiance** — estime de soi, affirmation, comparaison et image de soi.
3. **Mes relations** — respect, communication, limites et consentement.
4. **Mon intimité** — vie privée, sécurité numérique, pression, coercition et sextorsion.
5. **Mon évolution** — habitudes, réflexion personnelle, organisation et développement.

## Types de contenu

- Article : texte structuré avec titres, paragraphes, listes et illustrations.
- Vidéo : média hébergé sur Cloudinary, avec titre, durée, transcription et sous-titres si disponibles.
- Audio : média hébergé sur Cloudinary, avec transcription lorsque possible.
- Leçon : unité pédagogique pouvant combiner texte, média et activité.
- Parcours : suite ordonnée de leçons avec objectifs et durée indicative.
- Quiz : questions à choix multiples ou réponses courtes non sensibles, utilisées pour vérifier la compréhension.
- Exercice : activité guidée réalisable sans publier les réponses.

## Cycle éditorial

Chaque ressource doit disposer au minimum de :
- un titre et un identifiant stable ;
- un univers et un type ;
- un résumé et un objectif pédagogique ;
- une tranche d'âge ou un niveau de maturité visé ;
- une indication de sensibilité ;
- un statut éditorial : brouillon, en révision, approuvé, publié ou archivé ;
- un auteur ou une personne responsable ;
- une date de dernière révision.

Les contenus portant sur la santé, la sexualité, la sécurité ou les situations de violence doivent être relus par une personne qualifiée avant publication. Les informations médicales doivent être contextualisées et ne pas remplacer une consultation professionnelle.

## Médias Cloudinary

Cloudinary héberge les fichiers images, illustrations, vidéos et audios. La base de données conserve uniquement les métadonnées nécessaires : identifiant/public ID, type de média, durée, texte alternatif, transcription, légende et statut de publication.

Les secrets Cloudinary restent exclusivement côté serveur. Les médias privés ou réservés à certains accès doivent être délivrés via une vérification côté backend et des URLs signées lorsque nécessaire.

## Progression

La progression doit être séparée du contenu éditorial :
- parcours commencé ;
- leçon consultée ou terminée ;
- quiz soumis et score, si pertinent ;
- date de dernière activité.

Ne pas enregistrer les réponses libres sensibles dans les statistiques de progression.

## Protection des membres

- Ne pas demander de date de naissance exacte si une tranche d'âge suffit.
- Prévoir des expériences et protections adaptées aux mineures.
- Ne pas proposer de messagerie privée libre entre membres dans le MVP.
- Ne pas rendre les journaux personnels accessibles aux équipes éditoriales.
- Limiter les données collectées et définir une durée de conservation.
- Prévoir des informations de sécurité et des ressources d'aide adaptées au pays de l'utilisatrice.
- Les parcours ne doivent jamais présenter un quiz ou un score comme un diagnostic médical ou psychologique.

## Hors périmètre MVP

Messagerie entre membres, réseau social ouvert, assistant conversationnel IA, consultations professionnelles et paiement récurrent. Ces fonctionnalités nécessitent des décisions produit, juridiques et de sécurité supplémentaires.
