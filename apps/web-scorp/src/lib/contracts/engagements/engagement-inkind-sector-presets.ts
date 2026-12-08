import type { InKindBenefit } from "@/lib/contracts/engagements/engagement-params-base";

type PresetRow = Omit<InKindBenefit, "id">;

const BY_SECTOR: Record<string, PresetRow[]> = {
  restaurant: [
    {
      category: "hospitality_catering",
      title: "Restauration et salon privé (ex. Al Dente's)",
      quotaLabel: "Repas d'affaires et salon réservé, 2 fois par mois",
      estimatedValueUsd: 4000,
      deductFromTotal: true,
      fallbackPenaltyUsd: 6000,
      beneficiariesScope: "Associés et collaborateurs mandat désignés",
    },
  ],
  garage: [
    {
      category: "fleet_maintenance",
      title: "Entretien flotte et véhicules banalisés",
      quotaLabel: "Forfait entretien mensuel sur véhicules du Cabinet",
      estimatedValueUsd: 3500,
      deductFromTotal: true,
      fallbackPenaltyUsd: 5000,
      beneficiariesScope: "Parc véhicules mission S·CORP",
    },
  ],
  retail: [
    {
      category: "corporate_supplies",
      title: "Approvisionnement et carburant",
      quotaLabel: "Crédit mensuel points de vente du réseau",
      estimatedValueUsd: 2500,
      deductFromTotal: true,
      fallbackPenaltyUsd: 4000,
      beneficiariesScope: "Équipe dossier S·CORP",
    },
  ],
  real_estate: [
    {
      category: "real_estate_access",
      title: "Locaux sécurisés et priorité foncière (ex. Dynasty 8)",
      quotaLabel: "Accès bureaux sécurisés et priorité dossiers acquisition",
      estimatedValueUsd: 8000,
      deductFromTotal: true,
      fallbackPenaltyUsd: 12000,
      beneficiariesScope: "Cabinet et clients sensibles du mandat",
    },
  ],
  nightlife: [
    {
      category: "vip_nightlife_intel",
      title: "Accès VIP et renseignement",
      quotaLabel: "Accès lieux partenaires et flux info sectorielle",
      estimatedValueUsd: 5000,
      deductFromTotal: true,
      fallbackPenaltyUsd: 7500,
      beneficiariesScope: "Associés mandat et enquête autorisée",
    },
  ],
  security: [
    {
      category: "security_logistics",
      title: "Escorte et fret sécurisé",
      quotaLabel: "Interventions logistiques sur demande mandat",
      estimatedValueUsd: 6000,
      deductFromTotal: true,
      fallbackPenaltyUsd: 9000,
      beneficiariesScope: "Déplacements mission et preuves sensibles",
    },
  ],
  services: [
    {
      category: "tech_comms",
      title: "Terminaux chiffrés et cyber",
      quotaLabel: "Matériel et lignes sécurisées pour le dossier",
      estimatedValueUsd: 3000,
      deductFromTotal: true,
      fallbackPenaltyUsd: 4500,
      beneficiariesScope: "Avocats et analystes habilités",
    },
  ],
  farm_youtools: [
    {
      category: "corporate_supplies",
      title: "Approvisionnement équipements",
      quotaLabel: "Crédit équipements et consommables",
      estimatedValueUsd: 3500,
      deductFromTotal: true,
      fallbackPenaltyUsd: 5000,
      beneficiariesScope: "Équipe mandat S·CORP",
    },
  ],
};

export function inKindPresetsForSector(sectorId: string | null | undefined): InKindBenefit[] {
  if (!sectorId) return [];
  const rows = BY_SECTOR[sectorId];
  if (!rows?.length) return [];
  return rows.map((row, i) => ({
    ...row,
    id: `inkind_sector_${i + 1}`,
  }));
}