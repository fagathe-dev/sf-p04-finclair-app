---
title: "La règle des quinzaines : quand verser et quand retirer sur un livret"
meta_description: "Comment sont calculés les intérêts du Livret A, du LDDS, du LEP et du CEL par quinzaine, et les bonnes dates pour verser ou retirer de l'argent."
level: intermediaire
reading_time: 4
order: 5
takeaways:
  - "L'année est découpée en 24 quinzaines : du 1er au 15 et du 16 à la fin du mois."
  - "Un versement rapporte à partir de la quinzaine suivante ; un retrait cesse de rapporter dès la quinzaine en cours."
  - "Versez avant le 1er ou le 16, retirez juste après le 15 ou en fin de mois."
misconception:
  myth: "Les intérêts d'un livret sont calculés au jour le jour."
  reality: "Pour le Livret A, le LDDS, le LEP et le CEL, ils sont calculés par quinzaine. Un versement le 2 du mois ne rapporte rien avant le 16."
demo_widget:
  key: savings-livrets-pel
  defaults:
    product: livret_a
    horizon_months: '12'
checklist:
  - "Programmez vos versements automatiques le 28, 29 ou 30 du mois."
  - "Pour un retrait prévu, attendez le 16 ou le 1er si vous le pouvez."
quiz:
  title: "Validez vos acquis : La règle des quinzaines"
  passing_score: 75
  questions:
    - type: "single"
      question: "Si vous effectuez un versement sur votre Livret A le 10 mars, à partir de quelle date produit-il des intérêts ?"
      options:
        - "Dès le 10 mars au soir"
        - "À partir du 16 mars (début de la quinzaine suivante)"
        - "Seulement à partir du 1er avril"
      correct: [1]
      explanation: "Un versement effectué entre le 1er et le 15 du mois commence à produire des intérêts le 16 du même mois."
    - type: "multiple"
      question: "Quelles sont les bonnes pratiques pour ne perdre aucune quinzaine d’intérêts sur un livret réglementé ? (Plusieurs réponses)"
      options:
        - "Verser son épargne juste avant le 1er ou le 16 du mois"
        - "Effectuer ses retraits le 15 ou le dernier jour du mois (ou dès le 1er / 16)"
        - "Verser systématiquement le 2 du mois et retirer le 14"
      correct: [0, 1]
      explanation: "Un versement commence à rapporter à la quinzaine suivante et un retrait annule les intérêts de la quinzaine en cours : on verse donc en fin de quinzaine et on retire en tout début de quinzaine."
related_articles:
  - epargne-fiscalite/livret-a-ldds
  - epargne-fiscalite/epargne-de-precaution
---

Sur les livrets réglementés (Livret A, LDDS, LEP) et le CEL, les intérêts ne sont pas calculés jour par jour mais **par quinzaine**. Connaître cette règle permet de ne pas perdre d'intérêts inutilement.

## Le principe

L'année compte **24 quinzaines** : du 1er au 15 et du 16 au dernier jour de chaque mois.

- **Un versement** commence à produire des intérêts **à partir de la quinzaine suivante** : versé le 10 mars, il rapporte à partir du 16 mars ; versé le 20 mars, à partir du 1er avril.
- **Un retrait** cesse de produire des intérêts **dès le début de la quinzaine en cours** : retiré le 20 mars, l'argent ne rapporte plus rien depuis le 16 mars.

## Les bons réflexes

| Opération | Moment idéal | Pourquoi |
|---|---|---|
| Versement | Juste avant le 1er ou le 16 | Il rapporte dès la quinzaine qui commence |
| Retrait | Le 15 ou le dernier jour du mois | La quinzaine écoulée a déjà été rémunérée |

**Exemple** : 10 000 € versés le 2 mars au lieu du 28 février font perdre une quinzaine d'intérêts, soit environ 10 000 × {{ rate.livret_a }} ÷ 24.

## Quand les intérêts sont-ils versés ?

Les intérêts de l'année sont calculés et **ajoutés au livret le 31 décembre**. Ils produisent à leur tour des intérêts l'année suivante : ce sont des [intérêts composés](glossaire:interets-composes). Si vous clôturez un livret en cours d'année, les intérêts acquis vous sont versés à la clôture.

## Et le PEL ?

Le PEL ne suit pas cette règle : ses intérêts sont calculés **au jour le jour** et capitalisés au 31 décembre, nets du PFU de 30 %. Voir [Livret A ou PEL : taux brut ou taux net ?](/epargne-fiscalite/livret-a-ou-pel-taux-brut-net/).
