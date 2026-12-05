## 1. Objet

{{#module_missionObject}}
Le présent acte est conclu entre **{{clientLegalName}}** (« le Client ») et **{{cabinetLegalName}}** (« le Cabinet »), avocats inscrits au barreau de Los Santos.

{{missionObject}}
{{/module_missionObject}}
{{^module_missionObject}}
Le présent acte est conclu entre **{{clientLegalName}}** (« le Client ») et **{{cabinetLegalName}}** (« le Cabinet »), avocats inscrits au barreau de Los Santos.

Le Cabinet est mandaté selon les prestations décrites aux présentes et dans le respect du secret professionnel.
{{/module_missionObject}}

{{#module_mediaTraining}}
Le Client bénéficie d'un module **media training** et de protocoles de prise de parole validés par le Cabinet.
{{/module_mediaTraining}}

{{#module_crisisCell}}
Une **cellule de crise** est activable dans la limite des heures convenues aux présentes.
{{/module_crisisCell}}

{{#module_dojLiaison}}
Toute communication sensible avec le Department of Justice ou les médias est soumise à validation préalable du Cabinet.
{{/module_dojLiaison}}

{{#module_comparution}}
Les honoraires prévoient le cas échéant un **déplacement / comparution** devant la juridiction compétente, selon les actes convenus aux présentes.
{{/module_comparution}}

{{#module_plea}}
Un **plea** (transaction ou plaidoyer) pourra être conduit sur la phase concernée, distinct d'un procès contradictoire complet.
{{/module_plea}}

{{#module_proces}}
Une **instruction contradictoire (procès)** est envisagée sur la phase concernée. Plea et procès ne se cumulent pas sur la même phase.
{{/module_proces}}

## 2. Secret professionnel

Le Client reconnaît le secret professionnel de l'avocat. Les obligations de confidentialité survivent **{{confidentialiteSurvieAnnees}} ans** après la fin de la mission.

## 3. Honoraires

{{lineItemsBlock}}

**Total convenu : {{packageTotal}}** (USD, Los Santos).

{{#module_echeancier}}
Acompte à la signature : **{{echeancierAcomptePct}} %** du total. Solde : **{{echeancierSoldeLabel}}**.
{{/module_echeancier}}

{{#module_depassement}}
Tout dépassement horaire convenu est facturé **{{amountDepassementHoraire}}** USD par heure sur justification.
{{/module_depassement}}

{{#module_retainer}}
Retainer mensuel : **{{retainerMensuelUsd}}** pour **{{heuresInclusesMois}}** heures incluses par mois.
{{/module_retainer}}

## 4. Durée

Durée initiale : **{{dureeMois}} mois**, sauf résiliation ou renouvellement convenu par écrit.

## 5. Droit applicable

Droit de l'État de San Andreas. Tribunal compétent : Los Santos.

## 6. Signatures

Fait à Los Santos, le **{{contractDate}}**.