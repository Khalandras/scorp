## 1. Objet

{{#module_missionObject}}
Le présent acte est conclu entre **{{clientLegalName}}** (« le Client ») et **{{cabinetLegalName}}** (« le Cabinet »), avocats inscrits au barreau de Los Santos.

{{missionObject}}
{{/module_missionObject}}
{{^module_missionObject}}
Le présent acte est conclu entre **{{clientLegalName}}** (« le Client ») et **{{cabinetLegalName}}** (« le Cabinet »), avocats inscrits au barreau de Los Santos.

Le Cabinet est mandaté selon les prestations décrites aux présentes et dans le respect du secret professionnel.
{{/module_missionObject}}

{{#module_clientNoSoloDoj}}
Le Client s'engage à une **exclusivité de représentation** devant le Department of Justice, le Parquet, le LSPD et toute autorité répressive : aucun contact, audition ou déclaration unilatérale sans accord écrit préalable du Cabinet, sauf urgence vitale documentée.
{{/module_clientNoSoloDoj}}

{{#module_designatedSpokespersons}}
Les échanges sensibles ne peuvent intervenir qu'avec les **interlocuteurs habilités** désignés par le Client et validés par le Cabinet. Tout échange hors ce cadre n'engage pas le secret partagé au sens des présentes.
{{/module_designatedSpokespersons}}

{{#module_sectorIntelligence}}
Le Cabinet assure une **veille sectorielle** et alerte le Client en cas de contrôle, incident médiatique ou signal réglementaire touchant le secteur d'activité du partenaire.
{{/module_sectorIntelligence}}

{{#module_mediaTraining}}
Le Client bénéficie d'un module **media training** et de protocoles de prise de parole validés par le Cabinet.
{{/module_mediaTraining}}

{{#module_crisisCell}}
Une **cellule de crise** est activable dans la limite des heures convenues aux présentes.
{{/module_crisisCell}}

{{#module_dojLiaison}}
Toute communication sensible avec le Department of Justice ou les médias est soumise à validation préalable du Cabinet.
{{/module_dojLiaison}}

{{#module_regulatoryLiaison}}
Le Cabinet assure une **interface stratégique** avec le Parquet et le Department of Justice sur les phases convenues, distincte de la validation des prises de parole publiques.
{{/module_regulatoryLiaison}}

{{#module_privateInvestigation}}
Le Cabinet conduit une **mission d'enquête privée** sous sa direction et responsabilité professionnelle, dans le respect du droit applicable à l'État de San Andreas.
{{/module_privateInvestigation}}

{{#module_surveillanceOps}}
Des **filatures et observations** peuvent être diligentées dans le périmètre et les limites légales expressément convenus aux présentes.
{{/module_surveillanceOps}}

{{#module_humanSources}}
Le recueil de **sources humaines** est conduit avec anonymisation lorsque requis et sans manœuvre prohibée.
{{/module_humanSources}}

{{#module_chainOfCustody}}
Les éléments recueillis font l'objet d'une **chaîne de conservation** documentée (collecte, scellement, transfert, copies).
{{/module_chainOfCustody}}

{{#module_evidenceBinder}}
Le Cabinet constitue un **dossier probatoire indexé** remis selon le calendrier convenu.{{#module_matterRef}} Référence dossier portail : **{{matterRef}}**.{{/module_matterRef}}
{{/module_evidenceBinder}}

{{#module_interimReporting}}
Des **rapports d'étape** sont transmis au Client à la fréquence convenue pendant la mission.
{{/module_interimReporting}}

{{#module_subcontractInvestigators}}
Des **agents et analystes externes** habilités peuvent intervenir sous le secret S·CORP et la direction du Cabinet.
{{/module_subcontractInvestigators}}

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

{{#module_proBono}}
{{lineItemsBlock}}

**Total financier convenu : 0 $** (USD, Los Santos). Le Client n'est redevable d'aucune contrepartie pécuniaire au titre du présent mandat.
{{/module_proBono}}

{{^module_proBono}}
{{lineItemsBlock}}

**Total brut convenu : {{grossPackageTotal}}** (USD, Los Santos).

{{#module_inKindNet}}
Après compensation en nature déduite : **solde financier net {{netFinancialTotal}}** (USD).
{{/module_inKindNet}}
{{^module_inKindNet}}
**Total convenu : {{packageTotal}}** (USD, Los Santos).
{{/module_inKindNet}}

{{#module_billingCadence}}
Périodicité de facturation : **{{billingCadenceLabel}}**.
{{/module_billingCadence}}

{{#module_paymentSchedule}}
Échéancier structuré :

{{paymentScheduleBlock}}
{{/module_paymentSchedule}}

{{#module_echeancier}}
Acompte à la signature : **{{echeancierAcomptePct}} %** du total. Solde : **{{echeancierSoldeLabel}}**.
{{/module_echeancier}}

{{#module_bankTransfer}}
{{cabinetPaymentLine}}
{{/module_bankTransfer}}

{{#module_depassement}}
Tout dépassement horaire convenu est facturé **{{amountDepassementHoraire}}** USD par heure sur justification.
{{/module_depassement}}

{{#module_latePayment}}
Retard de paiement : après **{{latePaymentGraceDays}}** jours de grâce, majoration de **{{latePaymentPercentPerDay}} %** du montant dû par jour de retard.
{{/module_latePayment}}

{{#module_retainer}}
Retainer mensuel : **{{retainerMensuelUsd}}** pour **{{heuresInclusesMois}}** heures incluses par mois.
{{/module_retainer}}
{{/module_proBono}}

## 4. Compensation croisée et avantages en nature

{{#module_inKind}}
En contrepartie partielle ou complémentaire des honoraires, le Client met à disposition du Cabinet et des bénéficiaires accrédités les prestations suivantes, valorisées pour la seule fin de liquidation financière :

{{inKindCompensationBlock}}

Toute indisponibilité injustifiée ou refus d'exécution d'une prestation en nature ouvre droit au Cabinet à une **créance de substitution** au montant de la pénalité de substitution indiquée pour chaque poste, sans préjudice du solde d'honoraires restant dû.
{{/module_inKind}}
{{^module_inKind}}
Aucune compensation en nature n'est convenue aux présentes.
{{/module_inKind}}

## 5. Durée

Durée initiale : **{{dureeSemaines}} semaines**, sauf résiliation ou renouvellement convenu par écrit.

## 6. Droit applicable

Droit de l'État de San Andreas. Tribunal compétent : Los Santos.

## 7. Signatures

Fait à Los Santos, le **{{contractDate}}**.