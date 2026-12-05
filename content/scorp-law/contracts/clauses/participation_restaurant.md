---
id: participation_restaurant
label: Participation (restauration)
required: false
when: sector.sectorId==restaurant
---

## Clause · Participation restauration

Le complément variable tient compte du chiffre d'affaires de {{clause.participation_restaurant.periodLabel}}, des objectifs de marge fixés par l'employeur et de l'assiduité du salarié.

Il est versé au plus tard **{{clause.participation_restaurant.paymentDelayDays}} jours** après la clôture comptable interne, dans la limite du plafond contractuel.

Les primes sont versées après impôts, dans la limite de **{{clause.participation_restaurant.bonusCapPercent}} % du bénéfice net après impôts** ({{legal.citationBonusCap}}). Aucun montant n'est dû si l'établissement n'a pas réalisé de résultat positif sur la période de référence, sous réserve du {{legal.shortTitle}}.

{{clause.participation_restaurant.commissionVentPersoBlock}}

{{clause.participation_restaurant.monthlyBonusCapBlock}}