---
title: "Inflation et érosion monétaire : pourquoi l'épargne qui dort perd de la valeur"
meta_description: "Comment l'inflation réduit le pouvoir d'achat de votre épargne, ce que signifie raisonner en euros constants et comment calculer un rendement réel."
level: debutant
reading_time: 4
order: 2
takeaways:
  - "L'inflation mesure la hausse générale des prix : elle est actuellement de {{ rate.inflation }} sur un an (INSEE)."
  - "Rendement réel ≈ rendement net − inflation."
  - "Avec 2 % d'inflation par an, 1 000 € n'ont plus que le pouvoir d'achat de 820 € au bout de 10 ans."
misconception:
  myth: "Mon argent est en sécurité sur mon compte courant : je ne perds rien."
  reality: "Le montant ne baisse pas, mais ce qu'il permet d'acheter diminue chaque année. C'est une perte invisible de pouvoir d'achat."
demo_widget:
  key: compound-interest
  defaults:
    real_terms: true
checklist:
  - "Comparez le taux net de vos placements à l'inflation du moment."
  - "Ne laissez sur le compte courant que le nécessaire du mois."
  - "Pour l'argent placé à long terme, raisonnez en euros constants."
quiz:
  title: "Validez vos acquis : Inflation et érosion monétaire"
  passing_score: 75
  questions:
    - type: "single"
      question: "Que mesure un montant exprimé en « euros constants » ?"
      options:
        - "Le solde nominal tel qu’il est affiché sur votre relevé bancaire"
        - "Le pouvoir d’achat réel d’une somme une fois corrigée de l’inflation"
        - "Un capital investi exclusivement à taux fixe garanti par l’État"
      correct: [1]
      explanation: "Les euros constants corrigent les montants nominaux (euros courants) de la hausse des prix afin de mesurer leur véritable pouvoir d’achat d’aujourd’hui."
    - type: "multiple"
      question: "Quelles affirmations sont exactes concernant l’inflation et votre épargne ? (Plusieurs réponses)"
      options:
        - "L’argent laissé sur un compte courant à 0 % subit un rendement réel négatif dès que l’inflation est positive"
        - "Le rendement réel d’un placement correspond environ à son rendement net diminué de l’inflation"
        - "Avec 2 % d’inflation annuelle, 1 000 € ne conservent qu’environ 820 € de pouvoir d’achat au bout de 10 ans"
      correct: [0, 1, 2]
      explanation: "Sans rémunération supérieure ou égale à la hausse des prix, le pouvoir d’achat s’érode d’année en année : il faut toujours comparer le rendement net à l’inflation."
related_articles:
  - investir-long-terme/interets-composes
  - investir-long-terme/pea-assurance-vie-per
  - epargne-fiscalite/epargne-de-precaution
---

L'inflation est la **hausse générale et durable des prix**. Quand elle atteint 2 % sur un an, un panier de courses à 100 € en coûte 102 l'année suivante. Votre épargne, elle, n'a pas bougé : elle permet donc d'acheter un peu moins.

## Euros courants et euros constants

- **Les euros courants** sont les montants tels qu'ils apparaissent sur vos relevés.
- **Les [euros constants](glossaire:euros-constants)** corrigent ces montants de l'inflation : ils mesurent le **pouvoir d'achat** réel.

| Inflation annuelle | Pouvoir d'achat de 1 000 € après 10 ans | après 20 ans |
|---|---|---|
| 1 % | 905 € | 820 € |
| 2 % | 820 € | 673 € |
| 3 % | 744 € | 554 € |

## Rendement nominal et rendement réel

Le **rendement réel** d'un placement est, en première approximation, son rendement net d'impôt **moins l'inflation** :

- un livret à {{ rate.livret_a }} net avec une inflation de {{ rate.inflation }} ;
- un compte courant à 0 % : rendement réel toujours négatif dès que les prix augmentent.

C'est pour cette raison que le taux du Livret A est en partie indexé sur l'inflation : il vise à protéger le pouvoir d'achat de l'épargne populaire.

## Comment se protéger ?

1. **Ne pas laisser dormir** sur le compte courant l'argent dont vous n'avez pas besoin ce mois-ci.
2. **Garder l'épargne de précaution sur des livrets** : leur rendement suit en partie l'inflation.
3. **Pour le long terme (8 ans et plus)**, accepter une part de risque sur des supports dont le rendement espéré dépasse l'inflation : actions via un PEA ou une assurance-vie. Voir [PEA, assurance-vie, PER](/investir-long-terme/pea-assurance-vie-per/).

Le démonstrateur ci-dessous affiche le résultat en euros constants : comparez avec l'affichage en euros courants pour mesurer l'effet de l'inflation.
