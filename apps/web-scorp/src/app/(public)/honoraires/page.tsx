import type { Metadata } from "next";
import { HonorairesPageClient } from "@/components/public/HonorairesPageClient";
import { brand } from "@/content/brand";

export const metadata: Metadata = {
  title: "Honoraires",
  description: `Forfaits hebdomadaires ${brand.shortName} : particuliers et entreprises, conseil ponctuel et actes judiciaires.`,
  openGraph: {
    title: `Honoraires · ${brand.shortName}`,
    description: "Forfaits hebdomadaires, actes judiciaires et barème commis indicatif à Los Santos.",
  },
};

export default function HonorairesPage() {
  return <HonorairesPageClient />;
}