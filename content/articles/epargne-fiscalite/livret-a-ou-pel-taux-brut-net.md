---
title: "Livret A ou PEL : taux brut ou taux net, lequel rapporte vraiment le plus ?"
meta_description: "Le PEL affiche un taux plus élevé que le Livret A, mais c'est un taux brut. Après le PFU de 30 %, lequel rapporte le plus ? Calcul et explications."
level: debutant
reading_time: 5
order: 2
featured: true
takeaways:
  - "Le Livret A ({{ rate.livret_a }}) est exonéré d'impôt : son taux est déjà net."
  - "Le PEL affiche {{ rate.pel }} brut : après le PFU de 30 %, il rapporte {{ rate.pel|net }} net."
  - "Comparez toujours deux placements sur leur taux net, après impôt et prélèvements sociaux."
misconception:
  myth: "Le PEL à 2 % rapporte plus que le Livret A à 1,70 %."
  reality: "Après le PFU de 30 %, un PEL à 2 % brut ne rapporte que 1,40 % net. Avec 8 000 € au départ et 200 € par mois pendant 5 ans, le PEL rapporte environ 995 € nets d'intérêts, contre environ 1 200 € pour le Livret A."
demo_widget:
  key: savings-livrets-pel
  defaults:
    product: pel
    initial: 8000
    monthly: 200
    horizon_months: '60'
checklist:
  - "Repérez si le taux annoncé est brut ou net."
  - "Pour un taux brut soumis au PFU, multipliez-le par 0,7 pour obtenir le taux net."
  - "Remplissez d'abord Livret A et LDDS avant d'ouvrir un PEL pour le rendement."
  - "N'ouvrez un PEL que si vous pouvez verser au moins 45 € par mois."
quiz:
  title: "Testez vos réflexes : Taux brut vs Taux net"
  passing_score: 75
  questions:
    - type: "single"
      question: "Pourquoi un PEL ouvert aujourd’hui à 2,00 % brut rapporte-t-il moins qu’un Livret A à 1,70 % ?"
      options:
        - "Parce que les intérêts du PEL ne sont versés que tous les 4 ans"
        - "Parce que les intérêts du PEL sont soumis au PFU de 30 %, ramenant son taux net à 1,40 %"
        - "Parce que le plafond du PEL est inférieur à celui du Livret A"
      correct: [1]
      explanation: "Le PFU (Flat Tax de 30 %) prélève 12,8 % d’impôt sur le revenu et 17,2 % de prélèvements sociaux : 2,00 % × 0,70 = 1,40 % net, contre 1,70 % totalement exonéré sur le Livret A."
    - type: "multiple"
      question: "Quels placements sont totalement exonérés d’impôt et de prélèvements sociaux ? (Plusieurs réponses)"
      options:
        - "Le Livret A"
        - "Le PEL récent"
        - "Le LEP"
        - "Le LDDS"
      correct: [0, 2, 3]
      explanation: "Le Livret A, le LDDS et le LEP sont 100 % exonérés d’impôt et de prélèvements sociaux."
related_articles:
  - epargne-fiscalite/comprendre-sa-fiscalite
  - epargne-fiscalite/eviter-erreurs-fiscales-epargne
  - epargne-fiscalite/pel-cel
  - epargne-fiscalite/epargne-de-projet
---

Le taux d'un PEL est souvent présenté comme plus attractif que celui du Livret A. Pourtant, les deux taux ne se comparent pas directement : **l'un est brut, l'autre est net**.

## Taux brut, taux net : la différence

- **Le [taux brut](glossaire:taux-brut-net)** est le taux affiché, avant impôt et prélèvements sociaux.
- **Le taux net** est ce que vous percevez réellement.

Le **Livret A** est exonéré d'impôt et de prélèvements sociaux : son taux brut est égal à son taux net, soit {{ rate.livret_a }}.

Les intérêts d'un **PEL** ouvert depuis 2018 sont soumis au [prélèvement forfaitaire unique](glossaire:pfu) (PFU) de 30 % : 12,8 % d'impôt sur le revenu et 17,2 % de prélèvements sociaux. Sur 100 € d'intérêts bruts, vous en percevez 70 *(sauf si votre [TMI](glossaire:tmi) est à 0 % ou 11 % et que vous optez pour le barème : voir [Utiliser sa fiscalité pour ne pas perdre d'argent](/epargne-fiscalite/eviter-erreurs-fiscales-epargne/))*.

> **Taux net = taux brut × (1 − 30 %)**
> Pour le PEL : {{ rate.pel }} brut × 0,7 = **{{ rate.pel|net }} net**.

## Le calcul sur un exemple

Prenons 8 000 € de versement initial et 200 € par mois pendant 5 ans, soit **20 000 € versés**. Avec un Livret A à 1,70 % et un PEL à 2 % brut :

| | Livret A (1,70 %) | PEL (2 % brut) |
|---|---|---|
| Intérêts bruts | ≈ 1 200 € | ≈ 1 422 € |
| PFU (30 %) | 0 € | ≈ − 427 € |
| **Intérêts nets** | **≈ 1 200 €** | **≈ 995 €** |

Le PEL rapporte environ **200 € de moins** sur la période, malgré un taux affiché plus élevé. Le démonstrateur ci-dessous refait le calcul avec les taux officiels du jour : changez de produit pour comparer.

## Pourquoi les calculs diffèrent aussi dans le temps

- **Le Livret A** calcule ses intérêts par [quinzaine](glossaire:quinzaine) : voir [La règle des quinzaines](/epargne-fiscalite/regle-des-quinzaines/).
- **Le PEL** les calcule **au jour le jour** et les capitalise au 31 décembre, déjà diminués du PFU.

## Le PEL a-t-il encore un intérêt ?

Oui, dans deux cas :

1. **Son taux est garanti** pendant toute la durée du plan, alors que celui du Livret A peut baisser. Si le Livret A passe sous le taux net du PEL, le PEL redevient compétitif.
2. **Vous avez rempli vos livrets** et cherchez un support sans risque pour un projet immobilier à moyen terme.

Ses contraintes : au moins **45 € de versement par mois** (540 € par an), un premier versement de 225 €, et tout retrait entraîne la clôture du plan. Voir [PEL et CEL](/epargne-fiscalite/pel-cel/).
