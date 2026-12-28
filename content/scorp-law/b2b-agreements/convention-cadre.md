## 1. Objet

Convention cadre entre **{{partyALegalName}}** (« Partie A ») et **{{partyBLegalName}}** (« Partie B »), secteur **{{sectorLabel}}**.

Les parties conviennent d'un cadre de prestations réciproques ou unilatérales, selon la grille et les offres annexées au présent acte.

## 2. Facturation

La facturation s'effectue sur une base **{{billingFrequencyLabel}}**. La structure désignée comme **payeuse** au formulaire portail règle les montants dus selon les lignes convenues.

{{bankingCoordBlock}}

{{lineItemsBlock}}

**Total indicatif convenu : {{packageTotal}}** (USD, Los Santos).

{{#module_inKind}}
### Contreparties en nature

{{inKindBlock}}
{{/module_inKind}}

{{#module_discountsDetail}}
### Remises convenues

{{discountsBlock}}
{{/module_discountsDetail}}

## 3. Remises générales

{{#module_remises}}
Remise contractuelle : **{{remisePercent}} %** sur les prestations éligibles, dans la limite de **{{remisePlafondUsd}}** USD par période de facturation.
{{/module_remises}}

{{#module_customArticles}}
## Articles particuliers

{{customArticlesBlock}}
{{/module_customArticles}}

## 4. Validation

{{#module_cabinetVisaRequired}}
La présente convention n'engage les parties qu'après acceptation de la contrepartie et visa de validité délivré par le cabinet Scorpion (contrôle de cohérence, sans qualité de co-contractant).
{{/module_cabinetVisaRequired}}

{{#module_cabinetVisaOptional}}
{{cabinetVisaOptionalNote}}
{{/module_cabinetVisaOptional}}

{{#module_cabinetVisaNone}}
{{cabinetVisaOptionalNote}}
{{/module_cabinetVisaNone}}

## 5. Durée

Durée initiale : **{{dureeSemaines}} semaines** à compter du **{{contractDate}}**, renouvelable par accord écrit.

## 6. Signatures

Fait à Los Santos, le **{{contractDate}}**.

{{#module_coPresent}}
{{coPresentBlock}}
{{/module_coPresent}}
